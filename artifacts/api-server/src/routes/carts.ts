import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, cartsTable, cartItemsTable } from "@workspace/db";
import { z } from "zod";

const router: IRouter = Router();

const GetCartQuery = z.object({ sessionId: z.string() });

const AddToCartBody = z.object({
  sessionId: z.string(),
  shopifyProductId: z.string().optional(),
  shopifyVariantId: z.string().optional(),
  shopifyHandle: z.string().optional(),
  productName: z.string().default(""),
  productImage: z.string().optional(),
  quantity: z.number().int().min(1).default(1),
  size: z.string().optional(),
  color: z.string().optional(),
  price: z.number(),
});

const UpdateItemBody = z.object({ quantity: z.number().int().min(1) });
const ItemParams = z.object({ itemId: z.coerce.number().int() });

async function getCartWithItems(cartId: number) {
  const [cart] = await db.select().from(cartsTable).where(eq(cartsTable.id, cartId));
  if (!cart) return null;

  const items = await db
    .select()
    .from(cartItemsTable)
    .where(eq(cartItemsTable.cartId, cartId));

  const mapped = items.map((item) => ({
    id: item.id,
    cartId: item.cartId,
    shopifyProductId: item.shopifyProductId,
    shopifyVariantId: item.shopifyVariantId,
    shopifyHandle: item.shopifyHandle,
    productId: 0,
    quantity: item.quantity,
    size: item.size,
    color: item.color,
    price: parseFloat(item.price),
    product: {
      id: 0,
      name: item.productName,
      imageUrl: item.productImage ?? null,
      description: null,
      price: parseFloat(item.price),
      originalPrice: null,
      category: "",
      images: [],
      sizes: [],
      colors: [],
      inStock: true,
      featured: false,
      tags: [],
      createdAt: item.createdAt.toISOString(),
    },
  }));

  const total = mapped.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const itemCount = mapped.reduce((sum, i) => sum + i.quantity, 0);

  return { id: cart.id, sessionId: cart.sessionId, items: mapped, total, itemCount };
}

router.get("/cart", async (req, res): Promise<void> => {
  const parsed = GetCartQuery.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let [cart] = await db.select().from(cartsTable).where(eq(cartsTable.sessionId, parsed.data.sessionId));
  if (!cart) {
    [cart] = await db.insert(cartsTable).values({ sessionId: parsed.data.sessionId }).returning();
  }

  res.json(await getCartWithItems(cart.id));
});

router.post("/cart/items", async (req, res): Promise<void> => {
  const parsed = AddToCartBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let [cart] = await db.select().from(cartsTable).where(eq(cartsTable.sessionId, parsed.data.sessionId));
  if (!cart) {
    [cart] = await db.insert(cartsTable).values({ sessionId: parsed.data.sessionId }).returning();
  }

  const allItems = await db.select().from(cartItemsTable).where(eq(cartItemsTable.cartId, cart.id));

  const existing = allItems.find(
    (i) =>
      i.productName === parsed.data.productName &&
      i.shopifyVariantId === (parsed.data.shopifyVariantId ?? null) &&
      i.shopifyProductId === (parsed.data.shopifyProductId ?? null) &&
      i.size === (parsed.data.size ?? null) &&
      i.color === (parsed.data.color ?? null),
  );

  if (existing) {
    await db
      .update(cartItemsTable)
      .set({ quantity: existing.quantity + parsed.data.quantity })
      .where(eq(cartItemsTable.id, existing.id));
  } else {
    await db.insert(cartItemsTable).values({
      cartId: cart.id,
      shopifyProductId: parsed.data.shopifyProductId ?? null,
      shopifyVariantId: parsed.data.shopifyVariantId ?? null,
      shopifyHandle: parsed.data.shopifyHandle ?? null,
      productName: parsed.data.productName,
      productImage: parsed.data.productImage ?? null,
      quantity: parsed.data.quantity,
      size: parsed.data.size ?? null,
      color: parsed.data.color ?? null,
      price: String(parsed.data.price),
    });
  }

  res.status(201).json(await getCartWithItems(cart.id));
});

router.patch("/cart/items/:itemId", async (req, res): Promise<void> => {
  const params = ItemParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const body = UpdateItemBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const [item] = await db.select().from(cartItemsTable).where(eq(cartItemsTable.id, params.data.itemId));
  if (!item) { res.status(404).json({ error: "Cart item not found" }); return; }

  await db.update(cartItemsTable).set({ quantity: body.data.quantity }).where(eq(cartItemsTable.id, params.data.itemId));
  res.json(await getCartWithItems(item.cartId));
});

router.delete("/cart/items/:itemId", async (req, res): Promise<void> => {
  const params = ItemParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [item] = await db.select().from(cartItemsTable).where(eq(cartItemsTable.id, params.data.itemId));
  if (!item) { res.status(404).json({ error: "Cart item not found" }); return; }

  await db.delete(cartItemsTable).where(eq(cartItemsTable.id, params.data.itemId));
  res.json(await getCartWithItems(item.cartId));
});

export default router;
