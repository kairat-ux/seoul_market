import { beforeEach, describe, expect, test } from "vitest";
import { resetDatabase } from "@/test/db";
import { DEFAULT_TARIFFS, getTariffs, saveTariffs } from "./settings-repo";
import { createUser, findOrCreateUserByPhone, findUserByPhone, getUserById, updateUserName } from "./users-repo";

describe("users repository", () => {
  beforeEach(resetDatabase);

  test("creates a customer and finds them by phone and id", async () => {
    const created = await createUser({ name: "Дана", phone: "+77010000001" });

    expect(created).toMatchObject({ name: "Дана", phone: "+77010000001", role: "customer" });
    expect((await findUserByPhone("+77010000001"))?.id).toBe(created?.id);
    expect((await getUserById(created!.id))?.name).toBe("Дана");
  });

  test("returns null for a duplicate phone instead of throwing", async () => {
    await createUser({ name: "A", phone: "+77010000001" });

    expect(await createUser({ name: "B", phone: "+77010000001" })).toBeNull();
  });

  test("findOrCreate creates once, fills a blank name and never overwrites a set one", async () => {
    const first = await findOrCreateUserByPhone("+77010000001");
    const named = await findOrCreateUserByPhone("+77010000001", "Айгуль");
    const again = await findOrCreateUserByPhone("+77010000001", "Другое имя");

    expect(named.id).toBe(first.id);
    expect(named.name).toBe("Айгуль");
    expect(again.name).toBe("Айгуль");
  });

  test("renames a user and reports a missing one", async () => {
    const user = await createUser({ name: "Old", phone: "+77010000001" });

    expect(await updateUserName(user!.id, "Новое имя")).toBe(true);
    expect((await getUserById(user!.id))?.name).toBe("Новое имя");
    expect(await updateUserName("00000000-0000-0000-0000-000000000000", "x")).toBe(false);
  });

  test("returns null for unknown users", async () => {
    expect(await findUserByPhone("+77019999999")).toBeNull();
    expect(await getUserById("00000000-0000-0000-0000-000000000000")).toBeNull();
  });
});

describe("settings repository", () => {
  beforeEach(resetDatabase);

  test("falls back to default tariffs when nothing is saved", async () => {
    expect(await getTariffs()).toEqual(DEFAULT_TARIFFS);
  });

  test("saves and overwrites tariffs", async () => {
    await saveTariffs(DEFAULT_TARIFFS);
    await saveTariffs({ ...DEFAULT_TARIFFS, krwToKzt: 0.355, shippingUsdPerKg: 12 });

    expect(await getTariffs()).toEqual({ ...DEFAULT_TARIFFS, krwToKzt: 0.355, shippingUsdPerKg: 12 });
  });
});
