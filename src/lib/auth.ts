import "server-only";
import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { getSession } from "./session";
import { getUserById, type PublicUser } from "./users-repo";

/** The logged-in user, or null. Reads the cookie, so call it only inside a Suspense boundary. */
export async function getCurrentUser(): Promise<PublicUser | null> {
  const session = await getSession();
  if (!session) return null;
  return getUserById(session.userId);
}

export async function requireUser(locale: Locale, nextPath: string): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

/** Role comes from the database, not the cookie, so a demoted admin loses access immediately. */
export async function requireAdmin(): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/ru/login?next=${encodeURIComponent("/admin")}`);
  if (user.role !== "admin") redirect("/ru");
  return user;
}
