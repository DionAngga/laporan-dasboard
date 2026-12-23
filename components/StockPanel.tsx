"use client";

import { AREAS, type Keluar, type Masuk } from "@/lib/types";
import { nf } from "@/lib/dates";
import { areaNow, stockNow } from "@/lib/stats";

function Tile({
  cls,
  label,
  value,
  sub,
}: {
  cls?: string;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className={`tile ${cls ?? ""}`}>
      <div className="lbl">{label}</div>
      <div className="val">{value}</div>
      <div className="sub">{sub}</div>
    </div>
  );
}

export function StockPanel({
  keluar,
  masuk,
  threshold,
  onThreshold,
}: {
  keluar: Keluar[];
  masuk: Masuk[];
  threshold: number;
  onThreshold: (value: number) => void;
}) {
  const rows = stockNow(masuk, keluar);
  const totalMasuk = masuk.length;
  const ins = rows.reduce((a, r) => a + r.ins, 0);
  const car = rows.reduce((a, r) => a + r.car, 0);
  const av = rows.reduce((a, r) => a + r.av, 0);
  const sev = (r: { av: number }) => (r.av === 0 ? 0 : r.av <= threshold ? 1 : 2);
  const sorted = [...rows].sort((a, b) => sev(a) - sev(b) || a.av - b.av || b.masuk - a.masuk);
  const max = Math.max(1, ...sorted.map((r) => r.masuk));
  const width = (v: number, base: number) => (base ? (v / base) * 100 : 0).toFixed(2) + "%";
  const areas = areaNow(masuk);

  return (
    <section className="panel" id="panel-stok" role="tabpanel" aria-labelledby="tab-stok">
      <div className="tiles">
        <Tile label="Total barang masuk" value={nf(totalMasuk)} sub="Semua SN yang pernah diterima" />
        <Tile
          label="Total barang keluar"
          value={nf(ins + car)}
          sub={`Terpasang ${nf(ins)} · dibawa teknisi ${nf(car)}`}
        />
        <Tile cls="t-dibawa" label="Dibawa teknisi" value={nf(car)} sub="Sudah keluar, belum terpasang" />
        <Tile cls="t-sisa" label="Sisa stok gudang" value={nf(av)} sub="Status Available" />
      </div>

      <div className="card">
        <div className="cardhead">
          <div>
            <h2>Stok per jenis barang</h2>
            <p className="hint">Kondisi saat ini menurut status SN di sheet Monitoring. Yang perlu perhatian ada di atas.</p>
          </div>
          <label className="thr">
            Batas menipis{" "}
            <input
              type="number"
              min={0}
              step={1}
              value={threshold}
              onChange={(e) => onThreshold(Math.max(0, parseInt(e.target.value, 10) || 0))}
            />{" "}
            unit
          </label>
        </div>
        <div className="legend">
          <span>
            <b className="b-ter" />
            Terpasang (Instaled)
          </span>
          <span>
            <b className="b-dib" />
            Dibawa teknisi (Carry by Technician)
          </span>
          <span>
            <b className="b-sis" />
            Sisa stok di gudang
          </span>
        </div>
        <div className="stk">
          <div className="h">Jenis barang</div>
          <div className="h bar-h">Komposisi dari total masuk</div>
          <div className="h num">Masuk</div>
          <div className="h num">Keluar</div>
          <div className="h num">Sisa</div>
          <div className="h num">Status</div>
          {sorted.map((r) => {
            const k = sev(r);
            return (
              <div key={r.p} style={{ display: "contents" }}>
                <div className="nm">{r.p}</div>
                <div
                  className="bar"
                  role="img"
                  aria-label={`${r.p}: terpasang ${r.ins}, dibawa teknisi ${r.car}, sisa ${r.av}`}
                >
                  <i className="b-ter" style={{ width: width(r.ins, max) }} />
                  <i className="b-dib" style={{ width: width(r.car, max) }} />
                  <i className="b-sis" style={{ width: width(r.av, max) }} />
                </div>
                <div className="num">{nf(r.masuk)}</div>
                <div className="num">{nf(r.ins + r.car)}</div>
                <div className="num">
                  <b>{nf(r.av)}</b>
                </div>
                <div className="num">
                  {k === 0 ? (
                    <span className="chip habis">Habis</span>
                  ) : k === 1 ? (
                    <span className="chip tipis">Menipis</span>
                  ) : (
                    <span className="chip aman">Aman</span>
                  )}
                </div>
              </div>
            );
          })}
          <div className="nm tot">TOTAL</div>
          <div
            className="bar"
            style={{ marginTop: 10 }}
            role="img"
            aria-label={`Total: terpasang ${ins}, dibawa teknisi ${car}, sisa ${av}`}
          >
            <i className="b-ter" style={{ width: width(ins, totalMasuk) }} />
            <i className="b-dib" style={{ width: width(car, totalMasuk) }} />
            <i className="b-sis" style={{ width: width(av, totalMasuk) }} />
          </div>
          <div className="num tot">{nf(totalMasuk)}</div>
          <div className="num tot">{nf(ins + car)}</div>
          <div className="num tot">{nf(av)}</div>
          <div className="num" style={{ borderTop: "2px solid var(--navy)" }} />
        </div>
      </div>

      <div className="card">
        <h2>Status SN per area</h2>
        <p className="hint">Unit yang sudah keluar dari gudang, dihitung per area Sunter dan Kelapa Gading.</p>
        <div className="areas">
          {AREAS.map((area) => {
            const total = areas[area].ins + areas[area].car || 1;
            return (
              <div className="area" key={area}>
                <h3>
                  <span>{area}</span>
                  <span>{nf(areas[area].ins + areas[area].car)} unit</span>
                </h3>
                <div
                  className="bar"
                  role="img"
                  aria-label={`${area}: terpasang ${areas[area].ins}, dibawa teknisi ${areas[area].car}`}
                >
                  <i className="b-ter" style={{ width: ((areas[area].ins / total) * 100).toFixed(1) + "%" }} />
                  <i className="b-dib" style={{ width: ((areas[area].car / total) * 100).toFixed(1) + "%" }} />
                </div>
                <dl>
                  <dt>Terpasang (Instaled)</dt>
                  <dd>{nf(areas[area].ins)}</dd>
                  <dt>Dibawa teknisi</dt>
                  <dd>{nf(areas[area].car)}</dd>
                </dl>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
