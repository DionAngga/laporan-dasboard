export const INS = "Instaled";
export const CAR = "Carry by Technician";
export const AV = "Available";
export const AREAS = ["SUNTER", "KELAPA GADING"] as const;

export type Keluar = {
  d: number;
  p: string;
  s: string;
  a: string;
  t: string;
  sn: string;
  wo: string;
  seg: string;
};

export type Masuk = {
  d: number;
  p: string;
  s: string;
  a: string;
};

export type InventoryPayload = {
  keluar: Keluar[];
  masuk: Masuk[];
  src: "live" | "snap";
  asOf: string | null;
  liveAt: string | null;
};

export type SnapshotFile = {
  keluar: string[][];
  masuk: string[][];
  asOf: string;
};

export type StockRow = {
  p: string;
  masuk: number;
  ins: number;
  car: number;
  av: number;
};

export type TabName = "stok" | "laporan";
export type PresetName = "last" | "yest" | "w7" | "m" | "all" | "";
