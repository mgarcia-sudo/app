import { z } from "zod";
import { LOCATION_KINDS } from "@/lib/constants";

export const batchSchema = z.object({
  id: z.string().min(1).optional(),
  locationId: z.string().min(1, "Choose a location."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date."),
  lotNumber: z.string().trim().min(1, "Enter a lot number.").max(40, "Lot numbers stay under 40 characters."),
  product: z.string().trim().min(1, "Enter a product or strain.").max(80),
  stage: z.string().trim().min(1, "Enter a process stage.").max(40),
  inputWeightG: z
    .number({ invalid_type_error: "Enter the input weight." })
    .finite()
    .nonnegative("Weight can't be negative.")
    .max(10_000_000, "That weight is too large."),
  outputWeightG: z
    .number({ invalid_type_error: "Enter the output weight." })
    .finite()
    .nonnegative("Weight can't be negative.")
    .max(10_000_000, "That weight is too large."),
  staffName: z.string().trim().min(1, "Enter who ran this step.").max(80),
  notes: z.string().trim().max(2000, "Notes stay under 2,000 characters.").optional(),
});

export const locationSchema = z.object({
  id: z.string().min(1).optional(),
  name: z.string().trim().min(1, "Enter a name.").max(80),
  code: z
    .string()
    .trim()
    .min(2, "Use 2–8 letters or numbers.")
    .max(8, "Use 2–8 letters or numbers.")
    .regex(/^[A-Za-z0-9]+$/, "Use letters and numbers only."),
  kind: z.enum(LOCATION_KINDS),
  address: z.string().trim().max(160).optional(),
  active: z.boolean(),
});

export const userSchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(80),
  email: z.string().trim().email("Enter a valid email.").max(120),
  password: z.string().min(8, "Use at least 8 characters.").max(72),
  role: z.enum(["owner", "staff"]),
});

export type ActionResult =
  | { ok: true }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };

export function zodFieldErrors(error: z.ZodError) {
  const flat = error.flatten().fieldErrors;
  const fieldErrors: Record<string, string> = {};
  for (const [key, messages] of Object.entries(flat)) {
    if (messages && messages[0]) fieldErrors[key] = messages[0];
  }
  return fieldErrors;
}
