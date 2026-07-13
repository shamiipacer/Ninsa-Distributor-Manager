import { Router, type IRouter } from "express";
import { db, settingsTable } from "@workspace/db";
import { requireAuth, requireAdmin } from "../middlewares/requireAuth";
import { UpdateSettingsBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/settings", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db.select().from(settingsTable);
  if (rows.length === 0) {
    // Seed default settings
    const [settings] = await db.insert(settingsTable).values({}).returning();
    res.json(settings);
    return;
  }
  res.json(rows[0]);
});

router.patch("/settings", requireAdmin, async (req, res): Promise<void> => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let rows = await db.select().from(settingsTable);
  if (rows.length === 0) {
    const [settings] = await db.insert(settingsTable).values({}).returning();
    rows = [settings];
  }

  const [updated] = await db
    .update(settingsTable)
    .set(parsed.data)
    .returning();

  res.json(updated);
});

export default router;
