import { Router } from "express";
import {
  db,
  accountsTable,
  peopleTable,
  debtsTable,
  claimsTable,
  transactionsTable,
  notesTable,
} from "@workspace/db";
import { sql } from "drizzle-orm";

const router = Router();

// ── Export ──────────────────────────────────────────────────────────────────
router.get("/data/export", async (req, res): Promise<void> => {
  try {
    const [accounts, people, debts, claims, transactions, notes] =
      await Promise.all([
        db.select().from(accountsTable),
        db.select().from(peopleTable),
        db.select().from(debtsTable),
        db.select().from(claimsTable),
        db.select().from(transactionsTable),
        db.select().from(notesTable),
      ]);

    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      accounts,
      people,
      debts,
      claims,
      transactions,
      notes,
    };

    res.setHeader("Content-Type", "application/json");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="clearledger-export-${new Date().toISOString().slice(0, 10)}.json"`,
    );
    res.json(payload);
  } catch (err) {
    req.log.error({ err }, "Export failed");
    res.status(500).json({ error: "Export failed" });
  }
});

// ── Import ───────────────────────────────────────────────────────────────────
router.post("/data/import", async (req, res): Promise<void> => {
  const body = req.body;

  if (!body || typeof body !== "object") {
    res.status(400).json({ error: "Invalid payload" });
    return;
  }

  const { accounts = [], people = [], debts = [], claims = [], transactions = [], notes = [] } = body;

  try {
    await db.transaction(async (tx) => {
      // Clear in reverse FK order
      await tx.execute(sql`TRUNCATE TABLE attachments, notes, transactions, claims, debts, people, accounts RESTART IDENTITY CASCADE`);

      // Insert accounts (always id=1)
      if (accounts.length > 0) {
        await tx.insert(accountsTable).values(
          accounts.map((a: Record<string, unknown>) => ({
            id: Number(a.id) || 1,
            kasse: Number(a.kasse) || 0,
            bank: Number(a.bank) || 0,
            vinted: Number(a.vinted) || 0,
          })),
        );
      } else {
        await tx.insert(accountsTable).values({ id: 1, kasse: 0, bank: 0, vinted: 0 });
      }

      // People first (referenced by debts/claims)
      if (people.length > 0) {
        await tx.insert(peopleTable).values(
          people.map((p: Record<string, unknown>) => ({
            id: Number(p.id),
            name: String(p.name),
            createdAt: p.createdAt ? new Date(String(p.createdAt)) : new Date(),
          })),
        );
        await tx.execute(sql`SELECT setval(pg_get_serial_sequence('people', 'id'), (SELECT MAX(id) FROM people))`);
      }

      if (debts.length > 0) {
        await tx.insert(debtsTable).values(
          debts.map((d: Record<string, unknown>) => ({
            id: Number(d.id),
            personId: Number(d.personId),
            originalAmount: Number(d.originalAmount),
            remainingAmount: Number(d.remainingAmount),
            reason: d.reason ? String(d.reason) : null,
            status: String(d.status || "active"),
            createdAt: d.createdAt ? new Date(String(d.createdAt)) : new Date(),
            settledAt: d.settledAt ? new Date(String(d.settledAt)) : null,
          })),
        );
        await tx.execute(sql`SELECT setval(pg_get_serial_sequence('debts', 'id'), (SELECT MAX(id) FROM debts))`);
      }

      if (claims.length > 0) {
        await tx.insert(claimsTable).values(
          claims.map((c: Record<string, unknown>) => ({
            id: Number(c.id),
            personId: Number(c.personId),
            originalAmount: Number(c.originalAmount),
            remainingAmount: Number(c.remainingAmount),
            reason: c.reason ? String(c.reason) : null,
            status: String(c.status || "active"),
            createdAt: c.createdAt ? new Date(String(c.createdAt)) : new Date(),
            settledAt: c.settledAt ? new Date(String(c.settledAt)) : null,
          })),
        );
        await tx.execute(sql`SELECT setval(pg_get_serial_sequence('claims', 'id'), (SELECT MAX(id) FROM claims))`);
      }

      if (transactions.length > 0) {
        await tx.insert(transactionsTable).values(
          transactions.map((t: Record<string, unknown>) => ({
            id: Number(t.id),
            type: String(t.type),
            amount: Number(t.amount),
            note: t.note ? String(t.note) : null,
            personName: t.personName ? String(t.personName) : null,
            createdAt: t.createdAt ? new Date(String(t.createdAt)) : new Date(),
          })),
        );
        await tx.execute(sql`SELECT setval(pg_get_serial_sequence('transactions', 'id'), (SELECT MAX(id) FROM transactions))`);
      }

      if (notes.length > 0) {
        await tx.insert(notesTable).values(
          notes.map((n: Record<string, unknown>) => ({
            id: Number(n.id),
            title: String(n.title),
            content: String(n.content || ""),
            createdAt: n.createdAt ? new Date(String(n.createdAt)) : new Date(),
            updatedAt: n.updatedAt ? new Date(String(n.updatedAt)) : new Date(),
          })),
        );
        await tx.execute(sql`SELECT setval(pg_get_serial_sequence('notes', 'id'), (SELECT MAX(id) FROM notes))`);
      }
    });

    res.json({ ok: true, message: "Import successful" });
  } catch (err) {
    req.log.error({ err }, "Import failed");
    res.status(500).json({ error: "Import failed" });
  }
});

export default router;
