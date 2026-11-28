export function formatCount(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatYield(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)}%`;
}

export function formatGrams(grams: number) {
  if (!Number.isFinite(grams)) return "—";
  if (Math.abs(grams) >= 1000) {
    const kg = new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
      minimumFractionDigits: grams % 1000 === 0 ? 0 : 2,
    }).format(grams / 1000);
    return `${kg} kg`;
  }
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(grams)} g`;
}

export function formatGramsExact(grams: number) {
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(grams)} g`;
}

export function formatWeightParts(grams: number) {
  if (!Number.isFinite(grams)) {
    return { value: "—", unit: "", detail: null as string | null };
  }
  if (Math.abs(grams) >= 1000) {
    return {
      value: new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(grams / 1000),
      unit: "kg",
      detail: `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(grams)} g`,
    };
  }
  return {
    value: new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(grams),
    unit: "g",
    detail: null as string | null,
  };
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function roleLabel(role: string) {
  return role === "owner" ? "Owner" : "Staff";
}

export function stageTone(stage: string) {
  const key = stage.toLowerCase();
  if (key.includes("harvest") || key.includes("buck")) return "tone-green";
  if (key.includes("dry") || key.includes("cure")) return "tone-ochre";
  if (key.includes("trim")) return "tone-copper";
  if (key.includes("package")) return "tone-ink";
  if (key.includes("extract") || key.includes("infuse")) return "tone-deep";
  return "tone-neutral";
}
