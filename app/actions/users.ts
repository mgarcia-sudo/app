"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { userSchema, zodFieldErrors, type ActionResult } from "@/lib/validators";

export async function createUser(input: unknown): Promise<ActionResult> {
  const actor = await requireUser();
  if (actor.role !== "owner") {
    return { ok: false, message: "Only an owner can add logins." };
  }

  const parsed = userSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the highlighted fields.",
      fieldErrors: zodFieldErrors(parsed.error),
    };
  }

  const data = parsed.data;
  try {
    await prisma.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        role: data.role,
        passwordHash: await bcrypt.hash(data.password, 10),
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return {
        ok: false,
        message: "Someone already uses that email.",
        fieldErrors: { email: "Already in use." },
      };
    }
    throw error;
  }

  revalidatePath("/dashboard/team");
  return { ok: true };
}

export async function deleteUser(id: string): Promise<ActionResult> {
  const actor = await requireUser();
  if (actor.role !== "owner") return { ok: false, message: "Only an owner can remove logins." };
  if (actor.id === id) return { ok: false, message: "You can't remove your own login." };

  const target = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
  if (!target) return { ok: false, message: "That person was already removed." };
  if (target.role === "owner") {
    const owners = await prisma.user.count({ where: { role: "owner" } });
    if (owners <= 1) return { ok: false, message: "Keep at least one owner login." };
  }

  await prisma.user.delete({ where: { id } });
  revalidatePath("/dashboard/team");
  return { ok: true };
}
