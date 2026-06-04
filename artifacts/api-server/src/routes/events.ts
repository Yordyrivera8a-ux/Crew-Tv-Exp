import { Router } from "express";
import { db, productEventsTable } from "@workspace/db";
import { eq, count, sql } from "drizzle-orm";
import { adminAuth } from "../middleware/admin-auth.js";

const router = Router();

router.post("/events/purchase-click", async (req, res): Promise<void> => {
  const { productId, sessionId } = req.body as { productId?: number; sessionId?: string };
  if (!productId) {
    res.status(400).json({ error: "productId required" });
    return;
  }
  await db.insert(productEventsTable).values({
    productId,
    eventType: "purchase_click",
    sessionId: sessionId ?? null,
  });
  res.json({ ok: true });
});

router.get("/admin/analytics", adminAuth, async (_req, res): Promise<void> => {
  const [totalClicks] = await db
    .select({ count: count() })
    .from(productEventsTable)
    .where(eq(productEventsTable.eventType, "purchase_click"));

  const todayClicks = await db
    .select({ count: count() })
    .from(productEventsTable)
    .where(
      sql`${productEventsTable.eventType} = 'purchase_click'
          AND ${productEventsTable.createdAt} >= now() - interval '24 hours'`
    );

  const topProducts = await db
    .select({
      productId: productEventsTable.productId,
      clicks: count(),
    })
    .from(productEventsTable)
    .where(eq(productEventsTable.eventType, "purchase_click"))
    .groupBy(productEventsTable.productId)
    .orderBy(sql`count(*) desc`)
    .limit(10);

  const last7Days = await db
    .select({
      day: sql<string>`date_trunc('day', ${productEventsTable.createdAt})::date::text`,
      clicks: count(),
    })
    .from(productEventsTable)
    .where(
      sql`${productEventsTable.eventType} = 'purchase_click'
          AND ${productEventsTable.createdAt} >= now() - interval '7 days'`
    )
    .groupBy(sql`date_trunc('day', ${productEventsTable.createdAt})`)
    .orderBy(sql`date_trunc('day', ${productEventsTable.createdAt})`);

  res.json({
    totalClicks: totalClicks?.count ?? 0,
    todayClicks: todayClicks[0]?.count ?? 0,
    topProducts,
    last7Days,
  });
});

export default router;
