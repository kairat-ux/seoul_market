import { beforeEach, describe, expect, test, vi } from "vitest";
import { resetDatabase } from "@/test/db";

// --- Next.js request-context mocks -------------------------------------------------------
const cookieJar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name) } : undefined),
    set: (name: string, value: string) => cookieJar.set(name, value),
    delete: (name: string) => cookieJar.delete(name),
  }),
  headers: async () => new Headers({ "x-forwarded-for": `10.0.${Math.floor(Math.random() * 250)}.1` }),
}));
vi.mock("next/server", () => ({ connection: async () => undefined }));
vi.mock("next/cache", () => ({ updateTag: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new RedirectSignal(url);
  },
}));
vi.spyOn(console, "info").mockImplementation(() => undefined); // dev SMS sender logs codes

class RedirectSignal extends Error {
  constructor(public readonly url: string) {
    super(`redirect:${url}`);
  }
}

const { logoutAction, requestLoginCodeAction, switchAccountAction, verifyLoginCodeAction } = await import("./auth-actions");
const { submitOrderAction } = await import("./order-actions");
const { bulkStatusAction, saveTariffsAction, updateOrderAction } = await import("./admin-actions");
const { addAddressAction, deleteAccountAction, removeAddressAction, setDefaultAddressAction } = await import("./profile-actions");
const { listAddresses, MAX_ADDRESSES } = await import("../addresses-repo");
const { getOrderById, listOrdersForAdmin } = await import("../orders-repo");
const { getTariffs } = await import("../settings-repo");
const { findUserByPhone } = await import("../users-repo");
const { getDb, schema } = await import("../db");

const IDLE = { status: "idle" as const, message: null };

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.append(key, value));
  return data;
}

async function expectRedirect(promise: Promise<unknown>): Promise<string> {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(RedirectSignal);
  return (error as RedirectSignal).url;
}

async function requestCode(phone: string): Promise<string> {
  const result = await requestLoginCodeAction(phone);
  if (!result.ok || !result.devCode) throw new Error(`no code: ${JSON.stringify(result)}`);
  return result.devCode;
}

async function signIn(phone = "87011112233"): Promise<void> {
  const code = await requestCode(phone);
  await expectRedirect(verifyLoginCodeAction({ phone, code, locale: "ru" }));
}

const orderPayload = {
  contactName: "Клиент",
  contactPhone: "+77011112233",
  city: "Алматы",
  comment: "",
  items: [{ url: "https://shop.kr/x", title: "Toner", imageUrl: "", options: "", quantity: 1, priceKrw: 30_000 }],
};

beforeEach(async () => {
  cookieJar.clear();
  await resetDatabase();
});

describe("phone-code login", () => {
  test("first login creates the account and lands on the account page", async () => {
    const code = await requestCode("8 701 111 22 33");

    const url = await expectRedirect(verifyLoginCodeAction({ phone: "87011112233", code, locale: "kz" }));

    expect(url).toBe("/kz/account");
    expect(cookieJar.has("sm_session")).toBe(true);
    expect(await findUserByPhone("+77011112233")).not.toBeNull();
  });

  test("rejects an invalid phone, a wrong code and a reused code", async () => {
    expect(await requestLoginCodeAction("123")).toEqual({ ok: false, error: "invalid_phone" });

    const code = await requestCode("87011112233");
    const wrong = code === "000000" ? "111111" : "000000";
    expect(await verifyLoginCodeAction({ phone: "87011112233", code: wrong, locale: "ru" })).toEqual({
      ok: false,
      error: "invalid_code",
    });

    await expectRedirect(verifyLoginCodeAction({ phone: "87011112233", code, locale: "ru" }));
    expect(await verifyLoginCodeAction({ phone: "87011112233", code, locale: "ru" })).toEqual({
      ok: false,
      error: "expired_code",
    });
  });

  test("enforces the resend cooldown per phone", async () => {
    await requestCode("87011112233");

    expect(await requestLoginCodeAction("87011112233")).toMatchObject({ ok: false, error: "cooldown" });
  });

  test("honours a safe next path only", async () => {
    let code = await requestCode("87011112233");
    const unsafe = verifyLoginCodeAction({ phone: "87011112233", code, locale: "ru", next: "//evil.com" });
    expect(await expectRedirect(unsafe)).toBe("/ru/account");

    await getDb().delete(schema.loginCodes); // skip the resend cooldown
    code = await requestCode("87011112233");
    const safe = verifyLoginCodeAction({ phone: "87011112233", code, locale: "ru", next: "/ru/order" });
    expect(await expectRedirect(safe)).toBe("/ru/order");
  });

  test("logout clears the session", async () => {
    await signIn();

    expect(await expectRedirect(logoutAction("ru"))).toBe("/ru");
    expect(cookieJar.has("sm_session")).toBe(false);
  });

  test("switching account signs out and returns to the login form", async () => {
    await signIn();

    expect(await expectRedirect(switchAccountAction("kz"))).toBe("/kz/login");
    expect(cookieJar.has("sm_session")).toBe(false);
  });
});

