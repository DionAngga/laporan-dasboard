"use client";

import Image from "next/image";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ReportPanel, presetRange } from "@/components/ReportPanel";
import { StockPanel } from "@/components/StockPanel";
import { fmt, fmtLong, isoToSerial } from "@/lib/dates";
import { filterDetail, lastDayOf, periodData } from "@/lib/stats";
import type { InventoryPayload, PresetName, TabName } from "@/lib/types";

function subscribePrefs(onStoreChange: () => void) {
  addEventListener("hashchange", onStoreChange);
  addEventListener("storage", onStoreChange);
  return () => {
    removeEventListener("hashchange", onStoreChange);
    removeEventListener("storage", onStoreChange);
  };
}

function readTab(): TabName {
  const hash = location.hash.slice(1);
  if (hash === "stok" || hash === "laporan") return hash;
  try {
    const saved = localStorage.getItem("wl-tab");
    if (saved === "stok" || saved === "laporan") return saved;
  } catch {
    /* ignore */
  }
  return "stok";
}

function readThreshold() {
  try {
    const saved = localStorage.getItem("wl-thr");
    if (saved !== null) return Math.max(0, parseInt(saved, 10) || 0);
  } catch {
    /* ignore */
  }
  return 10;
}

function statusText(data: InventoryPayload, fallback: string | null) {
  if (fallback) return fallback;
  if (data.src === "live" && data.liveAt) {
    const t = new Date(data.liveAt);
    return (
      "Langsung dari Google Sheet, " +
      String(t.getHours()).padStart(2, "0") +
      ":" +
      String(t.getMinutes()).padStart(2, "0")
    );
  }
  return data.asOf ? "Data cadangan " + fmtLong(isoToSerial(data.asOf)) : "Memuat data";
}

