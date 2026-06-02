import { Router } from "express";
import { db, debtsTable, peopleTable, transactionsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  ListDebtsQueryParams,
  ListDebtsResponse,
  CreateDebtBody,
  GetDebtParams,
  GetDebtResponse,
  UpdateDebtParams,
  UpdateDebtBody,
  UpdateDebtResponse,
  DeleteDebtParams,
} from "@workspace/api-zod";

const router = Router();

function serializeDebt(d: { createdAt: Date; settledAt: Date | null; [key: string]: unknown }) {
  return {
    ...d,
    createdAt: (d.createdAt as Date).toISOString(),
    settledAt: d.settledAt ? (d.settledAt as Date).toISOString() : null,
  };
}

async function getDebtWithPerson(id: number) {
  const rows = await db
    .select({
      id: debtsTable.id,
      personId: debtsTable.personId,
      personName: peopleTable.name,
      originalAmount: debtsTable.originalAmount,
      remainingAmount: debtsTable.remainingAmount,
      reason: debtsTable.reason,
      status: debtsTable.status,
      createdAt: debtsTable.createdAt,
      settledAt: debtsTable.settledAt,
    })
    .from(debtsTable)
    .innerJoin(peopleTable, eq(debtsTable.personId, peopleTable.id))
    .where(eq(debtsTable.id, id));
  return rows[0] ?? null;
}

router.get("/debts", async (req, res): Promise<void> => {
  const parsed = ListDebtsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const status = parsed.data.status ?? "active";
  try {
    const query = db
      .select({
        id: debtsTable.id,
        personId: debtsTable.personId,
        personName: peopleTable.name,
        originalAmount: debtsTable.originalAmount,
        remainingAmount: debtsTable.remainingAmount,
        reason: debtsTable.reason,
        status: debtsTable.status,
        createdAt: debtsTable.createdAt,
        settledAt: debtsTable.settledAt,
      })
      .from(debtsTable)
      .innerJoin(peopleTable, eq(debtsTable.personId, peopleTable.id));

    const rows = status === "all" ? await query : await query.where(eq(debtsTable.status, status));
    res.json(ListDebtsResponse.parse(rows.map(serializeDebt)));
  } catch (err) {
    req.log.error({ err }, "Failed to list debts");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/debts", async (req, res): Promise<void> => {
  const parsed = CreateDebtBody.safeParse(req.body);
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
    await db.insert(debtsTable).values({
      personId,
      originalAmount: amount,
      remainingAmount: amount,
      reason: reason ?? null,
      status: "active",
    });
    await db.insert(transactionsTable).values({
      type: "debt_added",
      amount,
      note: reason ?? null,
      personName: person[0].name,
    });
    const debt = await getDebtWithPerson((await db.select().from(debtsTable).orderBy(debtsTable.id).then((r) => r[r.length - 1])).id);
    res.status(201).json(GetDebtResponse.parse(serializeDebt(debt!)));
  } catch (err) {
    req.log.error({ err }, "Failed to create debt");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/debts/:id", async (req, res): Promise<void> => {
  const parsed = GetDebtParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  try {
    const debt = await getDebtWithPerson(parsed.data.id);
    if (!debt) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(GetDebtResponse.parse(serializeDebt(debt)));
  } catch (err) {
    req.log.error({ err }, "Failed to get debt");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/debts/:id", async (req, res): Promise<void> => {
  const paramsParsed = UpdateDebtParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = UpdateDebtBody.safeParse(req.body);
  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const id = paramsParsed.data.id;
  const { paymentAmount, reason, status } = bodyParsed.data;
  try {
    const debt = await getDebtWithPerson(id);
    if (!debt) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const updates: Partial<{ remainingAmount: number; reason: string | null; status: string; settledAt: Date | null }> = {};

    if (paymentAmount !== undefined && paymentAmount !== null) {
      const newRemaining = Math.max(0, debt.remainingAmount - paymentAmount);
      updates.remainingAmount = newRemaining;
      if (newRemaining === 0) {
        updates.status = "settled";
        updates.settledAt = new Date();
      }
      await db.insert(transactionsTable).values({
        type: "debt_paid",
        amount: paymentAmount,
        note: reason ?? null,
        personName: debt.personName,
      });
    }

    if (reason !== undefined && reason !== null) updates.reason = reason;
    if (status !== undefined && status !== null) {
      updates.status = status;
      if (status === "settled") updates.settledAt = new Date();
    }

    await db.update(debtsTable).set(updates).where(eq(debtsTable.id, id));
    const updated = await getDebtWithPerson(id);
    res.json(UpdateDebtResponse.parse(serializeDebt(updated!)));
  } catch (err) {
    req.log.error({ err }, "Failed to update debt");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/debts/:id", async (req, res): Promise<void> => {
  const parsed = DeleteDebtParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  try {
    await db.delete(debtsTable).where(eq(debtsTable.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete debt");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