describe("order action", () => {
  test("validates consent and items before anything else", async () => {
    const submit = (order: unknown, hasConsent: boolean) => submitOrderAction({ locale: "ru", order, hasConsent });

    expect(await submit(orderPayload, false)).toEqual({ status: "error", error: "consent" });
    expect(await submit({ ...orderPayload, items: [] }, true)).toEqual({ status: "error", error: "no_items" });
    expect(await submit({ ...orderPayload, city: "" }, true)).toEqual({ status: "error", error: "invalid" });
  });

  test("a guest confirms the phone by code, which creates the account and the order", async () => {
    // Step 1: no session → a code is sent to the contact phone
    const first = await submitOrderAction({ locale: "ru", order: orderPayload, hasConsent: true });
    expect(first).toMatchObject({ status: "code_sent", phone: "+77011112233" });
    const code = first.status === "code_sent" ? first.devCode! : "";

    // Step 2: wrong code is rejected, right code places the order
    const wrong = code === "000000" ? "111111" : "000000";
    expect(await submitOrderAction({ locale: "ru", order: orderPayload, hasConsent: true, code: wrong })).toEqual({
      status: "error",
      error: "invalid_code",
    });
    const url = await expectRedirect(submitOrderAction({ locale: "ru", order: orderPayload, hasConsent: true, code }));

    const [order] = await listOrdersForAdmin();
    expect(url).toBe(`/ru/account/orders/${order.id}?created=1`);
    expect(order.payNowKzt).toBe(17_210); // (30 000 + 3 000) × 0.37 = 12 210 + min fee 5 000
    expect((await findUserByPhone("+77011112233"))?.name).toBe("Клиент");
    expect(cookieJar.has("sm_session")).toBe(true);
  });

  test("a signed-in customer orders without a code", async () => {
    await signIn();

    const url = await expectRedirect(submitOrderAction({ locale: "kz", order: orderPayload, hasConsent: true }));

    expect(url).toMatch(/^\/kz\/account\/orders\/\d+\?created=1$/);
  });
});

describe("profile actions", () => {
  const ADDRESS_IDLE = { status: "idle" as const };
  const DELETE_IDLE = { status: "idle" as const };

  async function currentUserId(): Promise<string> {
    const user = await findUserByPhone("+77011112233");
    if (!user) throw new Error("not signed in");
    return user.id;
  }

  test("a guest cannot save an address", async () => {
    expect(await addAddressAction(ADDRESS_IDLE, form({ city: "Астана", address: "ул. Абая 1" }))).toEqual({ status: "error" });
  });

  test("saves a valid address and rejects a blank one", async () => {
    await signIn();

    expect(await addAddressAction(ADDRESS_IDLE, form({ city: "Астана", address: "  " }))).toEqual({ status: "invalid" });
    expect(await addAddressAction(ADDRESS_IDLE, form({ city: "Астана", address: "ул. Абая 1, кв. 5" }))).toEqual({ status: "saved" });

    expect(await listAddresses(await currentUserId())).toEqual([
      expect.objectContaining({ city: "Астана", address: "ул. Абая 1, кв. 5", isDefault: true }),
    ]);
  });

  test("reports the address limit", async () => {
    await signIn();
    for (let index = 0; index < MAX_ADDRESSES; index += 1) {
      await addAddressAction(ADDRESS_IDLE, form({ city: "Астана", address: `A${index}` }));
    }

    expect(await addAddressAction(ADDRESS_IDLE, form({ city: "Астана", address: "extra" }))).toEqual({ status: "limit" });
  });

  test("makes another address the default and removes one", async () => {
    await signIn();
    await addAddressAction(ADDRESS_IDLE, form({ city: "Астана", address: "A" }));
    await addAddressAction(ADDRESS_IDLE, form({ city: "Шымкент", address: "B" }));
    const userId = await currentUserId();
    const [first, second] = await listAddresses(userId);

    await setDefaultAddressAction(second.id);
    await removeAddressAction(first.id);

    expect(await listAddresses(userId)).toEqual([expect.objectContaining({ address: "B", isDefault: true })]);
  });

  test("account deletion needs the confirmation box ticked", async () => {
    await signIn();

    expect(await deleteAccountAction("ru", DELETE_IDLE, form({}))).toEqual({ status: "confirm_required" });
    expect(await findUserByPhone("+77011112233")).not.toBeNull();
  });

  test("account deletion is refused while an order is in progress", async () => {
    await signIn();
    await expectRedirect(submitOrderAction({ locale: "ru", order: orderPayload, hasConsent: true }));

    expect(await deleteAccountAction("ru", DELETE_IDLE, form({ confirm: "on" }))).toEqual({ status: "active_orders" });
  });

  test("deleting the account signs out and goes to the home page", async () => {
    await signIn();

    expect(await expectRedirect(deleteAccountAction("kz", DELETE_IDLE, form({ confirm: "on" })))).toBe("/kz?deleted=1");
    expect(cookieJar.has("sm_session")).toBe(false);
    expect(await findUserByPhone("+77011112233")).toBeNull();
  });
});

