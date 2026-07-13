import { Router, type IRouter } from "express";
import { eq, and, gte, lte, sum } from "drizzle-orm";
import { db, paymentsTable, distributorsTable, branchesTable, invoicesTable, notificationsTable } from "@workspace/db";
import { requireAuth, requireAdmin } from "../middlewares/requireAuth";
import {
  CreatePaymentBody,
  UpdatePaymentBody,
  GetPaymentParams,
  UpdatePaymentParams,
  DeletePaymentParams,
  ListPaymentsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function computeRunningBalance(distributorId: number): Promise<number> {
  const [iAgg] = await db.select({ total: sum(invoicesTable.totalAmount) }).from(invoicesTable).where(eq(invoicesTable.distributorId, distributorId));
  const [pAgg] = await db.select({ total: sum(paymentsTable.amount) }).from(paymentsTable).where(eq(paymentsTable.distributorId, distributorId));
  return parseFloat(iAgg?.total ?? "0") - parseFloat(pAgg?.total ?? "0");
}

async function buildPaymentResponse(p: typeof paymentsTable.$inferSelect) {
  const [distributor] = await db.select().from(distributorsTable).where(eq(distributorsTable.id, p.distributorId));
  const branch = p.branchId
    ? (await db.select().from(branchesTable).where(eq(branchesTable.id, p.branchId)))[0]
    : null;
  return {
    ...p,
    amount: parseFloat(p.amount),
    runningBalance: parseFloat(p.runningBalance),
    distributorName: distributor?.name ?? "",
    branchId: p.branchId ?? null,
    branchName: branch?.name ?? null,
  };
}

router.get("/payments", requireAuth, async (req, res): Promise<void> => {
  const params = ListPaymentsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const conditions = [];
  if (params.data.distributorId) conditions.push(eq(paymentsTable.distributorId, params.data.distributorId));
  if (params.data.branchId) conditions.push(eq(paymentsTable.branchId!, params.data.branchId));
  if (params.data.method) conditions.push(eq(paymentsTable.method, params.data.method as "cash" | "bank" | "jazzcash" | "easypaisa"));
  if (params.data.dateFrom) conditions.push(gte(paymentsTable.date, params.data.dateFrom instanceof Date ? params.data.dateFrom.toISOString().split("T")[0] : String(params.data.dateFrom)));
  if (params.data.dateTo) conditions.push(lte(paymentsTable.date, params.data.dateTo instanceof Date ? params.data.dateTo.toISOString().split("T")[0] : String(params.data.dateTo)));

  const rows = conditions.length > 0
    ? await db.select().from(paymentsTable).where(and(...conditions)).orderBy(paymentsTable.createdAt)
    : await db.select().from(paymentsTable).orderBy(paymentsTable.createdAt);

  const result = await Promise.all(rows.map(buildPaymentResponse));
  res.json(result);
});

router.post("/payments", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Compute running balance after this payment
  const currentBalance = await computeRunningBalance(parsed.data.distributorId);
  const runningBalance = currentBalance - parsed.data.amount;

  const dateStr = parsed.data.date instanceof Date ? parsed.data.date.toISOString().split("T")[0] : String(parsed.data.date);
  const [payment] = await db
    .insert(paymentsTable)
    .values({
      date: dateStr,
      distributorId: parsed.data.distributorId,
      branchId: parsed.data.branchId ?? null,
      amount: String(parsed.data.amount),
      method: parsed.data.method,
      referenceNumber: parsed.data.referenceNumber ?? null,
      remarks: parsed.data.remarks ?? null,
      runningBalance: String(runningBalance),
    })
    .returning();

  // Auto-notification
  await db.insert(notificationsTable).values({
    type: "payment_received",
    title: "Payment Received",
    message: `Payment of Rs. ${parsed.data.amount.toLocaleString()} received via ${parsed.data.method}.`,
    distributorId: parsed.data.distributorId,
    isRead: false,
  });

  const result = await buildPaymentResponse(payment);
  res.status(201).json(result);
});

router.get("/payments/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetPaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [p] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, params.data.id));
  if (!p) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  res.json(await buildPaymentResponse(p));
});

router.patch("/payments/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdatePaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.date !== undefined) updateData.date = parsed.data.date;
  if (parsed.data.amount !== undefined) updateData.amount = String(parsed.data.amount);
  if (parsed.data.method !== undefined) updateData.method = parsed.data.method;
  if (parsed.data.referenceNumber !== undefined) updateData.referenceNumber = parsed.data.referenceNumber;
  if (parsed.data.remarks !== undefined) updateData.remarks = parsed.data.remarks;

  const [updated] = await db
    .update(paymentsTable)
    .set(updateData as any)
    .where(eq(paymentsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  res.json(await buildPaymentResponse(updated));
});

router.delete("/payments/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeletePaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db.delete(paymentsTable).where(eq(paymentsTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
