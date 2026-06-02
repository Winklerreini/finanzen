import { pgTable, integer, doublePrecision } from "drizzle-orm/pg-core";

export const accountsTable = pgTable("accounts", {
  id: integer("id").primaryKey().default(1),
  kasse: doublePrecision("kasse").notNull().default(0),
  bank: doublePrecision("bank").notNull().default(0),
  vinted: doublePrecision("vinted").notNull().default(0),
});

export type Accounts = typeof accountsTable.$inferSelect;
