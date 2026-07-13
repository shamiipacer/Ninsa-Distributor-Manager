import { Router, type IRouter } from "express";
import { eq, sum, ilike, or, and } from "drizzle-orm";
import { db, distributorsTable, invoicesTable, paymentsTable, usersTable } from "@workspace/db";
import { hashPassword } from "../lib/auth";
import { requireAuth, requireAdmin } from "../middlewares/requireAuth";
import {
  CreateDistributorBody,
  UpdateDistributorBody,
  GetDistributorParams,
  UpdateDistributorParams,
  DeleteDistributorParams,
  BlockDistributorParams,
  ActivateDistributorParams,
  GetDistributorBalanceParams,
  ListDistributorsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getDistributorWithBalance(id: number) {
  const [distributor] = await db.select().from(distributorsTable).where(eq(distributorsTable.id, id));
  if (!distributor) return null;

  const [invoiceAgg] = await db
    .select({ total: sum(invoicesTable.totalAmount) })
    .from(invoicesTable)
    .where(eq(invoicesTable.distributorId, id));

  const [paymentAgg] = await db
    .select({ total: sum(paymentsTable.amount) })
    .from(paymentsTable)
    .where(eq(paymentsTable.distributorId, id));

  const totalPurchase = parseFloat(invoiceAgg?.total ?? "0");
  const totalPaid = parseFloat(paymentAgg?.total ?? "0");

  return {
    ...distributor,
    totalPurchase,
    totalPaid,
    balance: totalPurchase - totalPaid,
  };
}

router.get("/distributors", requireAuth, async (req, res): Promise<void> => {
  const params = ListDistributorsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  let query = db.select().from(distributorsTable);
  const conditions = [];

  if (params.data.search) {
    conditions.push(
      or(
        ilike(distributorsTable.name, `%${params.data.search}%`),
        ilike(distributorsTable.phone, `%${params.data.search}%`),
        ilike(distributorsTable.distributorCode, `%${params.data.search}%`),
      )
    );
  }
  if (params.data.status) {
    conditions.push(eq(distributorsTable.status, params.data.status as "active" | "blocked"));
  }
  if (params.data.city) {
    conditions.push(ilike(distributorsTable.city, `%${params.data.city}%`));
  }

  const rows = conditions.length > 0
    ? await (query as any).where(and(...conditions))
    : await query;

  // attach balances
  const withBalances = await Promise.all(rows.map(async (d: typeof distributorsTable.$inferSelect) => {
    const [iAgg] = await db.select({ total: sum(invoicesTable.totalAmount) }).from(invoicesTable).where(eq(invoicesTable.distributorId, d.id));
    const [pAgg] = await db.select({ total: sum(paymentsTable.amount) }).from(paymentsTable).where(eq(paymentsTable.distributorId, d.id));
    const tp = parseFloat(iAgg?.total ?? "0");
    const tpaid = parseFloat(pAgg?.total ?? "0");
    return { ...d, totalPurchase: tp, totalPaid: tpaid, balance: tp - tpaid };
  }));

  res.json(withBalances);
});

router.post("/distributors", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateDistributorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { password, ...distData } = parsed.data;

  const [distributor] = await db
    .insert(distributorsTable)
    .values({
      name: distData.name,
      phone: distData.phone,
      cnic: distData.cnic,
      distributorCode: distData.distributorCode,
      address: distData.address,
      city: distData.city,
      profilePicture: distData.profilePicture ?? null,
    })
    .returning();

  // Create user account for distributor
  if (password) {
    const passwordHash = await hashPassword(password);
    await db.insert(usersTable).values({
      role: "distributor",
      name: distributor.name,
      phone: distributor.phone,
      passwordHash,
      distributorId: distributor.id,
    });
  }

  res.status(201).json({ ...distributor, totalPurchase: 0, totalPaid: 0, balance: 0 });
});

router.get("/distributors/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetDistributorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const distributor = await getDistributorWithBalance(params.data.id);
  if (!distributor) {
    res.status(404).json({ error: "Distributor not found" });
    return;
  }

  res.json(distributor);
});

router.patch("/distributors/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateDistributorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateDistributorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [updated] = await db
    .update(distributorsTable)
    .set(parsed.data)
    .where(eq(distributorsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Distributor not found" });
    return;
  }

  res.json({ ...updated, totalPurchase: 0, totalPaid: 0, balance: 0 });
});

router.delete("/distributors/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteDistributorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(distributorsTable)
    .where(eq(distributorsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Distributor not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/distributors/:id/block", requireAdmin, async (req, res): Promise<void> => {
  const params = BlockDistributorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [updated] = await db
    .update(distributorsTable)
    .set({ status: "blocked" })
    .where(eq(distributorsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Distributor not found" });
    return;
  }

  const result = await getDistributorWithBalance(params.data.id);
  res.json(result);
});

router.post("/distributors/:id/activate", requireAdmin, async (req, res): Promise<void> => {
  const params = ActivateDistributorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [updated] = await db
    .update(distributorsTable)
    .set({ status: "active" })
    .where(eq(distributorsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Distributor not found" });
    return;
  }

  const result = await getDistributorWithBalance(params.data.id);
  res.json(result);
});

router.get("/distributors/:id/balance", requireAuth, async (req, res): Promise<void> => {
  const params = GetDistributorBalanceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const distributor = await getDistributorWithBalance(params.data.id);
  if (!distributor) {
    res.status(404).json({ error: "Distributor not found" });
    return;
  }

  res.json({
    distributorId: distributor.id,
    distributorName: distributor.name,
    distributorCode: distributor.distributorCode,
    totalPurchase: distributor.totalPurchase,
    totalPaid: distributor.totalPaid,
    balance: distributor.balance,
  });
});

export default router;
