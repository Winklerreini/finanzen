import { Router } from "express";
import { db, accountsTable, debtsTable, claimsTable, transactionsTable, peopleTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { GetLedgerSummaryResponse } from "@workspace/api-zod";

const router = Router();

router.get("/ledger/summary", async (req, res): Promise<void> => {
  try {
    let accounts = await db.select().from(accountsTable).where(eq(accountsTable.id, 1));
    if (accounts.length === 0) {
      await db.insert(accountsTable).values({ id: 1, kasse: 0, bank: 0, vinted: 0 });
      accounts = [{ id: 1, kasse: 0, bank: 0, vinted: 0 }];
    }
    const { kasse, bank, vinted } = accounts[0];

    const activeDebtsRaw = await db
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
      .where(eq(debtsTable.status, "active"));

    const activeClaimsRaw = await db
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
      .where(eq(claimsTable.status, "active"));

    const recentTransactions = await db
      .select()
      .from(transactionsTable)
      .orderBy(desc(transactionsTable.createdAt))
      .limit(10);

    const totalDebts = activeDebtsRaw.reduce((sum, d) => sum + d.remainingAmount, 0);
    const totalClaims = activeClaimsRaw.reduce((sum, c) => sum + c.remainingAmount, 0);
    const netWorth = kasse + bank + vinted + totalClaims - totalDebts;

    const serialize = (d: { createdAt: Date; settledAt: Date | null; [key: string]: unknown }) => ({
      ...d,
      createdAt: (d.createdAt as Date).toISOString(),
      settledAt: d.settledAt ? (d.settledAt as Date).toISOString() : null,
    });

    const summary = {
      kasse,
      bank,
      vinted,
      totalDebts,
      totalClaims,
      netWorth,
      activeDebts: activeDebtsRaw.map(serialize),
      activeClaims: activeClaimsRaw.map(serialize),
      recentTransactions: recentTransactions.map((t) => ({
        ...t,
        createdAt: (t.createdAt as Date).toISOString(),
      })),
    };

    res.json(GetLedgerSummaryResponse.parse(summary));
  } catch (err) {
    req.log.error({ err }, "Failed to get ledger summary");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
