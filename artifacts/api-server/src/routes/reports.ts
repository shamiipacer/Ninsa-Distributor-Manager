import { Router, type IRouter } from "express";
import { eq, sum, count, gte, lte, and, sql } from "drizzle-orm";
import { db, invoicesTable, paymentsTable, distributorsTable, branchesTable } from "@workspace/db";
import { requireAuth, requireAdmin } from "../middlewares/requireAuth";
import { GetSalesReportQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/reports/sales", requireAdmin, async (req, res): Promise<void> => {
  const params = GetSalesReportQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const conditions = [];
  if (params.data.dateFrom) conditions.push(gte(invoicesTable.date, params.data.dateFrom instanceof Date ? params.data.dateFrom.toISOString().split("T")[0] : String(params.data.dateFrom)));
  if (params.data.dateTo) conditions.push(lte(invoicesTable.date, params.data.dateTo instanceof Date ? params.data.dateTo.toISOString().split("T")[0] : String(params.data.dateTo)));
  if (params.data.branchId) conditions.push(eq(invoicesTable.branchId, params.data.branchId));

  const invoices = conditions.length > 0
    ? await db.select().from(invoicesTable).where(and(...conditions))
    : await db.select().from(invoicesTable);

  const totalAmount = invoices.reduce((acc, inv) => acc + parseFloat(inv.totalAmount), 0);
  const totalPackets = invoices.reduce((acc, inv) => acc + inv.totalPackets, 0);

  // By status
  const byStatus = [
    { label: "Paid", value: invoices.filter(i => i.status === "paid").reduce((a, i) => a + parseFloat(i.totalAmount), 0), count: invoices.filter(i => i.status === "paid").length },
    { label: "Partial", value: invoices.filter(i => i.status === "partial").reduce((a, i) => a + parseFloat(i.totalAmount), 0), count: invoices.filter(i => i.status === "partial").length },
    { label: "Pending", value: invoices.filter(i => i.status === "pending").reduce((a, i) => a + parseFloat(i.totalAmount), 0), count: invoices.filter(i => i.status === "pending").length },
  ];

  // By branch
  const branches = await db.select().from(branchesTable);
  const byBranch = branches.map(b => ({
    label: b.name,
    value: invoices.filter(i => i.branchId === b.id).reduce((a, i) => a + parseFloat(i.totalAmount), 0),
    count: invoices.filter(i => i.branchId === b.id).length,
  })).filter(b => b.count > 0);

  // By distributor
  const distributors = await db.select().from(distributorsTable);
  const byDistributor = distributors.map(d => ({
    label: d.name,
    value: invoices.filter(i => i.distributorId === d.id).reduce((a, i) => a + parseFloat(i.totalAmount), 0),
    count: invoices.filter(i => i.distributorId === d.id).length,
  })).filter(d => d.count > 0).sort((a, b) => b.value - a.value).slice(0, 10);

  res.json({
    totalInvoices: invoices.length,
    totalAmount,
    totalPackets,
    dateFrom: params.data.dateFrom ?? null,
    dateTo: params.data.dateTo ?? null,
    byBranch,
    byDistributor,
    byStatus,
  });
});

router.get("/reports/outstanding", requireAdmin, async (_req, res): Promise<void> => {
  const distributors = await db.select().from(distributorsTable);

  const withBalances = await Promise.all(distributors.map(async (d) => {
    const [iAgg] = await db.select({ total: sum(invoicesTable.totalAmount) }).from(invoicesTable).where(eq(invoicesTable.distributorId, d.id));
    const [pAgg] = await db.select({ total: sum(paymentsTable.amount) }).from(paymentsTable).where(eq(paymentsTable.distributorId, d.id));
    const tp = parseFloat(iAgg?.total ?? "0");
    const tpaid = parseFloat(pAgg?.total ?? "0");
    return {
      distributorId: d.id,
      distributorName: d.name,
      distributorCode: d.distributorCode,
      totalPurchase: tp,
      totalPaid: tpaid,
      balance: tp - tpaid,
    };
  }));

  res.json(withBalances);
});

router.get("/reports/analytics", requireAdmin, async (_req, res): Promise<void> => {
  const invoices = await db.select().from(invoicesTable);

  const qty10s = invoices.reduce((a, i) => a + i.qty10s, 0);
  const qty50s = invoices.reduce((a, i) => a + i.qty50s, 0);
  const qtyHalfKg = invoices.reduce((a, i) => a + i.qtyHalfKg, 0);
  const qty1Kg = invoices.reduce((a, i) => a + i.qty1Kg, 0);

  const productBreakdown = [
    { productName: "10s", totalQuantity: qty10s, totalAmount: invoices.reduce((a, i) => a + (i.qty10s * parseFloat(i.price10s)), 0) },
    { productName: "50s", totalQuantity: qty50s, totalAmount: invoices.reduce((a, i) => a + (i.qty50s * parseFloat(i.price50s)), 0) },
    { productName: "Half KG", totalQuantity: qtyHalfKg, totalAmount: invoices.reduce((a, i) => a + (i.qtyHalfKg * parseFloat(i.priceHalfKg)), 0) },
    { productName: "1 KG", totalQuantity: qty1Kg, totalAmount: invoices.reduce((a, i) => a + (i.qty1Kg * parseFloat(i.price1Kg)), 0) },
  ];

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthlyMap: Record<string, { totalSales: number; totalPayments: number }> = {};
  for (const inv of invoices) {
    const d = new Date(inv.date);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    if (!monthlyMap[key]) monthlyMap[key] = { totalSales: 0, totalPayments: 0 };
    monthlyMap[key].totalSales += parseFloat(inv.totalAmount);
  }

  const monthlyTrend = Object.entries(monthlyMap).map(([key, val]) => {
    const [year, month] = key.split("-").map(Number);
    return { year, month, monthLabel: monthNames[month - 1], ...val };
  }).sort((a, b) => a.year - b.year || a.month - b.month);

  const [totalSalesAgg] = await db.select({ total: sum(invoicesTable.totalAmount) }).from(invoicesTable);
  const [totalPaidAgg] = await db.select({ total: sum(paymentsTable.amount) }).from(paymentsTable);
  const totalSales = parseFloat(totalSalesAgg?.total ?? "0");
  const totalPaid = parseFloat(totalPaidAgg?.total ?? "0");
  const collectionRate = totalSales > 0 ? (totalPaid / totalSales) * 100 : 0;

  res.json({ productBreakdown, monthlyTrend, collectionRate });
});

export default router;
