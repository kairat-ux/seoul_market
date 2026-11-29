import {
  boolean,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { ORDER_STATUSES } from "../order-status";

export const userRole = pgEnum("user_role", ["customer", "admin"]);
export const orderStatus = pgEnum("order_status", ORDER_STATUSES);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  phone: text("phone").notNull().unique(),
  name: text("name").notNull().default(""),
  role: userRole("role").notNull().default("customer"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  /** Set when the customer deletes their account; the phone is then replaced so it can sign up again. */
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

/** Delivery addresses a customer saved in their profile. The default one fills in checkout. */
export const addresses = pgTable("addresses", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  city: text("city").notNull(),
  address: text("address").notNull(),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("addresses_user_id_idx").on(table.userId)]);

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  status: orderStatus("status").notNull().default("new"),
  contactName: text("contact_name").notNull(),
  contactPhone: text("contact_phone").notNull(),
  city: text("city").notNull(),
  /** Street, house, flat for courier delivery outside the pickup city. */
  address: text("address"),
  comment: text("comment"),
  itemsTotalKrw: integer("items_total_krw").notNull(),
  krwToKzt: numeric("krw_to_kzt", { precision: 10, scale: 4 }).notNull(),
  goodsKzt: integer("goods_kzt").notNull(),
  serviceFeeKzt: integer("service_fee_kzt").notNull(),
  payNowKzt: integer("pay_now_kzt").notNull(),
  weightKg: numeric("weight_kg", { precision: 8, scale: 2 }),
  shippingKzt: integer("shipping_kzt"),
  adminNote: text("admin_note"),
  /** Kaspi payment link the manager pastes when issuing the invoice. */
  paymentUrl: text("payment_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("orders_user_id_idx").on(table.userId),
  index("orders_status_idx").on(table.status),
]);

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  title: text("title").notNull(),
  imageUrl: text("image_url"),
  options: text("options"),
  quantity: integer("quantity").notNull(),
  priceKrw: integer("price_krw").notNull(),
}, (table) => [index("order_items_order_id_idx").on(table.orderId)]);

export const orderEvents = pgTable("order_events", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  status: orderStatus("status").notNull(),
  note: text("note"),
  /** Outcome of the SMS sent to the customer for this event; null when none was due. */
  smsStatus: text("sms_status", { enum: ["sent", "failed", "skipped"] }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("order_events_order_id_idx").on(table.orderId)]);

/** One-time login codes. Only an HMAC of the code is stored. */
export const loginCodes = pgTable("login_codes", {
  id: serial("id").primaryKey(),
  phone: text("phone").notNull(),
  codeHash: text("code_hash").notNull(),
  attempts: integer("attempts").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  consumedAt: timestamp("consumed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("login_codes_phone_created_idx").on(table.phone, table.createdAt)]);

/** Single-row table (id = 1) holding exchange rates and tariffs editable from the admin panel. */
export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  krwToKzt: numeric("krw_to_kzt", { precision: 10, scale: 4 }).notNull(),
  usdToKzt: numeric("usd_to_kzt", { precision: 10, scale: 2 }).notNull(),
  serviceFeePercent: numeric("service_fee_percent", { precision: 5, scale: 2 }).notNull(),
  minServiceFeeKzt: integer("min_service_fee_kzt").notNull(),
  koreaShippingKrw: integer("korea_shipping_krw").notNull(),
  shippingUsdPerKg: numeric("shipping_usd_per_kg", { precision: 8, scale: 2 }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type Address = typeof addresses.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type OrderEvent = typeof orderEvents.$inferSelect;
export type LoginCode = typeof loginCodes.$inferSelect;
export type SettingsRow = typeof settings.$inferSelect;
