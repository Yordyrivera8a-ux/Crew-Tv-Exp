import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, cartsTable, cartItemsTable, productsTable } from "@workspace/db";
import { z } from "zod";

const router: IRouter = Router();

const GetCartQuery = z.object({ sessionId: z.string() });

const AddToCartBody = z.object({
  sessionId: z.string(),
  productId: z.number().int().optional(),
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

  // Fetch actual product data for items that have a productId
  const productIds = items.map((i) => i.productId).filter((id): id is number => id != null);
  const products = productIds.length > 0
    ? await db.select().from(productsTable).where(
        productIds.length === 1
          ? eq(productsTable.id, productIds[0])
          : eq(productsTable.id, productIds[0]) // fallback — loop below handles the rest
      )
    : [];

  // Build a lookup map
  const productMap = new Map<number, typeof products[0]>();
  if (productIds.length > 0) {
    const rows = await db.select().from(productsTable);
    rows.forEach((p) => productMap.set(p.id, p));
  }

  const mapped = items.map((item) => {
    const realProduct = item.productId ? productMap.get(item.productId) : null;
    return {
      id: item.id,
      cartId: item.cartId,
      shopifyProductId: item.shopifyProductId,
      shopifyVariantId: item.shopifyVariantId,
      shopifyHandle: item.shopifyHandle,
      productId: item.productId ?? 0,
      quantity: item.quantity,
      size: item.size,
      color: item.color,
      price: parseFloat(item.price),
      product: {
        id: realProduct?.id ?? 0,
        name: realProduct?.name ?? item.productName,
        imageUrl: realProduct?.imageUrl ?? item.productImage ?? null,
        description: realProduct?.description ?? null,
        price: realProduct ? parseFloat(realProduct.price) : parseFloat(item.price),
        originalPrice: null,
        category: realProduct?.category ?? "",
        images: realProduct?.images ?? [],
        sizes: realProduct?.sizes ?? [],
        colors: realProduct?.colors ?? [],
        inStock: realProduct?.inStock ?? true,
        stockQuantity: realProduct?.stockQuantity ?? null,
        featured: realProduct?.featured ?? false,
        tags: realProduct?.tags ?? [],
        createdAt: (realProduct?.createdAt ?? item.createdAt).toISOString(),
      },
    };
  });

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

  // Match by productId (preferred) or by name+size+color as fallback
  const existing = allItems.find((i) => {
    if (parsed.data.productId && i.productId) {
      return (
        i.productId === parsed.data.productId &&
        i.size === (parsed.data.size ?? null) &&
        i.color === (parsed.data.color ?? null)
      );
    }
    return (
      i.productName === parsed.data.productName &&
      i.shopifyVariantId === (parsed.data.shopifyVariantId ?? null) &&
      i.shopifyProductId === (parsed.data.shopifyProductId ?? null) &&
      i.size === (parsed.data.size ?? null) &&
      i.color === (parsed.data.color ?? null)
    );
  });

  if (existing) {
    await db
      .update(cartItemsTable)
      .set({ quantity: existing.quantity + parsed.data.quantity })
      .where(eq(cartItemsTable.id, existing.id));
  } else {
    await db.insert(cartItemsTable).values({
      cartId: cart.id,
      productId: parsed.data.productId ?? null,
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
