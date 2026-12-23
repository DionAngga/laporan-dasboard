import { AREAS, AV, CAR, INS, type Keluar, type Masuk, type StockRow } from "@/lib/types";

export function lastDayOf(keluar: Keluar[], fallback = 0) {
  return keluar.reduce((m, x) => Math.max(m, x.d), 0) || fallback;
}

export function productList(masuk: Masuk[], keluar: Keluar[]) {
  const c = new Map<string, number>();
  for (const x of masuk) c.set(x.p, (c.get(x.p) || 0) + 1);
  for (const x of keluar) if (!c.has(x.p)) c.set(x.p, 0);
  return [...c.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);
}

export function stockNow(masuk: Masuk[], keluar: Keluar[]): StockRow[] {
  const m = new Map<string, StockRow>();
  for (const p of productList(masuk, keluar)) m.set(p, { p, masuk: 0, ins: 0, car: 0, av: 0 });
  for (const x of masuk) {
    const r = m.get(x.p);
    if (!r) continue;
    r.masuk++;
    if (x.s === INS) r.ins++;
    else if (x.s === CAR) r.car++;
    else if (x.s === AV) r.av++;
  }
  return [...m.values()];
}

export function areaNow(masuk: Masuk[]) {
  const o: Record<string, { ins: number; car: number }> = {};
  for (const a of AREAS) o[a] = { ins: 0, car: 0 };
  for (const x of masuk) {
    if (!o[x.a]) continue;
    if (x.s === INS) o[x.a].ins++;
    else if (x.s === CAR) o[x.a].car++;
  }
  return o;
}

export function periodData(keluar: Keluar[], masuk: Masuk[], from: number, to: number) {
  const inP = (x: { d: number }) => x.d >= from && x.d <= to;
  const kp = keluar.filter(inP);
  const techs = new Set(kp.map((x) => x.t).filter(Boolean));
  const cumK = keluar.filter((x) => x.d <= to);
  const cumM = masuk.filter((x) => x.d <= to);
  const prod = new Map<string, { k: number; car: number; ins: number }>();
  for (const p of productList(masuk, keluar)) prod.set(p, { k: 0, car: 0, ins: 0 });
  for (const x of kp) {
    const r = prod.get(x.p) || { k: 0, car: 0, ins: 0 };
    prod.set(x.p, r);
    r.k++;
    if (x.s === CAR) r.car++;
    else if (x.s === INS) r.ins++;
  }
  const ar = new Map<string, { k: number; c: number }>(AREAS.map((a) => [a, { k: 0, c: 0 }]));
  for (const x of keluar) {
    if (!ar.has(x.a)) ar.set(x.a, { k: 0, c: 0 });
    const r = ar.get(x.a)!;
    if (x.d <= to) r.c++;
    if (inP(x)) r.k++;
  }
  return { kp, techs, cum: cumK.length, sisa: cumM.length - cumK.length, prod, ar };
}

export function filterDetail(
  rows: Keluar[],
  q: string,
  st: string,
  prod: string,
) {
  const query = q.trim().toLowerCase();
  return rows
    .filter(
      (x) =>
        (!st || x.s === st) &&
        (!prod || x.p === prod) &&
        (!query || (x.t + " " + x.sn + " " + x.wo).toLowerCase().includes(query)),
    )
    .sort((a, b) => b.d - a.d || a.t.localeCompare(b.t));
}
