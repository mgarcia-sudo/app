"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { locationSchema, zodFieldErrors, type ActionResult } from "@/lib/validators";

function refresh() {
  revalidatePath("/dashboard", "layout");
}

export async function saveLocation(input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = locationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the highlighted fields.",
      fieldErrors: zodFieldErrors(parsed.error),
    };
  }

  const data = parsed.data;
  const payload = {
    name: data.name,
    code: data.code.toUpperCase(),
    kind: data.kind,
    address: data.address ?? "",
    active: data.active,
  };

  try {
    if (data.id) {
      const existing = await prisma.location.findUnique({ where: { id: data.id }, select: { id: true } });
      if (!existing) return { ok: false, message: "That location was deleted." };
      await prisma.location.update({ where: { id: data.id }, data: payload });
    } else {
      await prisma.location.create({ data: payload });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, message: "That location code is already in use.", fieldErrors: { code: "Already in use." } };
    }
    throw error;
  }

  refresh();
  return { ok: true };
}

export async function deleteLocation(id: string): Promise<ActionResult> {
  await requireUser();
  const location = await prisma.location.findUnique({
    where: { id },
    include: { _count: { select: { batches: true } } },
  });
  if (!location) return { ok: false, message: "That location was already deleted." };
  if (location._count.batches > 0) {
    return {
      ok: false,
      message: "This room has log entries. Pause it instead of deleting it.",
    };
  }
  await prisma.location.delete({ where: { id } });
  refresh();
  return { ok: true };
}
