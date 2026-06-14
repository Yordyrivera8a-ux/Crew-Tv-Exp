import { Router } from "express";
import jwt from "jsonwebtoken";
import { db, productsTable as products, ordersTable as orders } from "@workspace/db";
import { eq, sql, count, sum, and, ilike, or } from "drizzle-orm";
import { adminAuth, type AdminRequest } from "../middleware/admin-auth.js";

const router = Router();

/* ─── LOGIN ────────────────────────────────────────────── */
router.post("/admin/login", async (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string };

  const validUser = process.env.ADMIN_USERNAME ?? "admin";
  const validPass = process.env.ADMIN_PASSWORD ?? "crew2025";

  if (username !== validUser || password !== validPass) {
    res.status(401).json({ error: "Credenciales incorrectas" });
    return;
  }

  const secret = process.env.SESSION_SECRET ?? "crew-secret";
  const token = jwt.sign({ username }, secret, { expiresIn: "7d" });
  res.json({ token, username });
});

/* ─── ME ────────────────────────────────────────────────── */
router.get("/admin/me", adminAuth, (req: AdminRequest, res) => {
  res.json({ username: req.admin?.username });
});

/* ─── DASHBOARD STATS ───────────────────────────────────── */
router.get("/admin/stats", adminAuth, async (_req, res) => {
  const [totalRow] = await db.select({ count: count() }).from(products);
  const [activeRow] = await db
    .select({ count: count() })
    .from(products)
    .where(eq(products.inStock, true));
  const [outRow] = await db
    .select({ count: count() })
    .from(products)
    .where(eq(products.inStock, false));
  const [ordersRow] = await db.select({ count: count() }).from(orders);
  const [revenueRow] = await db
    .select({ total: sum(orders.total) })
    .from(orders)
    .where(eq(orders.status, "paid"));

  const categoriesRaw = await db
    .select({ category: products.category, count: count() })
    .from(products)
    .groupBy(products.category)
    .orderBy(sql`count(*) desc`);

  res.json({
    totalProducts: totalRow.count,
    activeProducts: activeRow.count,
    outOfStock: outRow.count,
    totalOrders: ordersRow.count,
    totalRevenue: revenueRow.total ?? 0,
    byCategory: categoriesRaw,
  });
});

/* ─── LIST PRODUCTS ─────────────────────────────────────── */
router.get("/admin/products", adminAuth, async (req, res) => {
  const { search, category, status, page = "1", limit = "50" } = req.query as Record<string, string>;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const conditions = [];
  if (category && category !== "all") conditions.push(eq(products.category, category));
  if (status === "active") conditions.push(eq(products.inStock, true));
  if (status === "out") conditions.push(eq(products.inStock, false));
  if (search) {
    conditions.push(
      or(
        ilike(products.name, `%${search}%`),
        ilike(products.category, `%${search}%`)
      )
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select()
    .from(products)
    .where(where)
    .orderBy(sql`${products.updatedAt} desc`)
    .limit(parseInt(limit))
    .offset(offset);

  const [{ total }] = await db
    .select({ total: count() })
    .from(products)
    .where(where);

  res.json({ products: rows, total, page: parseInt(page), limit: parseInt(limit) });
});

/* ─── GET ONE PRODUCT ───────────────────────────────────── */
router.get("/admin/products/:id", adminAuth, async (req, res) => {
  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, parseInt(String(req.params.id))));
  if (!product) {
    res.status(404).json({ error: "Producto no encontrado" });
    return;
  }
  res.json(product);
});

/* ─── CREATE PRODUCT ────────────────────────────────────── */
router.post("/admin/products", adminAuth, async (req, res) => {
  const body = req.body as {
    name: string;
    description?: string;
    price: string;
    originalPrice?: string;
    category: string;
    imageUrl?: string;
    images?: string[];
    sizes?: string[];
    colors?: string[];
    tags?: string[];
    inStock?: boolean;
    stockQuantity?: number | null;
    featured?: boolean;
  };

  const [created] = await db
    .insert(products)
    .values({
      name: body.name,
      description: body.description ?? "",
      price: body.price,
      originalPrice: body.originalPrice ?? null,
      category: body.category,
      imageUrl: body.imageUrl ?? "",
      images: body.images ?? [],
      sizes: body.sizes ?? [],
      colors: body.colors ?? [],
      tags: body.tags ?? [],
      inStock: body.inStock ?? true,
      stockQuantity: body.stockQuantity ?? null,
      featured: body.featured ?? false,
    })
    .returning();

  res.status(201).json(created);
});

/* ─── UPDATE PRODUCT ────────────────────────────────────── */
router.patch("/admin/products/:id", adminAuth, async (req, res) => {
  const id = parseInt(String(req.params.id));
  const body = req.body as Partial<{
    name: string;
    description: string;
    price: string;
    originalPrice: string;
    category: string;
    imageUrl: string;
    images: string[];
    sizes: string[];
    colors: string[];
    tags: string[];
    inStock: boolean;
    stockQuantity: number | null;
    featured: boolean;
  }>;

  const [updated] = await db
    .update(products)
    .set({ ...body, updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Producto no encontrado" });
    return;
  }
  res.json(updated);
});

/* ─── DELETE PRODUCT ────────────────────────────────────── */
router.delete("/admin/products/:id", adminAuth, async (req, res) => {
  const id = parseInt(String(req.params.id));
  await db.delete(products).where(eq(products.id, id));
  res.json({ ok: true });
});

/* ─── ORDERS LIST ───────────────────────────────────────── */
router.get("/admin/orders", adminAuth, async (req, res) => {
  const { page = "1", limit = "30" } = req.query as Record<string, string>;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const rows = await db
    .select()
    .from(orders)
    .orderBy(sql`${orders.createdAt} desc`)
    .limit(parseInt(limit))
    .offset(offset);

  const [{ total }] = await db.select({ total: count() }).from(orders);

  res.json({ orders: rows, total });
});

export default router;
