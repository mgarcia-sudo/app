export const STAGES = [
  "Harvest",
  "Buck",
  "Dry",
  "Hand trim",
  "Machine trim",
  "Cure",
  "Package",
  "Extract",
  "Infuse",
] as const;

export const LOCATION_KINDS = ["Cultivation", "Post-harvest", "Processing"] as const;

export const PAGE_SIZE = 8;

export const SORTS = ["date", "lot", "product", "stage", "output", "yield", "staff"] as const;

export type SortKey = (typeof SORTS)[number];

export const ALL_LOCATIONS = "all";
