import { beforeEach, describe, expect, test } from "vitest";
import { resetDatabase } from "@/test/db";
import {
  addAddress,
  getDefaultAddress,
  listAddresses,
  MAX_ADDRESSES,
  removeAddress,
  setDefaultAddress,
} from "./addresses-repo";
import { createUser } from "./users-repo";

async function newUser(phone = "+77010000001") {
  const user = await createUser({ phone });
  if (!user) throw new Error("user not created");
  return user;
}

describe("addresses repository", () => {
  beforeEach(resetDatabase);

  test("the first saved address becomes the default", async () => {
    const user = await newUser();

    const result = await addAddress(user.id, { city: "Астана", address: "ул. Абая 1, кв. 5" });

    expect(result).toBe("added");
    expect(await getDefaultAddress(user.id)).toMatchObject({ city: "Астана", address: "ул. Абая 1, кв. 5", isDefault: true });
  });

  test("lists the default first and keeps later addresses non-default", async () => {
    const user = await newUser();
    await addAddress(user.id, { city: "Астана", address: "A" });
    await addAddress(user.id, { city: "Шымкент", address: "B" });

    const list = await listAddresses(user.id);

    expect(list.map((item) => [item.address, item.isDefault])).toEqual([["A", true], ["B", false]]);
  });

  test("switches the default to another address of the same user", async () => {
    const user = await newUser();
    await addAddress(user.id, { city: "Астана", address: "A" });
    await addAddress(user.id, { city: "Шымкент", address: "B" });
    const second = (await listAddresses(user.id))[1];

    expect(await setDefaultAddress(user.id, second.id)).toBe(true);

    expect((await getDefaultAddress(user.id))?.address).toBe("B");
    expect((await listAddresses(user.id)).filter((item) => item.isDefault)).toHaveLength(1);
  });

  test("removing the default promotes the remaining address", async () => {
    const user = await newUser();
    await addAddress(user.id, { city: "Астана", address: "A" });
    await addAddress(user.id, { city: "Шымкент", address: "B" });
    const first = (await listAddresses(user.id))[0];

    expect(await removeAddress(user.id, first.id)).toBe(true);

    expect(await listAddresses(user.id)).toEqual([expect.objectContaining({ address: "B", isDefault: true })]);
  });

  test("refuses to touch another user's address", async () => {
    const owner = await newUser("+77010000001");
    const stranger = await newUser("+77010000002");
    await addAddress(owner.id, { city: "Астана", address: "A" });
    const address = (await listAddresses(owner.id))[0];

    expect(await removeAddress(stranger.id, address.id)).toBe(false);
    expect(await setDefaultAddress(stranger.id, address.id)).toBe(false);
    expect(await listAddresses(owner.id)).toHaveLength(1);
  });

  test("stops at the address limit", async () => {
    const user = await newUser();
    for (let index = 0; index < MAX_ADDRESSES; index += 1) {
      await addAddress(user.id, { city: "Астана", address: `A${index}` });
    }

    expect(await addAddress(user.id, { city: "Астана", address: "one more" })).toBe("limit");
    expect(await listAddresses(user.id)).toHaveLength(MAX_ADDRESSES);
  });

  test("a user with no addresses has no default", async () => {
    const user = await newUser();

    expect(await getDefaultAddress(user.id)).toBeNull();
  });
});
