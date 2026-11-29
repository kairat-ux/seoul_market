"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isLocale, type Locale } from "@/i18n/config";
import { deleteAccount } from "../account-deletion";
import { addAddress, removeAddress, setDefaultAddress } from "../addresses-repo";
import { getCurrentUser } from "../auth";
import { deleteSession } from "../session";
import { updateUserName } from "../users-repo";
import { addressInputSchema } from "../validation";

const MAX_NAME_LENGTH = 80;
const nameSchema = z.string().trim().min(1).max(MAX_NAME_LENGTH);
const addressIdSchema = z.number().int().positive();

function revalidateAccount(): void {
  revalidatePath("/[locale]/account", "page");
  revalidatePath("/[locale]/account/profile", "page");
}

export interface ProfileState {
  status: "idle" | "saved" | "error";
}

export async function updateProfileAction(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };
  const parsed = nameSchema.safeParse(formData.get("name"));
  if (!parsed.success) return { status: "error" };

  try {
    const isUpdated = await updateUserName(user.id, parsed.data);
    if (!isUpdated) return { status: "error" };
  } catch (error: unknown) {
    console.error("updateUserName failed", { userId: user.id, error });
    return { status: "error" };
  }
  revalidateAccount();
  return { status: "saved" };
}

export interface AddressFormState {
  status: "idle" | "saved" | "invalid" | "limit" | "error";
}

export async function addAddressAction(_prev: AddressFormState, formData: FormData): Promise<AddressFormState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };
  const parsed = addressInputSchema.safeParse({ city: formData.get("city"), address: formData.get("address") });
  if (!parsed.success) return { status: "invalid" };

  try {
    const result = await addAddress(user.id, parsed.data);
    if (result === "limit") return { status: "limit" };
  } catch (error: unknown) {
    console.error("addAddress failed", { userId: user.id, error });
    return { status: "error" };
  }
  revalidateAccount();
  return { status: "saved" };
}

/** Bound to one address in the list; a foreign or unknown id is ignored. */
export async function setDefaultAddressAction(addressId: number): Promise<void> {
  const user = await getCurrentUser();
  if (!user || !addressIdSchema.safeParse(addressId).success) return;
  await setDefaultAddress(user.id, addressId);
  revalidateAccount();
}

/** Bound to one address in the list; a foreign or unknown id is ignored. */
export async function removeAddressAction(addressId: number): Promise<void> {
  const user = await getCurrentUser();
  if (!user || !addressIdSchema.safeParse(addressId).success) return;
  await removeAddress(user.id, addressId);
  revalidateAccount();
}

export interface DeleteAccountState {
  status: "idle" | "confirm_required" | "active_orders" | "error";
}

export async function deleteAccountAction(
  locale: Locale,
  _prev: DeleteAccountState,
  formData: FormData,
): Promise<DeleteAccountState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };
  if (formData.get("confirm") !== "on") return { status: "confirm_required" };

  let result;
  try {
    result = await deleteAccount(user.id);
  } catch (error: unknown) {
    console.error("deleteAccount failed", { userId: user.id, error });
    return { status: "error" };
  }
  if (result === "active_orders") return { status: "active_orders" };
  if (result !== "deleted") return { status: "error" };

  await deleteSession();
  redirect(`/${isLocale(locale) ? locale : "ru"}?deleted=1`);
}
