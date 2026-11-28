"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { parseDateKey } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { searchBlob } from "@/lib/queries";
import { batchSchema, zodFieldErrors, type ActionResult } from "@/lib/validators";

function refresh() {
  revalidatePath("/dashboard", "layout");
}

export async function saveBatch(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = batchSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the highlighted fields.",
      fieldErrors: zodFieldErrors(parsed.error),
    };
  }

  const data = parsed.data;
  const date = parseDateKey(data.date);
  if (!date) return { ok: false, message: "Enter a valid date." };

  const location = await prisma.location.findUnique({ where: { id: data.locationId } });
  if (!location) return { ok: false, message: "Choose a location that exists." };
  if (!location.active && !data.id) {
    return { ok: false, message: "That location is paused. Pick an active room." };
  }

  const notes = data.notes ?? "";
  const payload = {
    locationId: location.id,
    date,
    lotNumber: data.lotNumber,
    product: data.product,
    stage: data.stage,
    inputWeightG: data.inputWeightG,
    outputWeightG: data.outputWeightG,
    staffName: data.staffName,
    notes,
    searchText: searchBlob([
      data.lotNumber,
      data.product,
      data.stage,
      data.staffName,
      notes,
      location.name,
      location.code,
    ]),
  };

  try {
    if (data.id) {
      const existing = await prisma.batch.findUnique({ where: { id: data.id }, select: { id: true } });
      if (!existing) return { ok: false, message: "That entry was already deleted." };
      await prisma.batch.update({ where: { id: data.id }, data: payload });
    } else {
      await prisma.batch.create({
        data: { ...payload, createdById: user.id, demo: false },
      });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      return { ok: false, message: "Could not save that entry." };
    }
    throw error;
  }

  refresh();
  return { ok: true };
}

export async function deleteBatch(id: string): Promise<ActionResult> {
  await requireUser();
  if (!id) return { ok: false, message: "Missing entry." };
  try {
    await prisma.batch.delete({ where: { id } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return { ok: false, message: "That entry was already deleted." };
    }
    throw error;
  }
  refresh();
  return { ok: true };
}
