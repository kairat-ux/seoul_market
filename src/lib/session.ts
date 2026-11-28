import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getServerEnv } from "./env";

export const SESSION_COOKIE = "sm_session";
const SESSION_DAYS = 30;
const SECONDS_PER_DAY = 86_400;
const SESSION_MAX_AGE = SESSION_DAYS * SECONDS_PER_DAY;

export interface SessionPayload {
  userId: string;
  role: "customer" | "admin";
}

function secretKey(): Uint8Array {
  return new TextEncoder().encode(getServerEnv().SESSION_SECRET);
}

export async function encodeSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());
}

export async function decodeSession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    const role = payload.role === "admin" ? "admin" : "customer";
    return payload.sub ? { userId: payload.sub, role } : null;
  } catch {
    return null; // expired or tampered token: treat as logged out
  }
}

export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await encodeSession(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  // Token expiry is checked against the current time, so this must run per request.
  await connection();
  const cookieStore = await cookies();
  return decodeSession(cookieStore.get(SESSION_COOKIE)?.value);
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
