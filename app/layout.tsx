import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-plex",
});

export const metadata: Metadata = {
  title: "Laporan dan stok gudang",
  description:
    "Laporan barang keluar dan dashboard stok NTE untuk gudang TAP SO INV Kelapa Gading.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={plex.variable}>
      <body>{children}</body>
    </html>
  );
}
