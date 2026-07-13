import { Router, type IRouter } from "express";
import { eq, or, isNull } from "drizzle-orm";
import { db, notificationsTable, usersTable } from "@workspace/db";
import { requireAuth, requireAdmin } from "../middlewares/requireAuth";
import {
  CreateNotificationBody,
  ListNotificationsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/notifications", requireAuth, async (req, res): Promise<void> => {
  const params = ListNotificationsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  // Get distributor ID if user is a distributor
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  
  let rows;
  if (user?.role === "admin") {
    // Admin sees all notifications
    if (params.data.unreadOnly) {
      rows = await db.select().from(notificationsTable).where(eq(notificationsTable.isRead, false));
    } else {
      rows = await db.select().from(notificationsTable).orderBy(notificationsTable.createdAt);
    }
  } else {
    // Distributor sees their own + global notifications
    const distId = user?.distributorId;
    const condition = distId
      ? or(eq(notificationsTable.distributorId, distId), isNull(notificationsTable.distributorId))
      : isNull(notificationsTable.distributorId);
    
    rows = await db.select().from(notificationsTable).where(condition!).orderBy(notificationsTable.createdAt);
    
    if (params.data.unreadOnly) {
      rows = rows.filter(r => !r.isRead);
    }
  }

  res.json(rows);
});

router.post("/notifications", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateNotificationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [notification] = await db
    .insert(notificationsTable)
    .values({
      type: parsed.data.type,
      title: parsed.data.title,
      message: parsed.data.message,
      distributorId: parsed.data.distributorId ?? null,
      isRead: false,
    })
    .returning();

  res.status(201).json(notification);
});

router.post("/notifications/:id/read", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);

  await db.update(notificationsTable).set({ isRead: true }).where(eq(notificationsTable.id, id));
  res.json({ ok: true });
});

router.post("/notifications/read-all", requireAuth, async (_req, res): Promise<void> => {
  await db.update(notificationsTable).set({ isRead: true });
  res.json({ ok: true });
});

export default router;
