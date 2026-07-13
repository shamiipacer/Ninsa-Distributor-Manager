import { pgTable, text, serial, timestamp, integer, numeric, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const invoicesTable = pgTable("invoices", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  date: date("date", { mode: "string" }).notNull(),
  distributorId: integer("distributor_id").notNull(),
  branchId: integer("branch_id").notNull(),
  qty10s: integer("qty_10s").notNull().default(0),
  qty50s: integer("qty_50s").notNull().default(0),
  qtyHalfKg: integer("qty_half_kg").notNull().default(0),
  qty1Kg: integer("qty_1_kg").notNull().default(0),
  totalPackets: integer("total_packets").notNull().default(0),
  price10s: numeric("price_10s", { precision: 10, scale: 2 }).notNull().default("0"),
  price50s: numeric("price_50s", { precision: 10, scale: 2 }).notNull().default("0"),
  priceHalfKg: numeric("price_half_kg", { precision: 10, scale: 2 }).notNull().default("0"),
  price1Kg: numeric("price_1_kg", { precision: 10, scale: 2 }).notNull().default("0"),
  totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull().default("0"),
  status: text("status", { enum: ["paid", "partial", "pending"] }).notNull().default("pending"),
  remarks: text("remarks"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertInvoiceSchema = createInsertSchema(invoicesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type Invoice = typeof invoicesTable.$inferSelect;
