import { Router, type IRouter } from "express";
import { eq, and, gte, lte, sum } from "drizzle-orm";
import { db, invoicesTable, distributorsTable, branchesTable, settingsTable, notificationsTable, paymentsTable } from "@workspace/db";
import { requireAuth, requireAdmin } from "../middlewares/requireAuth";
import {
  CreateInvoiceBody,
  UpdateInvoiceBody,
  GetInvoiceParams,
  UpdateInvoiceParams,
  DeleteInvoiceParams,
  ListInvoicesQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function computeStatus(totalAmount: number, paidAmount: number): "paid" | "partial" | "pending" {
  if (paidAmount <= 0) return "pending";
  if (paidAmount >= totalAmount - 0.01) return "paid";
  return "partial";
}

async function getInvoicePaidAmount(invoiceId: number): Promise<number> {
  const [agg] = await db
    .select({ total: sum(paymentsTable.amount) })
    .from(paymentsTable)
    .where(eq(paymentsTable.invoiceId, invoiceId));
  return parseFloat(agg?.total ?? "0");
}

async function buildInvoiceResponse(inv: typeof invoicesTable.$inferSelect) {
  const [distributor] = await db.select().from(distributorsTable).where(eq(distributorsTable.id, inv.distributorId));
  const [branch] = await db.select().from(branchesTable).where(eq(branchesTable.id, inv.branchId));

  const paidAmount = await getInvoicePaidAmount(inv.id);
  const totalAmount = parseFloat(inv.totalAmount);
  const remainingAmount = Math.max(0, totalAmount - paidAmount);

  // Auto-sync status from payments (fix the bug where status stayed Pending after full payment)
  const computedStatus = computeStatus(totalAmount, paidAmount);
  if (computedStatus !== inv.status) {
    await db.update(invoicesTable).set({ status: computedStatus }).where(eq(invoicesTable.id, inv.id));
    inv = { ...inv, status: computedStatus };
  }

  return {
    ...inv,
    price10s: parseFloat(inv.price10s),
    price50s: parseFloat(inv.price50s),
    priceHalfKg: parseFloat(inv.priceHalfKg),
    price1Kg: parseFloat(inv.price1Kg),
    totalAmount,
    paidAmount,
    remainingAmount,
    distributorName: distributor?.name ?? "",
    branchName: branch?.name ?? "",
  };
}

async function getNextInvoiceNumber(): Promise<string> {
  const [settings] = await db.select().from(settingsTable);
  const prefix = settings?.invoicePrefix ?? "INV";
  const count = await db.select().from(invoicesTable);
  return `${prefix}-${String(count.length + 1).padStart(4, "0")}`;
}

// ── List invoices ──────────────────────────────────────────────────────────
router.get("/invoices", requireAuth, async (req, res): Promise<void> => {
  const params = ListInvoicesQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const conditions = [];
  if (params.data.distributorId) conditions.push(eq(invoicesTable.distributorId, params.data.distributorId));
  if (params.data.branchId) conditions.push(eq(invoicesTable.branchId, params.data.branchId));
  if (params.data.status) conditions.push(eq(invoicesTable.status, params.data.status as "paid" | "partial" | "pending"));
  if (params.data.dateFrom) conditions.push(gte(invoicesTable.date, params.data.dateFrom instanceof Date ? params.data.dateFrom.toISOString().split("T")[0] : String(params.data.dateFrom)));
  if (params.data.dateTo) conditions.push(lte(invoicesTable.date, params.data.dateTo instanceof Date ? params.data.dateTo.toISOString().split("T")[0] : String(params.data.dateTo)));

  let rows = conditions.length > 0
    ? await db.select().from(invoicesTable).where(and(...conditions)).orderBy(invoicesTable.createdAt)
    : await db.select().from(invoicesTable).orderBy(invoicesTable.createdAt);

  if (params.data.search) {
    const s = params.data.search.toLowerCase();
    rows = rows.filter(r => r.invoiceNumber.toLowerCase().includes(s));
  }

  const result = await Promise.all(rows.map(buildInvoiceResponse));
  res.json(result);
});

// ── Create invoice ─────────────────────────────────────────────────────────
router.post("/invoices", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateInvoiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { qty10s, qty50s, qtyHalfKg, qty1Kg, price10s = 0, price50s = 0, priceHalfKg = 0, price1Kg = 0 } = parsed.data;
  const totalPackets = qty10s + qty50s + qtyHalfKg + qty1Kg;
  const totalAmount = (qty10s * price10s) + (qty50s * price50s) + (qtyHalfKg * priceHalfKg) + (qty1Kg * price1Kg);
  const invoiceNumber = await getNextInvoiceNumber();

  const dateStr = parsed.data.date instanceof Date ? parsed.data.date.toISOString().split("T")[0] : String(parsed.data.date);
  const [inv] = await db
    .insert(invoicesTable)
    .values({
      invoiceNumber,
      date: dateStr,
      distributorId: parsed.data.distributorId,
      branchId: parsed.data.branchId,
      qty10s,
      qty50s,
      qtyHalfKg,
      qty1Kg,
      totalPackets,
      price10s: String(price10s),
      price50s: String(price50s),
      priceHalfKg: String(priceHalfKg),
      price1Kg: String(price1Kg),
      totalAmount: String(totalAmount),
      status: "pending",
      remarks: parsed.data.remarks ?? null,
    })
    .returning();

  await db.insert(notificationsTable).values({
    type: "invoice_added",
    title: "New Invoice",
    message: `Invoice ${invoiceNumber} for Rs. ${totalAmount.toLocaleString()} has been created.`,
    distributorId: parsed.data.distributorId,
    isRead: false,
  });

  res.status(201).json(await buildInvoiceResponse(inv));
});

