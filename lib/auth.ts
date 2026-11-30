import { cookies } from "next/headers";
import crypto from "crypto";

const COOKIE_NAME = "emiliana_admin_session";

function getSecret(): string {
  return process.env.ADMIN_PASSWORD || "emiliana2026";
}

function makeToken(secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update("dona-emiliana-admin-v1")
    .digest("hex");
}

export function verifyPassword(password: string): boolean {
  return password === getSecret();
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return false;
  return token === makeToken(getSecret());
}

export function getAdminCookieConfig() {
  return {
    name: COOKIE_NAME,
    value: makeToken(getSecret()),
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  };
}

export function getCookieName() {
  return COOKIE_NAME;
}
