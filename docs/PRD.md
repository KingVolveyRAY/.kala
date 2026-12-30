# PRD .kala

Muhammad Rayhan Ramadhan · 31 Desember 2026 · v1.0 · Repo: https://github.com/KingVolveyRAY/.kala.git

## 1. Ringkasan

**.kala** adalah Progressive Web App (PWA) dashboard pribadi untuk mencatat keuangan, olahraga, kebiasaan, bacaan, agenda, catatan, dan informasi penting terenkripsi dalam satu ruang.

- **Tagline:** Uang, gerak, kebiasaan, bacaan, dan catatan dalam satu linimasa.
- **Pembeda .kala:** *kala* berarti waktu. Semua aktivitas tampil dalam satu **Linimasa** kronologis per tanggal, bukan hanya terpisah per modul.
- **Arah Desain Terpilih:** Opsi A — *Kertas & Waktu* (`#FAF7F2`, `#23213A`, `#4F46A5`, pastel lembut PRD, Plus Jakarta Sans + JetBrains Mono, maskot jam pasir **Kal** custom SVG, mode gelap arang hangat `#151412`).

## 2. Arsitektur Produksi

- **Frontend PWA:** React 19, Vite, TypeScript, Tailwind CSS v4, `vite-plugin-pwa` (Workbox), Dexie (IndexedDB offline-first), TanStack Query, Motion.
- **Backend API (`/api/v1/*`):** Hono on Vercel Functions (Fluid Compute Node.js, region `sin1`), Argon2id, httpOnly session cookies, CSRF origin guard, Vercel Custom Metrics.
- **Database:** Neon Lakebase Postgres (`aws-ap-southeast-1`) + Prisma ORM (`@prisma/adapter-pg` + `attachDatabasePool`).

## 3. Modul Terimplementasi (P0 + P1)

- Autentikasi email & kata sandi (Argon2id) + Mode Pratinjau lokal
- Beranda responsif (Desktop 2 kolom & Mobile Bento Ringkasanmu) + Linimasa kronologis
- Catat Cepat (modal desktop + bottom sheet mobile, 7 jenis data, tombol Urungkan 5 detik)
- Keuangan (CRUD transaksi, kategori custom, anggaran bulanan 80%/100%, filter bulan/kategori, ekspor CSV)
- Kesehatan / Olahraga (sesi, durasi, jarak, target mingguan Senin–Minggu, grafik menit mingguan)
- Kalender bulanan (mulai Senin, titik aktivitas per modul) & Agenda
- Catatan (label warna, sematkan, arsip, pencarian offline, autosave)
- Kebiasaan (checklist unik per tanggal, streak aman hari nonaktif, kalender konsistensi 28 hari)
- Buku (progres persen akurat, clamp halaman, riwayat baca per tanggal)
- Informasi penting terenkripsi di perangkat (Web Crypto API PBKDF2 + AES-256-GCM)
- Notifikasi & pengingat in-app (anggaran, agenda, kebiasaan) + opt-in pengingat browser
- Mode gelap & pintasan keyboard (`Ctrl+K` Command Palette, `N` Catat Cepat)
- PWA installable + offline-first IndexedDB outbox sync (`mutationId` idempoten + salinan konflik catatan)
