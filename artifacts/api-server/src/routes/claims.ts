import { Router } from "express";
import { db, claimsTable, peopleTable, transactionsTable, accountsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import {
  ListClaimsQueryParams,
  ListClaimsResponse,
  CreateClaimBody,
  GetClaimParams,
  GetClaimResponse,
  UpdateClaimParams,
  UpdateClaimBody,
  UpdateClaimResponse,
  DeleteClaimParams,
} from "@workspace/api-zod";

const router = Router();

function serializeClaim(c: { createdAt: Date; settledAt: Date | null; [key: string]: unknown }) {
  return {
    ...c,
    createdAt: (c.createdAt as Date).toISOString(),
    settledAt: c.settledAt ? (c.settledAt as Date).toISOString() : null,
  };
}

async function getClaimWithPerson(id: number) {
  const rows = await db
    .select({
      id: claimsTable.id,
      personId: claimsTable.personId,
      personName: peopleTable.name,
      originalAmount: claimsTable.originalAmount,
      remainingAmount: claimsTable.remainingAmount,
      reason: claimsTable.reason,
      status: claimsTable.status,
      createdAt: claimsTable.createdAt,
      settledAt: claimsTable.settledAt,
    })
    .from(claimsTable)
    .innerJoin(peopleTable, eq(claimsTable.personId, peopleTable.id))
    .where(eq(claimsTable.id, id));
  return rows[0] ?? null;
}

router.get("/claims", async (req, res): Promise<void> => {
  const parsed = ListClaimsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const status = parsed.data.status ?? "active";
  try {
    const query = db
      .select({
        id: claimsTable.id,
        personId: claimsTable.personId,
        personName: peopleTable.name,
        originalAmount: claimsTable.originalAmount,
        remainingAmount: claimsTable.remainingAmount,
        reason: claimsTable.reason,
        status: claimsTable.status,
        createdAt: claimsTable.createdAt,
        settledAt: claimsTable.settledAt,
      })
      .from(claimsTable)
      .innerJoin(peopleTable, eq(claimsTable.personId, peopleTable.id));

    const rows = status === "all" ? await query : await query.where(eq(claimsTable.status, status));
    res.json(ListClaimsResponse.parse(rows.map(serializeClaim)));
  } catch (err) {
    req.log.error({ err }, "Failed to list claims");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/claims", async (req, res): Promise<void> => {
  const parsed = CreateClaimBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { personId, amount, reason } = parsed.data;
  try {
    const person = await db.select().from(peopleTable).where(eq(peopleTable.id, personId));
    if (person.length === 0) {
      res.status(404).json({ error: "Person not found" });
      return;
    }
    await db.insert(claimsTable).values({
      personId,
      originalAmount: amount,
      remainingAmount: amount,
      reason: reason ?? null,
      status: "active",
    });
    await db.insert(transactionsTable).values({
      type: "claim_added",
      amount,
      note: reason ?? null,
      personName: person[0].name,
    });
    const claim = await getClaimWithPerson((await db.select().from(claimsTable).orderBy(claimsTable.id).then((r) => r[r.length - 1])).id);
    res.status(201).json(GetClaimResponse.parse(serializeClaim(claim!)));
  } catch (err) {
    req.log.error({ err }, "Failed to create claim");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/claims/:id", async (req, res): Promise<void> => {
  const parsed = GetClaimParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  try {
    const claim = await getClaimWithPerson(parsed.data.id);
    if (!claim) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(GetClaimResponse.parse(serializeClaim(claim)));
  } catch (err) {
    req.log.error({ err }, "Failed to get claim");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/claims/:id", async (req, res): Promise<void> => {
  const paramsParsed = UpdateClaimParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = UpdateClaimBody.safeParse(req.body);
  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const id = paramsParsed.data.id;
  const { collectedAmount, reason, status } = bodyParsed.data;
  try {
    const claim = await getClaimWithPerson(id);
    if (!claim) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const updates: Partial<{ remainingAmount: number; reason: string | null; status: string; settledAt: Date | null }> = {};
    const { toAccount } = bodyParsed.data;
    const accountCol = toAccount === "bank" ? accountsTable.bank : accountsTable.kasse;

    if (collectedAmount !== undefined && collectedAmount !== null) {
      const newRemaining = Math.max(0, claim.remainingAmount - collectedAmount);
      updates.remainingAmount = newRemaining;
      if (newRemaining === 0) {
        updates.status = "settled";
        updates.settledAt = new Date();
      }
      await db.update(accountsTable).set({ [toAccount === "bank" ? "bank" : "kasse"]: sql`${accountCol} + ${collectedAmount}` }).where(eq(accountsTable.id, 1));
      await db.insert(transactionsTable).values({
        type: "claim_collected",
        amount: collectedAmount,
        note: reason ?? null,
        personName: claim.personName,
      });
    }

    if (reason !== undefined && reason !== null) updates.reason = reason;
    if (status !== undefined && status !== null) {
      updates.status = status;
      if (status === "settled") {
        updates.settledAt = new Date();
        const amountToAdd = claim.remainingAmount;
        if (amountToAdd > 0) {
          await db.update(accountsTable).set({ [toAccount === "bank" ? "bank" : "kasse"]: sql`${accountCol} + ${amountToAdd}` }).where(eq(accountsTable.id, 1));
          await db.insert(transactionsTable).values({
            type: "claim_collected",
            amount: amountToAdd,
            note: `Settled: ${claim.reason ?? claim.personName}`,
            personName: claim.personName,
          });
          updates.remainingAmount = 0;
        }
      }
    }

    await db.update(claimsTable).set(updates).where(eq(claimsTable.id, id));
    const updated = await getClaimWithPerson(id);
    res.json(UpdateClaimResponse.parse(serializeClaim(updated!)));
  } catch (err) {
    req.log.error({ err }, "Failed to update claim");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/claims/:id", async (req, res): Promise<void> => {
  const parsed = DeleteClaimParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  try {
    await db.delete(claimsTable).where(eq(claimsTable.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete claim");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
