"use client";

import { CAR, INS, type Keluar, type Masuk, type PresetName } from "@/lib/types";
import { fmt, fmtLong, isoToSerial, nf, serialToDate, serialToIso } from "@/lib/dates";
import { filterDetail, periodData, productList } from "@/lib/stats";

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

function statusLabel(s: string) {
  if (s === INS) return <span className="st ins">Terpasang</span>;
  if (s === CAR) return <span className="st car">Dibawa teknisi</span>;
  return s;
}

export function ReportPanel({
  keluar,
  masuk,
  lastDay,
  from,
  to,
  preset,
  q,
  st,
  prod,
  shown,
  copyMsg,
  onPreset,
  onDates,
  onQuery,
  onStatus,
  onProduct,
  onMore,
  onCopy,
  onCsv,
}: {
  keluar: Keluar[];
  masuk: Masuk[];
  lastDay: number;
  from: number;
  to: number;
  preset: PresetName;
  q: string;
  st: string;
  prod: string;
  shown: number;
  copyMsg: string;
  onPreset: (preset: Exclude<PresetName, "">) => void;
  onDates: (from: number, to: number) => void;
  onQuery: (q: string) => void;
  onStatus: (st: string) => void;
  onProduct: (prod: string) => void;
  onMore: () => void;
  onCopy: () => void;
  onCsv: () => void;
}) {
  const products = productList(masuk, keluar);
  const invalid = to < from;
  const same = from === to;
  const data = invalid ? null : periodData(keluar, masuk, from, to);
  const rows = data ? filterDetail(data.kp, q, st, prod) : [];
  const visible = rows.slice(0, shown);

  let tk = 0;
  let tc = 0;
  let ti = 0;
  const prodRows = data
    ? [...data.prod.entries()].filter(([, r]) => {
        if (!r.k) return false;
        tk += r.k;
        tc += r.car;
        ti += r.ins;
        return true;
      })
    : [];

  let ak = 0;
  let ac = 0;
  const areaRows = data
    ? [...data.ar.entries()].map(([name, r]) => {
        ak += r.k;
        ac += r.c;
        return [name, r] as const;
      })
    : [];

  return (
    <section className="panel" id="panel-laporan" role="tabpanel" aria-labelledby="tab-laporan">
      <div className="card">
        <h2>Periode laporan</h2>
        <p className="hint">
          {invalid
            ? "Tanggal akhir lebih kecil dari tanggal awal. Perbaiki salah satunya."
            : (same ? fmtLong(from) : fmtLong(from) + " sampai " + fmtLong(to)) +
              ". Data terakhir tercatat " +
              fmtLong(lastDay) +
              "."}
        </p>
        <div className="ctrl">
          <label>
            Dari tanggal
            <input
              type="date"
              value={Number.isFinite(from) ? serialToIso(from) : ""}
              onChange={(e) => {
                const next = isoToSerial(e.target.value);
                if (Number.isFinite(next)) onDates(next, to);
              }}
            />
          </label>
          <label>
            Sampai tanggal
            <input
              type="date"
              value={Number.isFinite(to) ? serialToIso(to) : ""}
              onChange={(e) => {
                const next = isoToSerial(e.target.value);
                if (Number.isFinite(next)) onDates(from, next);
              }}
            />
          </label>
          <div className="presets" role="group" aria-label="Pilihan cepat">
            {(
              [
                ["last", "Hari terakhir"],
                ["yest", "Hari sebelumnya"],
                ["w7", "7 hari"],
                ["m", "Bulan ini"],
                ["all", "Semua"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                className="preset"
                type="button"
                aria-pressed={preset === id}
                onClick={() => onPreset(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {data ? (
        <>
          <div className="tiles">
            <Tile label="Barang keluar pada periode" value={nf(data.kp.length)} sub="unit" />
            <Tile label="Teknisi yang mengambil" value={nf(data.techs.size)} sub="orang" />
            <Tile label="Total keluar sampai akhir periode" value={nf(data.cum)} sub="unit" />
            <Tile cls="t-sisa" label="Sisa stok akhir periode" value={nf(data.sisa)} sub="masuk dikurangi keluar" />
          </div>

          <div className="two">
            <div className="card">
              <h2>Per jenis barang</h2>
              <p className="hint">Barang yang keluar pada periode dan statusnya sekarang.</p>
              <div className="tw">
                <table>
                  <thead>
                    <tr>
                      <th>Jenis barang</th>
                      <th className="num">Keluar</th>
                      <th className="num">Dibawa teknisi</th>
                      <th className="num">Terpasang</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prodRows.map(([name, r]) => (
                      <tr key={name}>
                        <td>{name}</td>
                        <td className="num">{nf(r.k)}</td>
                        <td className="num">{r.car ? nf(r.car) : "-"}</td>
                        <td className="num">{r.ins ? nf(r.ins) : "-"}</td>
                      </tr>
                    ))}
                    {!tk ? (
                      <tr>
                        <td colSpan={4} className="empty">
                          Tidak ada barang keluar pada periode ini.
                        </td>
                      </tr>
                    ) : null}
                    <tr className="tot">
                      <td>Total</td>
                      <td className="num">{nf(tk)}</td>
                      <td className="num">{nf(tc)}</td>
                      <td className="num">{nf(ti)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="card">
              <h2>Per area</h2>
              <p className="hint">Jumlah keluar pada periode dan sampai akhir periode.</p>
              <div className="tw">
                <table>
                  <thead>
                    <tr>
                      <th>Area</th>
                      <th className="num">Keluar pada periode</th>
                      <th className="num">Sampai akhir periode</th>
                    </tr>
                  </thead>
                  <tbody>
                    {areaRows.map(([name, r]) => (
                      <tr key={name}>
                        <td>{name}</td>
                        <td className="num">{nf(r.k)}</td>
                        <td className="num">{nf(r.c)}</td>
                      </tr>
                    ))}
                    <tr className="tot">
                      <td>Total</td>
                      <td className="num">{nf(ak)}</td>
                      <td className="num">{nf(ac)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div className="gap" />

          <div className="card">
            <div className="cardhead">
              <div>
                <h2>Rincian barang keluar</h2>
                <p className="hint">
                  {nf(rows.length)} unit
                  {rows.length !== data.kp.length ? " dari " + nf(data.kp.length) + " pada periode" : ""}.
                </p>
              </div>
              <div>
                <button className="btn" type="button" onClick={onCopy}>
                  Salin rincian
                </button>
                <button className="btn" type="button" style={{ marginLeft: 8 }} onClick={onCsv}>
                  Unduh Excel (CSV)
                </button>
                <span className="msg" role="status">
                  {copyMsg}
                </span>
              </div>
            </div>
            <div className="ctrl" style={{ marginBottom: 12 }}>
              <label>
                Cari teknisi, SN, atau WO
                <input
                  type="search"
                  placeholder="Ketik untuk mencari"
                  value={q}
                  onChange={(e) => onQuery(e.target.value)}
                />
              </label>
              <label>
                Status
                <select value={st} onChange={(e) => onStatus(e.target.value)}>
                  <option value="">Semua status</option>
                  <option value="Instaled">Terpasang (Instaled)</option>
                  <option value="Carry by Technician">Dibawa teknisi</option>
                </select>
              </label>
              <label>
                Jenis barang
                <select value={products.includes(prod) ? prod : ""} onChange={(e) => onProduct(e.target.value)}>
                  <option value="">Semua jenis</option>
                  {products.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="tw">
              <table id="tblDet">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Teknisi</th>
                    <th>Jenis barang</th>
                    <th>Serial number</th>
                    <th>No WO / SC / INC</th>
                    <th>Segmentasi</th>
                    <th>Area</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((x, i) => (
                    <tr key={`${x.sn}-${x.d}-${i}`}>
                      <td>{fmt(x.d)}</td>
                      <td>{x.t}</td>
                      <td>{x.p}</td>
                      <td className="sn">{x.sn}</td>
                      <td className="wo">{x.wo || "-"}</td>
                      <td>{x.seg}</td>
                      <td>{x.a}</td>
                      <td>{statusLabel(x.s)}</td>
                    </tr>
                  ))}
                  {!rows.length ? (
                    <tr>
                      <td colSpan={8} className="empty">
                        Tidak ada barang yang cocok dengan pilihan ini.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
            <div className="more">
              <span>{rows.length > visible.length ? `Menampilkan ${nf(visible.length)} dari ${nf(rows.length)}` : ""}</span>
              {rows.length > visible.length ? (
                <button className="btn" type="button" onClick={onMore}>
                  Tampilkan lebih banyak
                </button>
              ) : null}
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}

export function presetRange(
  preset: Exclude<PresetName, "">,
  lastDay: number,
  keluar: Keluar[],
) {
  if (preset === "last") return { from: lastDay, to: lastDay };
  if (preset === "yest") return { from: lastDay - 1, to: lastDay - 1 };
  if (preset === "w7") return { from: lastDay - 6, to: lastDay };
  if (preset === "m") {
    const d = serialToDate(lastDay);
    const from = isoToSerial(d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-01");
    return { from, to: lastDay };
  }
  return { from: keluar.reduce((m, x) => Math.min(m, x.d), lastDay), to: lastDay };
}
