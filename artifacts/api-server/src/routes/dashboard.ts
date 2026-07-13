import { Router, type IRouter } from "express";
import { eq, sum, count, gte, lte, and, sql } from "drizzle-orm";
import { db, distributorsTable, invoicesTable, paymentsTable, usersTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/dashboard/summary", requireAuth, async (_req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];

  const [totalDistributors] = await db.select({ count: count() }).from(distributorsTable);
  const [totalSalesAgg] = await db.select({ total: sum(invoicesTable.totalAmount) }).from(invoicesTable);
  const [todaySalesAgg] = await db.select({ total: sum(invoicesTable.totalAmount) }).from(invoicesTable).where(eq(invoicesTable.date, today));
  const [totalPaymentsAgg] = await db.select({ total: sum(paymentsTable.amount) }).from(paymentsTable);
  const [pendingAgg] = await db.select({ total: sum(invoicesTable.totalAmount) }).from(invoicesTable).where(eq(invoicesTable.status, "pending"));

  const totalSales = parseFloat(totalSalesAgg?.total ?? "0");
  const totalPaid = parseFloat(totalPaymentsAgg?.total ?? "0");

  res.json({
    totalDistributors: totalDistributors?.count ?? 0,
    todaySales: parseFloat(todaySalesAgg?.total ?? "0"),
    totalSales,
    totalPaymentsReceived: totalPaid,
    pendingPayments: parseFloat(pendingAgg?.total ?? "0"),
    outstandingAmount: totalSales - totalPaid,
  });
});

router.get("/dashboard/monthly-sales", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db.execute(sql`
    SELECT
      EXTRACT(YEAR FROM date::date) AS year,
      EXTRACT(MONTH FROM date::date) AS month,
      SUM(total_amount) AS total_sales
    FROM invoices
    WHERE date::date >= NOW() - INTERVAL '12 months'
    GROUP BY year, month
    ORDER BY year, month
  `);

  const paymentRows = await db.execute(sql`
    SELECT
      EXTRACT(YEAR FROM date::date) AS year,
      EXTRACT(MONTH FROM date::date) AS month,
      SUM(amount) AS total_payments
    FROM payments
    WHERE date::date >= NOW() - INTERVAL '12 months'
    GROUP BY year, month
    ORDER BY year, month
  `);

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const salesMap = new Map<string, number>();
  for (const r of rows.rows as any[]) {
    salesMap.set(`${r.year}-${r.month}`, parseFloat(r.total_sales ?? 0));
  }

  const result = (rows.rows as any[]).map((r: any) => {
    const key = `${r.year}-${r.month}`;
    const payRow = (paymentRows.rows as any[]).find((p: any) => `${p.year}-${p.month}` === key);
    return {
      year: parseInt(r.year),
      month: parseInt(r.month),
      monthLabel: monthNames[parseInt(r.month) - 1],
      totalSales: parseFloat(r.total_sales ?? 0),
      totalPayments: parseFloat(payRow?.total_payments ?? 0),
    };
  });

  res.json(result);
});

router.get("/dashboard/top-distributors", requireAuth, async (_req, res): Promise<void> => {
  const distributors = await db.select().from(distributorsTable);

  const withBalances = await Promise.all(distributors.map(async (d) => {
    const [iAgg] = await db.select({ total: sum(invoicesTable.totalAmount) }).from(invoicesTable).where(eq(invoicesTable.distributorId, d.id));
    const [pAgg] = await db.select({ total: sum(paymentsTable.amount) }).from(paymentsTable).where(eq(paymentsTable.distributorId, d.id));
    const tp = parseFloat(iAgg?.total ?? "0");
    const tpaid = parseFloat(pAgg?.total ?? "0");
    return {
      distributorId: d.id,
      name: d.name,
      distributorCode: d.distributorCode,
      totalPurchase: tp,
      totalPaid: tpaid,
      balance: tp - tpaid,
    };
  }));

  withBalances.sort((a, b) => b.totalPurchase - a.totalPurchase);
  res.json(withBalances.slice(0, 10));
});

router.get("/dashboard/recent-activity", requireAuth, async (_req, res): Promise<void> => {
  const recentInvoices = await db
    .select()
    .from(invoicesTable)
    .orderBy(sql`created_at DESC`)
    .limit(5);

  const recentPayments = await db
    .select()
    .from(paymentsTable)
    .orderBy(sql`created_at DESC`)
    .limit(5);

  const activity = [
    ...recentInvoices.map((inv) => ({
      id: inv.id,
      type: "invoice" as const,
      title: `Invoice ${inv.invoiceNumber}`,
      description: `Rs. ${parseFloat(inv.totalAmount).toLocaleString()} — ${inv.status}`,
      amount: parseFloat(inv.totalAmount),
      distributorName: null,
      createdAt: inv.createdAt.toISOString(),
    })),
    ...recentPayments.map((p) => ({
      id: p.id,
      type: "payment" as const,
      title: "Payment Received",
      description: `Rs. ${parseFloat(p.amount).toLocaleString()} via ${p.method}`,
      amount: parseFloat(p.amount),
      distributorName: null,
      createdAt: p.createdAt.toISOString(),
    })),
  ];

  activity.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json(activity.slice(0, 10));
});

router.get("/dashboard/distributor-summary", requireAuth, async (req, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  const distributorId = user?.distributorId;

  if (!distributorId) {
    res.status(403).json({ error: "Not a distributor account" });
    return;
  }

  const [iAgg] = await db.select({ total: sum(invoicesTable.totalAmount) }).from(invoicesTable).where(eq(invoicesTable.distributorId, distributorId));
  const [pAgg] = await db.select({ total: sum(paymentsTable.amount) }).from(paymentsTable).where(eq(paymentsTable.distributorId, distributorId));

  const totalPurchase = parseFloat(iAgg?.total ?? "0");
  const totalPaid = parseFloat(pAgg?.total ?? "0");

  const lastPayments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.distributorId, distributorId))
    .orderBy(sql`created_at DESC`)
    .limit(1);

  const lastPayment = lastPayments[0];

  res.json({
    distributorName: user.name,
    totalPurchase,
    totalPaid,
    outstanding: totalPurchase - totalPaid,
    lastTransaction: lastPayment?.date ?? null,
    lastTransactionAmount: lastPayment ? parseFloat(lastPayment.amount) : null,
  });
});

export default router;
