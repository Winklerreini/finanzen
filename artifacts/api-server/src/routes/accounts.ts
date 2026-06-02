import { Router } from "express";
import { db, accountsTable, transactionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  GetAccountsResponse,
  UpdateAccountsBody,
  UpdateAccountsResponse,
  TransferBetweenAccountsBody,
  TransferBetweenAccountsResponse,
} from "@workspace/api-zod";

const router = Router();

async function getOrInitAccounts() {
  let rows = await db.select().from(accountsTable).where(eq(accountsTable.id, 1));
  if (rows.length === 0) {
    await db.insert(accountsTable).values({ id: 1, kasse: 0, bank: 0, vinted: 0 });
    rows = [{ id: 1, kasse: 0, bank: 0, vinted: 0 }];
  }
  return rows[0];
}

router.get("/accounts", async (req, res): Promise<void> => {
  try {
    const accounts = await getOrInitAccounts();
    res.json(GetAccountsResponse.parse({ kasse: accounts.kasse, bank: accounts.bank, vinted: accounts.vinted }));
  } catch (err) {
    req.log.error({ err }, "Failed to get accounts");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/accounts", async (req, res): Promise<void> => {
  const parsed = UpdateAccountsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const updates: Partial<{ kasse: number; bank: number; vinted: number }> = {};
    if (parsed.data.kasse !== undefined) updates.kasse = parsed.data.kasse;
    if (parsed.data.bank !== undefined) updates.bank = parsed.data.bank;
    if (parsed.data.vinted !== undefined) updates.vinted = parsed.data.vinted;
    await db.update(accountsTable).set(updates).where(eq(accountsTable.id, 1));
    const updated = await getOrInitAccounts();
    res.json(UpdateAccountsResponse.parse({ kasse: updated.kasse, bank: updated.bank, vinted: updated.vinted }));
  } catch (err) {
    req.log.error({ err }, "Failed to update accounts");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/accounts/transfer", async (req, res): Promise<void> => {
  const parsed = TransferBetweenAccountsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { amount, direction, note } = parsed.data;
  try {
    const current = await getOrInitAccounts();
    let newKasse = current.kasse;
    let newBank = current.bank;
    let txType: string;

    if (direction === "kasse_to_bank") {
      if (current.kasse < amount) {
        res.status(400).json({ error: "Insufficient cash balance" });
        return;
      }
      newKasse -= amount;
      newBank += amount;
      txType = "transfer_kasse_to_bank";
    } else {
      if (current.bank < amount) {
        res.status(400).json({ error: "Insufficient bank balance" });
        return;
      }
      newBank -= amount;
      newKasse += amount;
      txType = "transfer_bank_to_kasse";
    }

    await db.update(accountsTable).set({ kasse: newKasse, bank: newBank }).where(eq(accountsTable.id, 1));
    await db.insert(transactionsTable).values({ type: txType, amount, note: note ?? null, personName: null });

    res.json(TransferBetweenAccountsResponse.parse({ kasse: newKasse, bank: newBank, vinted: current.vinted }));
  } catch (err) {
    req.log.error({ err }, "Failed to transfer");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