export function Dashboard({ initial }: { initial: InventoryPayload }) {
  const initialLast = lastDayOf(initial.keluar);
  const initialRange = presetRange("last", initialLast, initial.keluar);
  const [data, setData] = useState(initial);
  const storedTab = useSyncExternalStore(subscribePrefs, readTab, () => "stok" as TabName);
  const storedThreshold = useSyncExternalStore(subscribePrefs, readThreshold, () => 10);
  const [tabOverride, setTabOverride] = useState<TabName | null>(null);
  const [thresholdOverride, setThresholdOverride] = useState<number | null>(null);
  const tab = tabOverride ?? storedTab;
  const threshold = thresholdOverride ?? storedThreshold;
  const [refreshing, setRefreshing] = useState(false);
  const [statusOverride, setStatusOverride] = useState<string | null>(null);
  const [preset, setPreset] = useState<PresetName>("last");
  const [from, setFrom] = useState(initialRange.from);
  const [to, setTo] = useState(initialRange.to);
  const [q, setQ] = useState("");
  const [st, setSt] = useState("");
  const [prod, setProd] = useState("");
  const [shown, setShown] = useState(100);
  const [copyMsg, setCopyMsg] = useState("");

  const lastDay = useMemo(() => lastDayOf(data.keluar), [data.keluar]);

  function showTab(name: TabName) {
    setTabOverride(name);
    try {
      if (location.hash !== "#" + name) history.replaceState(null, "", "#" + name);
    } catch {
      /* ignore */
    }
    try {
      localStorage.setItem("wl-tab", name);
    } catch {
      /* ignore */
    }
  }

  function applyPreset(next: Exclude<PresetName, "">) {
    const range = presetRange(next, lastDay, data.keluar);
    setPreset(next);
    setFrom(range.from);
    setTo(range.to);
    setShown(100);
  }

  async function refresh() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/inventory", { cache: "no-store" });
      if (!res.ok) throw new Error("gagal");
      const next = (await res.json()) as InventoryPayload;
      setData(next);
      setStatusOverride(
        next.src === "live" ? null : "Tidak tersambung ke Google Sheet, memakai data cadangan",
      );
      if (preset) {
        const nextLast = lastDayOf(next.keluar);
        const range = presetRange(preset, nextLast, next.keluar);
        setFrom(range.from);
        setTo(range.to);
      }
      setShown(100);
    } catch {
      setStatusOverride("Tidak tersambung ke Google Sheet, memakai data cadangan");
    }
    setRefreshing(false);
  }

  function flash(msg: string) {
    setCopyMsg(msg);
    window.setTimeout(() => setCopyMsg(""), 4000);
  }

  async function copyDetail() {
    const rows = filterDetail(periodData(data.keluar, data.masuk, from, to).kp, q, st, prod);
    const head = ["Tanggal", "Teknisi", "Jenis barang", "Serial number", "No WO/SC/INC", "Segmentasi", "Area", "Status"];
    const tsv = [head.join("\t")]
      .concat(rows.map((x) => [fmt(x.d), x.t, x.p, x.sn, x.wo, x.seg, x.a, x.s].join("\t")))
      .join("\n");
    try {
      await navigator.clipboard.writeText(tsv);
      flash("Tersalin, siap ditempel ke Excel atau Sheets.");
    } catch {
      flash("Gagal menyalin. Coba lagi lewat klik langsung.");
    }
  }

  function downloadCsv() {
    const rows = filterDetail(periodData(data.keluar, data.masuk, from, to).kp, q, st, prod);
    const head = ["Tanggal", "Teknisi", "Jenis barang", "Serial number", "No WO/SC/INC", "Segmentasi", "Area", "Status"];
    const quote = (v: string) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
    const excelText = (v: string) => '="' + String(v ?? "").replace(/"/g, '""') + '"';
    const lines = [head.map(quote).join(";")].concat(
      rows.map((x) =>
        [quote(fmt(x.d)), quote(x.t), quote(x.p), excelText(x.sn), excelText(x.wo), quote(x.seg), quote(x.a), quote(x.s)].join(
          ";",
        ),
      ),
    );
    const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rincian-barang-keluar.csv";
    a.click();
    URL.revokeObjectURL(url);
    flash("File diunduh.");
  }

  const live = data.src === "live" && !statusOverride;

  return (
    <>
      <header className="top">
        <div className="wrap">
          <div className="logos" aria-label="Logo perusahaan">
            <Image src="/logo-sastra.png" alt="PT Sastra Indah Megahmas" width={64} height={34} />
            <span className="sep" />
            <Image src="/logo-indihome.png" alt="IndiHome by Telkomsel" width={119} height={34} />
          </div>
          <div className="ttl">
            <h1>Laporan dan stok gudang</h1>
            <p>Gudang TAP SO INV Kelapa Gading · NTE Distribution Officer</p>
          </div>
          <div className="status">
            <span className={`pill ${live ? "live" : "snap"}`}>
              <i />
              <span>{statusText(data, statusOverride)}</span>
            </span>
            <button className="btn" type="button" onClick={refresh} disabled={refreshing}>
              {refreshing ? "Memperbarui" : "Perbarui"}
            </button>
          </div>
        </div>
      </header>
      <nav className="tabs" aria-label="Tampilan">
        <div className="wrap" role="tablist">
          <button
            className="tab"
            role="tab"
            id="tab-stok"
            aria-selected={tab === "stok"}
            aria-controls="panel-stok"
            type="button"
            onClick={() => showTab("stok")}
          >
            Dashboard stok
          </button>
          <button
            className="tab"
            role="tab"
            id="tab-laporan"
            aria-selected={tab === "laporan"}
            aria-controls="panel-laporan"
            type="button"
            onClick={() => showTab("laporan")}
          >
            Laporan barang
          </button>
        </div>
      </nav>
      <main className="wrap">
        {tab === "stok" ? (
          <StockPanel
            keluar={data.keluar}
            masuk={data.masuk}
            threshold={threshold}
            onThreshold={(value) => {
              setThresholdOverride(value);
              try {
                localStorage.setItem("wl-thr", String(value));
              } catch {
                /* ignore */
              }
            }}
          />
        ) : (
          <ReportPanel
            keluar={data.keluar}
            masuk={data.masuk}
            lastDay={lastDay}
            from={from}
            to={to}
            preset={preset}
            q={q}
            st={st}
            prod={prod}
            shown={shown}
            copyMsg={copyMsg}
            onPreset={applyPreset}
            onDates={(nextFrom, nextTo) => {
              setFrom(nextFrom);
              setTo(nextTo);
              setPreset("");
              setShown(100);
            }}
            onQuery={(value) => {
              setQ(value);
              setShown(100);
            }}
            onStatus={(value) => {
              setSt(value);
              setShown(100);
            }}
            onProduct={(value) => {
              setProd(value);
              setShown(100);
            }}
            onMore={() => setShown((n) => n + 100)}
            onCopy={copyDetail}
            onCsv={downloadCsv}
          />
        )}
      </main>
    </>
  );
}
