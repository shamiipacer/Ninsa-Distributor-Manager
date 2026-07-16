import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { hashPassword, verifyPassword, signToken } from "../lib/auth";
import { requireAuth } from "../middlewares/requireAuth";
import {
  AdminLoginBody,
  DistributorLoginBody,
  DistributorRegisterBody,
  ChangePasswordBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

// Admin Login
router.post("/auth/admin/login", async (req, res): Promise<void> => {
  const parsed = AdminLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, parsed.data.email));

  if (!user || user.role !== "admin") {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  console.log("========== LOGIN DEBUG ==========");
console.log("Email:", parsed.data.email);
console.log("Password entered:", parsed.data.password);
console.log("Stored hash:", user.passwordHash);

const valid = await verifyPassword(parsed.data.password, user.passwordHash);

console.log("Password valid:", valid);
console.log("================================");

if (!valid) {
  res.status(401).json({ error: "Invalid credentials" });
  return;
}

  const token = signToken({ id: user.id, role: user.role });
  res.json({
    token,
    user: {
      id: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      phone: user.phone,
      profilePicture: user.profilePicture,
      distributorId: user.distributorId,
    },
  });
});

// Distributor Login
router.post("/auth/distributor/login", async (req, res): Promise<void> => {
  const parsed = DistributorLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.phone, parsed.data.phone));

  if (!user || user.role !== "distributor") {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const token = signToken({ id: user.id, role: user.role });
  res.json({
    token,
    user: {
      id: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      phone: user.phone,
      profilePicture: user.profilePicture,
      distributorId: user.distributorId,
    },
  });
});

// Distributor Register
router.post("/auth/distributor/register", async (req, res): Promise<void> => {
  const parsed = DistributorRegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const [user] = await db
    .insert(usersTable)
    .values({
      role: "distributor",
      name: parsed.data.name,
      phone: parsed.data.phone,
      passwordHash,
      profilePicture: parsed.data.profilePicture ?? null,
    })
    .returning();

  const token = signToken({ id: user.id, role: user.role });
  res.status(201).json({
    token,
    user: {
      id: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      phone: user.phone,
      profilePicture: user.profilePicture,
      distributorId: user.distributorId,
    },
  });
});

// Get current user
router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({
    id: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    phone: user.phone,
    profilePicture: user.profilePicture,
    distributorId: user.distributorId,
  });
});

// Logout (stateless — just acknowledge)
router.post("/auth/logout", (_req, res): void => {
  res.json({ ok: true });
});

// Change password
router.post("/auth/change-password", requireAuth, async (req, res): Promise<void> => {
  const parsed = ChangePasswordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const valid = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Current password is incorrect" });
    return;
  }

  const newHash = await hashPassword(parsed.data.newPassword);
  await db.update(usersTable).set({ passwordHash: newHash }).where(eq(usersTable.id, user.id));
  res.json({ ok: true });
});

export default router;
