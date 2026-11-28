"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "../auth";
import { updateUserName } from "../users-repo";

const MAX_NAME_LENGTH = 80;
const nameSchema = z.string().trim().min(1).max(MAX_NAME_LENGTH);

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
  revalidatePath("/[locale]/account", "page");
  return { status: "saved" };
}
