import { io } from "next/cache";
import snapshot from "@/data/snapshot.json";
import type { InventoryPayload, Keluar, Masuk, SnapshotFile } from "@/lib/types";

const SHEET_ID = "1gX130KZIPjrLcYONz2syHX1X9r2cQIf964tFQYaBrY8";
const GID_BANTU_LAPORAN = "900002";
const GID_MONITORING = "786437250";

function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else quoted = false;
      } else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cur);
      cur = "";
    } else if (ch === "\n") {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else if (ch !== "\r") cur += ch;
  }
  if (cur || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows;
}

async function fetchSheetCsv(gid: string) {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${gid}`;
  const res = await fetch(url, { cache: "no-store", redirect: "follow" });
  if (!res.ok) throw new Error("Google Sheet tidak tersambung");
  const text = await res.text();
  if (!text || text.startsWith("<!DOCTYPE html") || text.startsWith("<html")) {
    throw new Error("Google Sheet tidak terbaca");
  }
  return parseCsv(text);
}

function normalize(laporan: string[][], monitoring: string[][]) {
  const g = (r: string[] | undefined, i: number) => (r && r[i] !== undefined ? r[i] : "");
  const keluar: Keluar[] = [];
  const masuk: Masuk[] = [];
  for (const r of laporan) {
    if (g(r, 7) !== "") {
      keluar.push({
        d: parseInt(g(r, 0), 10),
        p: g(r, 1),
        s: g(r, 2),
        a: g(r, 10),
        t: g(r, 6),
        sn: g(r, 7),
        wo: g(r, 8),
        seg: g(r, 9),
      });
    }
  }
  monitoring.forEach((r, i) => {
    if (g(r, 1) !== "") {
      const a = laporan[i] || [];
      masuk.push({
        d: parseInt(g(a, 3), 10),
        p: g(r, 0),
        s: g(r, 2),
        a: g(a, 4),
      });
    }
  });
  return { keluar, masuk };
}

function fromSnapshot(): InventoryPayload {
  const j = snapshot as SnapshotFile;
  return {
    keluar: j.keluar
      .map((a) => ({
        d: parseInt(a[0], 10),
        p: a[1],
        s: a[2],
        a: a[3],
        t: a[4],
        sn: a[5],
        wo: a[6],
        seg: a[7],
      }))
      .filter((x) => Number.isFinite(x.d)),
    masuk: j.masuk.map((a) => ({
      d: parseInt(a[0], 10),
      p: a[1],
      s: a[2],
      a: a[3],
    })),
    src: "snap",
    asOf: j.asOf,
    liveAt: null,
  };
}

async function fromLive(): Promise<InventoryPayload> {
  await io();
  const [laporanRaw, monitoringRaw] = await Promise.all([
    fetchSheetCsv(GID_BANTU_LAPORAN),
    fetchSheetCsv(GID_MONITORING),
  ]);
  const laporan = laporanRaw.slice(1);
  const monitoring = monitoringRaw.slice(1).map((r) => [r[6] || "", r[7] || "", r[8] || ""]);
  if (!laporan.length || !monitoring.length) throw new Error("Data Google Sheet kosong");
  const n = normalize(laporan, monitoring);
  const keluar = n.keluar.filter((x) => Number.isFinite(x.d));
  if (!keluar.length && !n.masuk.length) throw new Error("Data Google Sheet kosong");
  return {
    keluar,
    masuk: n.masuk,
    src: "live",
    asOf: (snapshot as SnapshotFile).asOf,
    liveAt: new Date().toISOString(),
  };
}

export async function loadInventory(): Promise<InventoryPayload> {
  try {
    return await fromLive();
  } catch {
    return fromSnapshot();
  }
}

export function loadSnapshot(): InventoryPayload {
  return fromSnapshot();
}
