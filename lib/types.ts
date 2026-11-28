export type BatchRow = {
  id: string;
  locationId: string;
  locationName: string;
  locationCode: string;
  date: string;
  lotNumber: string;
  product: string;
  stage: string;
  inputWeightG: number;
  outputWeightG: number;
  yieldPct: number | null;
  staffName: string;
  notes: string;
  demo: boolean;
  updatedAt: string;
};

export type LocationOption = {
  id: string;
  name: string;
  code: string;
  kind: string;
  address: string;
  active: boolean;
  batchCount: number;
};
