import { beforeEach, describe, expect, test } from "vitest";
import { resetDatabase } from "@/test/db";
import {
  bulkUpdateStatus,
  countOrdersByStatus,
  createOrder,
  getOrderById,
  getOrderForUser,
  listOrdersForAdmin,
  listOrdersForUser,
  updateOrderByAdmin,
} from "./orders-repo";
import { DEFAULT_TARIFFS } from "./settings-repo";
import { createUser } from "./users-repo";
import type { OrderInput } from "./validation";

const orderInput: OrderInput = {
  contactName: "Айгерим",
  contactPhone: "+77011234567",
  city: "Алматы",
  address: null,
  comment: null,
  items: [
    { url: "https://shop.kr/a", title: "Serum", imageUrl: null, options: "50ml", quantity: 2, priceKrw: 20_000 },
    { url: "https://shop.kr/b", title: "Cream", imageUrl: null, options: null, quantity: 1, priceKrw: 15_000 },
  ],
};

async function makeUser(phone: string) {
  const user = await createUser({ name: "Test", phone });
  if (!user) throw new Error("user not created");
  return user;
}

describe("orders repository", () => {
  beforeEach(resetDatabase);

  test("creates an order with server-side prices, items and a first timeline event", async () => {
    // Arrange
    const user = await makeUser("+77010000001");

    // Act
    const orderId = await createOrder(user.id, orderInput, DEFAULT_TARIFFS);
    const order = await getOrderById(orderId);

    // Assert: (40 000 + 15 000 + 3 000) ₩ × 0.37 = 21 460 ₸, fee max(2 146, 5 000)
    expect(order).toMatchObject({
      status: "new",
      itemsTotalKrw: 55_000,
      goodsKzt: 21_460,
      serviceFeeKzt: 5_000,
      payNowKzt: 26_460,
      shippingKzt: null,
    });
    expect(order?.items).toHaveLength(2);
    expect(order?.events.map((event) => event.status)).toEqual(["new"]);
  });

  test("never returns another customer's order", async () => {
    const owner = await makeUser("+77010000001");
    const stranger = await makeUser("+77010000002");
    const orderId = await createOrder(owner.id, orderInput, DEFAULT_TARIFFS);

    expect(await getOrderForUser(orderId, stranger.id)).toBeNull();
    expect(await getOrderForUser(orderId, owner.id)).not.toBeNull();
    expect(await listOrdersForUser(stranger.id)).toEqual([]);
  });

  test("admin update records a timeline event only when the status changes or a note is added", async () => {
    const user = await makeUser("+77010000001");
    const orderId = await createOrder(user.id, orderInput, DEFAULT_TARIFFS);
    const base = { weightKg: 1.2, shippingKzt: 6_240, adminNote: "fragile", eventNote: null };

    const changed = await updateOrderByAdmin(orderId, { ...base, status: "at_warehouse" });
    const unchanged = await updateOrderByAdmin(orderId, { ...base, status: "at_warehouse" });
    await updateOrderByAdmin(orderId, { ...base, status: "at_warehouse", eventNote: "Взвесили" });

    expect(changed).toMatchObject({ found: true, statusChanged: true, eventId: expect.any(Number) });
    expect(unchanged).toMatchObject({ found: true, statusChanged: false, eventId: null });
    const order = await getOrderById(orderId);

    expect(order).toMatchObject({ status: "at_warehouse", weightKg: "1.20", shippingKzt: 6_240, adminNote: "fragile" });
    expect(order?.events.map((event) => [event.status, event.note])).toEqual([
      ["new", null],
      ["at_warehouse", null],
      ["at_warehouse", "Взвесили"],
    ]);
  });

  test("admin update reports a missing order", async () => {
    const result = await updateOrderByAdmin(999, {
      status: "paid",
      weightKg: null,
      shippingKzt: null,
      adminNote: null,
      eventNote: null,
    });

    expect(result).toEqual({ found: false });
  });

  test("admin list filters by status", async () => {
    const user = await makeUser("+77010000001");
    const first = await createOrder(user.id, orderInput, DEFAULT_TARIFFS);
    await createOrder(user.id, orderInput, DEFAULT_TARIFFS);
    await updateOrderByAdmin(first, { status: "paid", weightKg: null, shippingKzt: null, adminNote: null, eventNote: null });

    expect(await listOrdersForAdmin()).toHaveLength(2);
    expect((await listOrdersForAdmin({ status: "paid" })).map((order) => order.id)).toEqual([first]);
  });

  test("admin search finds orders by number, phone digits and name", async () => {
    const user = await makeUser("+77010000001");
    const first = await createOrder(user.id, orderInput, DEFAULT_TARIFFS);
    await createOrder(user.id, { ...orderInput, contactName: "Дана", contactPhone: "+77779998877" }, DEFAULT_TARIFFS);

    expect((await listOrdersForAdmin({ query: `#${first}` })).map((order) => order.id)).toEqual([first]);
    expect((await listOrdersForAdmin({ query: "999 88" })).map((order) => order.contactName)).toEqual(["Дана"]);
    expect((await listOrdersForAdmin({ query: "айгер" })).map((order) => order.id)).toEqual([first]);
    expect(await listOrdersForAdmin({ query: "100%" })).toEqual([]);
  });

  test("counts orders per status and bulk-moves only those not already there", async () => {
    const user = await makeUser("+77010000001");
    const a = await createOrder(user.id, orderInput, DEFAULT_TARIFFS);
    const b = await createOrder(user.id, orderInput, DEFAULT_TARIFFS);
    const c = await createOrder(user.id, orderInput, DEFAULT_TARIFFS);
    await updateOrderByAdmin(c, { status: "shipped", weightKg: null, shippingKzt: null, adminNote: null, eventNote: null });

    const moved = await bulkUpdateStatus([a, b, c], "shipped");

    expect(moved.map((entry) => entry.order.id).sort()).toEqual([a, b].sort());
    expect(await countOrdersByStatus()).toEqual({ shipped: 3 });
    expect((await getOrderById(a))?.events.map((event) => event.status)).toEqual(["new", "shipped"]);
    expect(await bulkUpdateStatus([], "paid")).toEqual([]);
  });
});
