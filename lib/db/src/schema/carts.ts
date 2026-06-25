import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { z } from "zod";

export const cartsTable = pgTable("carts", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const cartItemsTable = pgTable("cart_items", {
  id: serial("id").primaryKey(),
  cartId: integer("cart_id").notNull().references(() => cartsTable.id, { onDelete: "cascade" }),
  productId: integer("product_id"),
  shopifyProductId: text("shopify_product_id"),
  shopifyVariantId: text("shopify_variant_id"),
  shopifyHandle: text("shopify_handle"),
  productName: text("product_name").notNull().default(""),
  productImage: text("product_image"),
  quantity: integer("quantity").notNull().default(1),
  size: text("size"),
  color: text("color"),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCartSchema = z.object({
  sessionId: z.string(),
});

export const insertCartItemSchema = z.object({
  cartId: z.number().int(),
  shopifyProductId: z.string().optional(),
  shopifyVariantId: z.string().optional(),
  shopifyHandle: z.string().optional(),
  productName: z.string().default(""),
  productImage: z.string().optional(),
  quantity: z.number().int().min(1).default(1),
  size: z.string().optional(),
  color: z.string().optional(),
  price: z.string(),
});

export type InsertCart = z.infer<typeof insertCartSchema>;
export type InsertCartItem = z.infer<typeof insertCartItemSchema>;
export type Cart = typeof cartsTable.$inferSelect;
export type CartItem = typeof cartItemsTable.$inferSelect;
