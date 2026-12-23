const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export const serialToDate = (n: number) => new Date(Date.UTC(1899, 11, 30) + n * 864e5);

export const isoToSerial = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
  return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) + 25569 : NaN;
};

export const serialToIso = (n: number) => serialToDate(n).toISOString().slice(0, 10);

export const fmt = (n: number) => {
  const d = serialToDate(n);
  return (
    String(d.getUTCDate()).padStart(2, "0") +
    "/" +
    String(d.getUTCMonth() + 1).padStart(2, "0") +
    "/" +
    d.getUTCFullYear()
  );
};

export const fmtLong = (n: number) => {
  const d = serialToDate(n);
  return d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear();
};

export const todaySerial = () => {
  const t = new Date();
  return Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5) + 25569;
};

export const nf = (n: number) => Number(n).toLocaleString("id-ID");