// ── Get single invoice ─────────────────────────────────────────────────────
router.get("/invoices/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetInvoiceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [inv] = await db.select().from(invoicesTable).where(eq(invoicesTable.id, params.data.id));
  if (!inv) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  res.json(await buildInvoiceResponse(inv));
});

// ── Update invoice ─────────────────────────────────────────────────────────
router.patch("/invoices/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateInvoiceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateInvoiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { qty10s, qty50s, qtyHalfKg, qty1Kg } = parsed.data;
  const updateData: Record<string, unknown> = {};
  if (parsed.data.date !== undefined) updateData.date = parsed.data.date instanceof Date ? parsed.data.date.toISOString().split("T")[0] : String(parsed.data.date);
  if (parsed.data.remarks !== undefined) updateData.remarks = parsed.data.remarks;
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.price10s !== undefined) updateData.price10s = String(parsed.data.price10s);
  if (parsed.data.price50s !== undefined) updateData.price50s = String(parsed.data.price50s);
  if (parsed.data.priceHalfKg !== undefined) updateData.priceHalfKg = String(parsed.data.priceHalfKg);
  if (parsed.data.price1Kg !== undefined) updateData.price1Kg = String(parsed.data.price1Kg);
  if (qty10s !== undefined) updateData.qty10s = qty10s;
  if (qty50s !== undefined) updateData.qty50s = qty50s;
  if (qtyHalfKg !== undefined) updateData.qtyHalfKg = qtyHalfKg;
  if (qty1Kg !== undefined) updateData.qty1Kg = qty1Kg;

  const [existing] = await db.select().from(invoicesTable).where(eq(invoicesTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  // Recalculate totals if quantities/prices changed
  const fQty10s = (qty10s ?? existing.qty10s);
  const fQty50s = (qty50s ?? existing.qty50s);
  const fQtyHKg = (qtyHalfKg ?? existing.qtyHalfKg);
  const fQty1Kg = (qty1Kg ?? existing.qty1Kg);
  const fP10s = parseFloat(String(parsed.data.price10s ?? existing.price10s));
  const fP50s = parseFloat(String(parsed.data.price50s ?? existing.price50s));
  const fPHKg = parseFloat(String(parsed.data.priceHalfKg ?? existing.priceHalfKg));
  const fP1Kg = parseFloat(String(parsed.data.price1Kg ?? existing.price1Kg));

  updateData.totalPackets = fQty10s + fQty50s + fQtyHKg + fQty1Kg;
  updateData.totalAmount = String((fQty10s * fP10s) + (fQty50s * fP50s) + (fQtyHKg * fPHKg) + (fQty1Kg * fP1Kg));

  const [updated] = await db
    .update(invoicesTable)
    .set(updateData as any)
    .where(eq(invoicesTable.id, params.data.id))
    .returning();

  res.json(await buildInvoiceResponse(updated));
});

// ── Delete invoice ─────────────────────────────────────────────────────────
router.delete("/invoices/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteInvoiceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db.delete(invoicesTable).where(eq(invoicesTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
