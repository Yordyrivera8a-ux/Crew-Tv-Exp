import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";

export const productEventsTable = pgTable("product_events", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  eventType: text("event_type").notNull(),
  sessionId: text("session_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
