import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, cartsTable, cartItemsTable, productsTable } from "@workspace/db";
import {
  GetCartQueryParams,
  AddToCartBody,
  UpdateCartItemParams,
  UpdateCartItemBody,
  RemoveCartItemParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getCartWithItems(cartId: number) {
  const cart = await db
    .select()
    .from(cartsTable)
    .where(eq(cartsTable.id, cartId))
    .then((rows) => rows[0]);

  if (!cart) return null;

  const items = await db
    .select({
      id: cartItemsTable.id,
      productId: cartItemsTable.productId,
      quantity: cartItemsTable.quantity,
      size: cartItemsTable.size,
      color: cartItemsTable.color,
      price: cartItemsTable.price,
      product: {
        id: productsTable.id,
        name: productsTable.name,
        description: productsTable.description,
        price: productsTable.price,
        originalPrice: productsTable.originalPrice,
        category: productsTable.category,
        imageUrl: productsTable.imageUrl,
        images: productsTable.images,
        sizes: productsTable.sizes,
        colors: productsTable.colors,
        inStock: productsTable.inStock,
        featured: productsTable.featured,
        tags: productsTable.tags,
        createdAt: productsTable.createdAt,
      },
    })
    .from(cartItemsTable)
    .leftJoin(productsTable, eq(cartItemsTable.productId, productsTable.id))
    .where(eq(cartItemsTable.cartId, cartId));

  const mappedItems = items.map((item) => ({
    ...item,
    price: parseFloat(item.price),
    product: item.product
      ? {
          ...item.product,
          price: parseFloat(item.product.price),
          originalPrice: item.product.originalPrice
            ? parseFloat(item.product.originalPrice)
            : null,
        }
      : null,
  }));

  const total = mappedItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const itemCount = mappedItems.reduce((sum, item) => sum + item.quantity, 0);

  return {
    id: cart.id,
    sessionId: cart.sessionId,
    items: mappedItems,
    total,
    itemCount,
  };
}

router.get("/cart", async (req, res): Promise<void> => {
  const parsed = GetCartQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let [cart] = await db
    .select()
    .from(cartsTable)
    .where(eq(cartsTable.sessionId, parsed.data.sessionId));

  if (!cart) {
    [cart] = await db
      .insert(cartsTable)
      .values({ sessionId: parsed.data.sessionId })
      .returning();
  }

  const cartWithItems = await getCartWithItems(cart.id);
  res.json(cartWithItems);
});

router.post("/cart/items", async (req, res): Promise<void> => {
  const parsed = AddToCartBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let [cart] = await db
    .select()
    .from(cartsTable)
    .where(eq(cartsTable.sessionId, parsed.data.sessionId));

  if (!cart) {
    [cart] = await db
      .insert(cartsTable)
      .values({ sessionId: parsed.data.sessionId })
      .returning();
  }

  const [existing] = await db
    .select()
    .from(cartItemsTable)
    .where(
      and(
        eq(cartItemsTable.cartId, cart.id),
        eq(cartItemsTable.productId, parsed.data.productId),
      ),
    );

  if (existing) {
    await db
      .update(cartItemsTable)
      .set({ quantity: existing.quantity + parsed.data.quantity })
      .where(eq(cartItemsTable.id, existing.id));
  } else {
    await db.insert(cartItemsTable).values({
      cartId: cart.id,
      productId: parsed.data.productId,
      quantity: parsed.data.quantity,
      size: parsed.data.size ?? null,
      color: parsed.data.color ?? null,
      price: String(parsed.data.price),
    });
  }

  const cartWithItems = await getCartWithItems(cart.id);
  res.status(201).json(cartWithItems);
});

router.patch("/cart/items/:itemId", async (req, res): Promise<void> => {
  const params = UpdateCartItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateCartItemBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [item] = await db
    .select()
    .from(cartItemsTable)
    .where(eq(cartItemsTable.id, params.data.itemId));

  if (!item) {
    res.status(404).json({ error: "Cart item not found" });
    return;
  }

  await db
    .update(cartItemsTable)
    .set({ quantity: body.data.quantity })
    .where(eq(cartItemsTable.id, params.data.itemId));

  const cartWithItems = await getCartWithItems(item.cartId);
  res.json(cartWithItems);
});

router.delete("/cart/items/:itemId", async (req, res): Promise<void> => {
  const params = RemoveCartItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [item] = await db
    .select()
    .from(cartItemsTable)
    .where(eq(cartItemsTable.id, params.data.itemId));

  if (!item) {
    res.status(404).json({ error: "Cart item not found" });
    return;
  }

  await db
    .delete(cartItemsTable)
    .where(eq(cartItemsTable.id, params.data.itemId));

  const cartWithItems = await getCartWithItems(item.cartId);
  res.json(cartWithItems);
});

export default router;
