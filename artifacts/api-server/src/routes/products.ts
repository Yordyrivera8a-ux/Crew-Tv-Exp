import { Router, type IRouter } from "express";
import { desc, eq, sql } from "drizzle-orm";
import { db, productsTable } from "@workspace/db";
import {
  ListProductsQueryParams,
  GetProductParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/products/featured", async (_req, res): Promise<void> => {
  const products = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.featured, true))
    .orderBy(desc(productsTable.updatedAt))
    .limit(6);

  const mapped = products.map((p) => ({
    ...p,
    price: parseFloat(p.price),
    originalPrice: p.originalPrice ? parseFloat(p.originalPrice) : null,
  }));
  res.json(mapped);
});

router.get("/products/categories", async (_req, res): Promise<void> => {
  const rows = await db
    .selectDistinct({ category: productsTable.category })
    .from(productsTable);
  res.json(rows.map((r) => r.category));
});

router.get("/products", async (req, res): Promise<void> => {
  const parsed = ListProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let query = db.select().from(productsTable).$dynamic();

  if (parsed.data.category) {
    query = query.where(eq(productsTable.category, parsed.data.category));
  }
  if (parsed.data.featured !== undefined) {
    query = query.where(eq(productsTable.featured, parsed.data.featured));
  }

  const products = await query.orderBy(desc(productsTable.updatedAt));
  const mapped = products.map((p) => ({
    ...p,
    price: parseFloat(p.price),
    originalPrice: p.originalPrice ? parseFloat(p.originalPrice) : null,
  }));
  res.json(mapped);
});

router.get("/products/handle/:handle", async (req, res): Promise<void> => {
  const handle = req.params.handle;

  // Try lookup by handle string first
  let [product] = await db.select().from(productsTable).where(eq(productsTable.handle, handle));

  // Fall back to numeric ID if no handle match
  if (!product) {
    const id = parseInt(handle, 10);
    if (!isNaN(id)) {
      [product] = await db.select().from(productsTable).where(eq(productsTable.id, id));
    }
  }

  if (!product) { res.status(404).json({ error: "Product not found" }); return; }

  res.json({
    ...product,
    price: parseFloat(product.price),
    originalPrice: product.originalPrice ? parseFloat(product.originalPrice) : null,
  });
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const parsed = GetProductParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, parsed.data.id));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json({
    ...product,
    price: parseFloat(product.price),
    originalPrice: product.originalPrice ? parseFloat(product.originalPrice) : null,
  });
});

router.get("/store/stats", async (_req, res): Promise<void> => {
  const [totalProducts] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(productsTable);

  const [featuredCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(productsTable)
    .where(eq(productsTable.featured, true));

  const categories = await db
    .selectDistinct({ category: productsTable.category })
    .from(productsTable);

  res.json({
    totalProducts: totalProducts?.count ?? 0,
    totalOrders: 0,
    categories: categories.length,
    featuredCount: featuredCount?.count ?? 0,
  });
});

export default router;
