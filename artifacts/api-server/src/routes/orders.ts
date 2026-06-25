import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, ordersTable, orderItemsTable, productsTable } from "@workspace/db";
import {
  GetOrderParams,
  CreateOrderBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getOrderWithItems(orderId: number) {
  const [order] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.id, orderId));

  if (!order) return null;

  const items = await db
    .select({
      id: orderItemsTable.id,
      productId: orderItemsTable.productId,
      quantity: orderItemsTable.quantity,
      size: orderItemsTable.size,
      color: orderItemsTable.color,
      price: orderItemsTable.price,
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
    .from(orderItemsTable)
    .leftJoin(productsTable, eq(orderItemsTable.productId, productsTable.id))
    .where(eq(orderItemsTable.orderId, orderId));

  return {
    ...order,
    total: parseFloat(order.total),
    items: items.map((item) => ({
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
    })),
    createdAt: order.createdAt.toISOString(),
  };
}

router.get("/orders", async (_req, res): Promise<void> => {
  const orders = await db
    .select()
    .from(ordersTable)
    .orderBy(ordersTable.createdAt);

  const withItems = await Promise.all(
    orders.map((o) => getOrderWithItems(o.id)),
  );

  res.json(withItems.filter(Boolean));
});

router.get("/orders/:id", async (req, res): Promise<void> => {
  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const order = await getOrderWithItems(params.data.id);
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json(order);
});

router.post("/orders", async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [order] = await db
    .insert(ordersTable)
    .values({
      sessionId: parsed.data.sessionId,
      customerEmail: parsed.data.customerEmail,
      customerName: parsed.data.customerName,
      total: String(parsed.data.total),
      status: "pending",
    })
    .returning();

  await db.insert(orderItemsTable).values(
    parsed.data.items.map((item) => ({
      orderId: order.id,
      productId: item.productId ?? 0,
      quantity: item.quantity,
      size: item.size ?? null,
      color: item.color ?? null,
      price: String(item.price),
    })),
  );

  const orderWithItems = await getOrderWithItems(order.id);
  res.status(201).json(orderWithItems);
});

export default router;
