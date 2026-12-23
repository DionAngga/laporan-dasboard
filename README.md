# Laporan dan stok gudang

Dashboard stok NTE dan laporan barang keluar untuk Gudang TAP SO INV Kelapa Gading. Proyek ini memakai Next.js App Router.

## Menjalankan

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

## Data

Aplikasi mencoba membaca Google Sheet secara langsung. Jika sheet tidak tersambung, dipakai cadangan di `data/snapshot.json`.

- Dashboard stok: kondisi SN saat ini per jenis barang dan per area
- Laporan barang: rekap keluar per periode, filter, salin, dan unduh CSV
