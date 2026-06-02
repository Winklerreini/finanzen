import { Router } from "express";
import { db, transactionsTable, accountsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  ListTransactionsQueryParams,
  ListTransactionsResponse,
  CreateTransactionBody,
  GetTransactionParams,
  GetTransactionResponse,
  DeleteTransactionParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/transactions", async (req, res): Promise<void> => {
  const parsed = ListTransactionsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const limit = parsed.data.limit ?? 50;
    const offset = parsed.data.offset ?? 0;
    const rows = await db
      .select()
      .from(transactionsTable)
      .orderBy(desc(transactionsTable.createdAt))
      .limit(limit)
      .offset(offset);
    res.json(ListTransactionsResponse.parse(rows.map((r) => ({ ...r, createdAt: (r.createdAt as Date).toISOString() }))));
  } catch (err) {
    req.log.error({ err }, "Failed to list transactions");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/transactions", async (req, res): Promise<void> => {
  const parsed = CreateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { type, amount, note } = parsed.data;
  try {
    let rows = await db.select().from(accountsTable).where(eq(accountsTable.id, 1));
    if (rows.length === 0) {
      await db.insert(accountsTable).values({ id: 1, kasse: 0, bank: 0 });
      rows = [{ id: 1, kasse: 0, bank: 0, vinted: 0 }];
    }
    const current = rows[0];
    const updates: Partial<{ kasse: number; bank: number }> = {};
    if (type === "kasse_in") updates.kasse = current.kasse + amount;
    else if (type === "kasse_out") updates.kasse = current.kasse - amount;
    else if (type === "bank_in") updates.bank = current.bank + amount;
    else if (type === "bank_out") updates.bank = current.bank - amount;

    if (Object.keys(updates).length > 0) {
      await db.update(accountsTable).set(updates).where(eq(accountsTable.id, 1));
    }

    const [tx] = await db
      .insert(transactionsTable)
      .values({ type, amount, note: note ?? null, personName: null })
      .returning();

    res.status(201).json(GetTransactionResponse.parse({ ...tx, createdAt: (tx.createdAt as Date).toISOString() }));
  } catch (err) {
    req.log.error({ err }, "Failed to create transaction");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/transactions/:id", async (req, res): Promise<void> => {
  const parsed = GetTransactionParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  try {
    const rows = await db.select().from(transactionsTable).where(eq(transactionsTable.id, parsed.data.id));
    if (rows.length === 0) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const tx = rows[0];
    res.json(GetTransactionResponse.parse({ ...tx, createdAt: (tx.createdAt as Date).toISOString() }));
  } catch (err) {
    req.log.error({ err }, "Failed to get transaction");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/transactions/:id", async (req, res): Promise<void> => {
  const parsed = DeleteTransactionParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  try {
    await db.delete(transactionsTable).where(eq(transactionsTable.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete transaction");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
