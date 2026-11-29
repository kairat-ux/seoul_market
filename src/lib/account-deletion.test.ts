import { beforeEach, describe, expect, test } from "vitest";
import { resetDatabase } from "@/test/db";
import { deleteAccount } from "./account-deletion";
import { addAddress, listAddresses } from "./addresses-repo";
import { bulkUpdateStatus, createOrder, getOrderById } from "./orders-repo";
import { DEFAULT_TARIFFS } from "./settings-repo";
import { createUser, findOrCreateUserByPhone, findUserByPhone, getProfile, getUserById } from "./users-repo";
import type { OrderInput } from "./validation";

const PHONE = "+77010000001";

const orderInput: OrderInput = {
  contactName: "Айгерим",
  contactPhone: PHONE,
  city: "Астана",
  address: "ул. Абая 1",
  comment: "позвонить заранее",
  items: [{ url: "https://shop.kr/a", title: "Serum", imageUrl: null, options: null, quantity: 1, priceKrw: 20_000 }],
};

async function makeUser(role: "customer" | "admin" = "customer") {
  const user = await createUser({ name: "Айгерим", phone: PHONE, role });
  if (!user) throw new Error("user not created");
  return user;
}

describe("deleteAccount", () => {
  beforeEach(resetDatabase);

  test("removes the profile and addresses, so the session stops working and the phone can sign up anew", async () => {
    const user = await makeUser();
    await addAddress(user.id, { city: "Астана", address: "ул. Абая 1" });

    expect(await deleteAccount(user.id)).toBe("deleted");

    expect(await getUserById(user.id)).toBeNull();
    expect(await getProfile(user.id)).toBeNull();
    expect(await findUserByPhone(PHONE)).toBeNull();
    expect(await listAddresses(user.id)).toEqual([]);
    const fresh = await findOrCreateUserByPhone(PHONE);
    expect(fresh.id).not.toBe(user.id);
  });

  test("keeps finished orders for accounting but strips the personal data from them", async () => {
    const user = await makeUser();
    const orderId = await createOrder(user.id, orderInput, DEFAULT_TARIFFS);
    await bulkUpdateStatus([orderId], "delivered");

    expect(await deleteAccount(user.id)).toBe("deleted");

    const order = await getOrderById(orderId);
    expect(order).toMatchObject({ contactName: "", contactPhone: "", address: null, comment: null, city: "Астана" });
    expect(order?.items).toHaveLength(1);
  });

  test("refuses while an order is still in progress", async () => {
    const user = await makeUser();
    await createOrder(user.id, orderInput, DEFAULT_TARIFFS);

    expect(await deleteAccount(user.id)).toBe("active_orders");

    expect((await getUserById(user.id))?.phone).toBe(PHONE);
  });

  test("refuses for an admin, whose access comes from ADMIN_PHONE", async () => {
    const admin = await makeUser("admin");

    expect(await deleteAccount(admin.id)).toBe("admin");

    expect(await getUserById(admin.id)).not.toBeNull();
  });

  test("reports an unknown or already deleted user", async () => {
    const user = await makeUser();
    await deleteAccount(user.id);

    expect(await deleteAccount(user.id)).toBe("not_found");
    expect(await deleteAccount("00000000-0000-0000-0000-000000000000")).toBe("not_found");
  });
});

describe("getProfile", () => {
  beforeEach(resetDatabase);

  test("returns the name, phone and sign-up date", async () => {
    const user = await makeUser();

    const profile = await getProfile(user.id);

    expect(profile).toMatchObject({ name: "Айгерим", phone: PHONE, role: "customer" });
    expect(profile?.createdAt).toBeInstanceOf(Date);
  });
});