describe("admin actions", () => {
  async function signInAsAdmin(): Promise<void> {
    await signIn("87019990000");
    await getDb().update(schema.users).set({ role: "admin" });
  }

  test("customers are redirected away", async () => {
    await signIn();

    expect(await expectRedirect(saveTariffsAction(IDLE, form({})))).toBe("/ru");
  });

  test("admin updates an order and validates input", async () => {
    await signInAsAdmin();
    await expectRedirect(submitOrderAction({ locale: "ru", order: orderPayload, hasConsent: true }));
    const [{ id }] = await listOrdersForAdmin();

    const bad = await updateOrderAction(id, IDLE, form({ status: "paid", weightKg: "-1" }));
    expect(bad.status).toBe("error");

    const saved = await updateOrderAction(id, IDLE, form({ status: "shipped", weightKg: "1,5", shippingKzt: "7800" }));
    expect(saved.status).toBe("saved");
    expect(await getOrderById(id)).toMatchObject({ status: "shipped", shippingKzt: 7_800, weightKg: "1.50" });

    const missing = await updateOrderAction(9999, IDLE, form({ status: "paid" }));
    expect(missing.status).toBe("error");
  });

  test("texts the customer when the order needs payment and records the outcome", async () => {
    await signInAsAdmin();
    await expectRedirect(submitOrderAction({ locale: "ru", order: orderPayload, hasConsent: true }));
    const [{ id }] = await listOrdersForAdmin();

    const saved = await updateOrderAction(id, IDLE, form({ status: "awaiting_payment", paymentUrl: "https://pay.kaspi.kz/pay/x" }));
    const order = await getOrderById(id);

    expect(saved.message).toContain("SMS");
    expect(order?.paymentUrl).toBe("https://pay.kaspi.kz/pay/x");
    expect(order?.events.at(-1)).toMatchObject({ status: "awaiting_payment", smsStatus: "sent" });
  });

  test("sends no SMS for an order whose customer deleted the account", async () => {
    await signIn();
    await expectRedirect(submitOrderAction({ locale: "ru", order: orderPayload, hasConsent: true }));
    const [{ id }] = await listOrdersForAdmin();
    await getDb().update(schema.orders).set({ status: "cancelled" });
    await expectRedirect(deleteAccountAction("ru", { status: "idle" }, form({ confirm: "on" })));
    await signInAsAdmin();

    const saved = await updateOrderAction(id, IDLE, form({ status: "awaiting_payment" }));

    expect(saved.message).not.toContain("SMS");
    expect((await getOrderById(id))?.events.at(-1)).toMatchObject({ status: "awaiting_payment", smsStatus: null });
  });

  test("bulk status change updates the selected orders and texts each customer", async () => {
    await signInAsAdmin();
    await expectRedirect(submitOrderAction({ locale: "ru", order: orderPayload, hasConsent: true }));
    await expectRedirect(submitOrderAction({ locale: "ru", order: orderPayload, hasConsent: true }));
    const ids = (await listOrdersForAdmin()).map((order) => String(order.id));
    const data = form({ status: "arrived" });
    ids.forEach((id) => data.append("orderId", id));

    const result = await bulkStatusAction(IDLE, data);

    expect(result).toEqual({ status: "saved", message: "Обновлено заказов: 2. SMS: отправлено 2" });
    expect((await listOrdersForAdmin({ status: "arrived" })).length).toBe(2);
    expect((await bulkStatusAction(IDLE, form({ status: "arrived" }))).status).toBe("error");
  });

  test("admin saves tariffs", async () => {
    await signInAsAdmin();
    const values = {
      krwToKzt: "0,36",
      usdToKzt: "510",
      serviceFeePercent: "12",
      minServiceFeeKzt: "4000",
      koreaShippingKrw: "2500",
      shippingUsdPerKg: "11",
    };

    expect((await saveTariffsAction(IDLE, form(values))).status).toBe("saved");
    expect((await getTariffs()).krwToKzt).toBe(0.36);
    expect((await saveTariffsAction(IDLE, form({ ...values, krwToKzt: "0" }))).status).toBe("error");
  });
});
