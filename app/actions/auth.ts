"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { ALL_LOCATIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import {
  LOCATION_COOKIE,
  SESSION_COOKIE,
  sessionCookieOptions,
  signSession,
} from "@/lib/token";
import { safeInternalPath } from "@/lib/url";

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeInternalPath(String(formData.get("next") ?? "/dashboard"));

  if (!email || !password) {
    return { ok: false as const, message: "Enter your email and password." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const matches = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !matches) {
    return { ok: false as const, message: "That email and password don't match." };
  }

  const token = await signSession(user.id);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, sessionCookieOptions);
  redirect(next);
}

export async function signOut() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}

export async function selectLocation(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id") ?? ALL_LOCATIONS);
  const returnTo = safeInternalPath(String(formData.get("returnTo") ?? "/dashboard"));

  if (id !== ALL_LOCATIONS) {
    const location = await prisma.location.findUnique({ where: { id }, select: { id: true } });
    if (!location) redirect(returnTo);
  }

  const jar = await cookies();
  jar.set(LOCATION_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  const url = new URL(returnTo, "http://batchhouse.local");
  url.searchParams.set("location", id);
  url.searchParams.delete("page");
  url.searchParams.delete("edit");
  url.searchParams.delete("new");
  redirect(`${url.pathname}?${url.searchParams.toString()}`);
}
