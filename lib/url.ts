export type QueryValue = string | null | undefined;

export function readParam(
  searchParams: Record<string, string | string[] | undefined>,
  key: string,
) {
  const value = searchParams[key];
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export function hrefWith(
  pathname: string,
  current: Record<string, QueryValue>,
  patch: Record<string, QueryValue> = {},
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...current, ...patch })) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function safeInternalPath(value: string, fallback = "/dashboard") {
  if (!value.startsWith("/dashboard")) return fallback;
  if (value.startsWith("//") || value.includes("://") || value.includes("\\")) return fallback;
  if (value.includes("\n") || value.includes("\r")) return fallback;
  return value;
}
