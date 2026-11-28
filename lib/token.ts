import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "bh_session";
export const LOCATION_COOKIE = "bh_location";

function key() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return null;
  return new TextEncoder().encode(secret);
}

export async function signSession(userId: string) {
  const secret = key();
  if (!secret) throw new Error("AUTH_SECRET is not set.");
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(secret);
}

export async function readSession(token: string | undefined) {
  if (!token) return null;
  const secret = key();
  if (!secret) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 14,
};
