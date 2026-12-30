# .kala

Uang, gerak, kebiasaan, bacaan, dan catatan dalam satu linimasa.

**.kala** adalah Progressive Web App (PWA) dashboard pribadi offline-first untuk mencatat keuangan, olahraga, kebiasaan, bacaan, agenda, catatan, dan informasi penting terenkripsi dalam satu ruang lintas perangkat.

## Fitur Utama

- **Beranda & Linimasa Terpadu:** Ringkasan harian adaptif (desktop 2 kolom dan bento mobile) serta rel linimasa kronologis lintas modul per tanggal.
- **Catat Cepat:** Satu pintu input untuk 7 jenis data (Pengeluaran, Pemasukan, Olahraga, Agenda, Catatan, Progres baca, Kebiasaan) dengan penyimpanan instan lokal dan tombol **Urungkan** 5 detik.
- **Keuangan:** Transaksi bilangan bulat rupiah (`Rp45.000`), kategori bawaan & buatan sendiri, anggaran bulanan dengan peringatan 80% & 100%, filter bulan/kategori, dan ekspor CSV.
- **Kesehatan (Olahraga):** Catatan sesi, durasi, jarak, target sesi mingguan (Senin–Minggu), dan grafik menit mingguan.
- **Kalender & Agenda:** Kalender bulanan mulai Senin dengan titik penanda aktivitas per modul serta agenda hari ini dan mendatang.
- **Catatan:** Label warna pastel, sematkan, arsip, pencarian offline, dan simpan otomatis saat mengetik.
- **Kebiasaan:** Checklist harian unik per tanggal, perhitungan streak yang mempertahankan hari nonaktif, dan kalender konsistensi 28 hari.
- **Buku:** Rak bacaan (ingin dibaca, sedang dibaca, selesai), progres persentase akurat, validasi halaman, dan riwayat baca per tanggal.
- **Informasi Penting (E2EE):** Brankas terenkripsi di perangkat dengan Web Crypto API (PBKDF2-SHA256 + AES-256-GCM). Server hanya menyimpan `ciphertext`, `iv`, dan `salt`.
- **Mode Pratinjau & Sinkronisasi Offline-First:** Coba langsung dengan data contoh lokal; masuk akun untuk sinkronisasi idempoten (`mutationId`) dengan Neon Lakebase Postgres.
- **Mode Gelap & Pintasan Keyboard:** Tema terang kertas hangat (`#FAF7F2`) dan gelap arang hangat (`#151412`), `Ctrl+K` Command Palette, `N` untuk Catat Cepat.

## Arsitektur

- **Frontend PWA:** React 19, Vite, TypeScript, Tailwind CSS v4, `vite-plugin-pwa` (Workbox), Dexie (IndexedDB), TanStack Query, Motion.
- **Backend API (`/api/v1/*`):** Hono pada Vercel Functions (Fluid Compute Node.js), Zod shared validation, Argon2id password hashing, httpOnly session cookies, Vercel Custom Metrics.
- **Database:** Neon Lakebase Postgres (`aws-ap-southeast-1`) dengan Prisma ORM (`@prisma/adapter-pg` + `attachDatabasePool`).

## Pengembangan Lokal

```bash
cp .env.example .env
npm install
npm run db:push
npm run dev
```

## Pengujian & Build

```bash
npm run typecheck
npm test
npm run build
```
