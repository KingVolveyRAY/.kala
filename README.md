<div align="center">
  <img src="assets/showcase/kala-hero-banner.svg" alt=".kala — Uang, gerak, kebiasaan, bacaan, dan catatan dalam satu linimasa" width="100%" />

  <br />
  <br />

  <p>
    <a href="https://kala-sigma-livid.vercel.app">
      <img src="https://img.shields.io/badge/Live_Demo-.kala_PWA-4F46A5?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo on Vercel" />
    </a>
    <a href="https://raw.githubusercontent.com/KingVolveyRAY/.kala/main/assets/showcase/kala-intro-promo.mp4">
      <img src="https://img.shields.io/badge/Download_Promo_Video-HD_1080p_MP4-2E7D4B?style=for-the-badge&logo=youtube&logoColor=white" alt="Download Motion Promo MP4" />
    </a>
    <a href="docs/PRD.md">
      <img src="https://img.shields.io/badge/PRD-v1.0_Spec-C95432?style=for-the-badge&logo=readthedocs&logoColor=white" alt="PRD v1.0" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React_19-23213A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript_5-23213A?style=flat-square&logo=typescript&logoColor=3178C6" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite_PWA-23213A?style=flat-square&logo=vite&logoColor=BD34FE" alt="Vite PWA" />
    <img src="https://img.shields.io/badge/Three.js_3D-23213A?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js" />
    <img src="https://img.shields.io/badge/GSAP_+_Lenis-23213A?style=flat-square&logo=greensock&logoColor=88CE02" alt="GSAP and Lenis" />
    <img src="https://img.shields.io/badge/Tailwind_CSS_v4-23213A?style=flat-square&logo=tailwindcss&logoColor=06B6D4" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Hono_API-23213A?style=flat-square&logo=hono&logoColor=E36002" alt="Hono" />
    <img src="https://img.shields.io/badge/Neon_Postgres-23213A?style=flat-square&logo=postgresql&logoColor=00E599" alt="Neon Postgres" />
    <img src="https://img.shields.io/badge/Prisma_ORM-23213A?style=flat-square&logo=prisma&logoColor=white" alt="Prisma" />
    <img src="https://img.shields.io/badge/Vercel_Fluid-23213A?style=flat-square&logo=vercel&logoColor=white" alt="Vercel" />
  </p>

  <p>
    <strong>.kala</strong> adalah Progressive Web App (PWA) dashboard pribadi <em>offline-first</em> untuk mencatat <strong>keuangan, olahraga, kebiasaan, bacaan, agenda, catatan, dan informasi penting terenkripsi</strong> dalam satu <strong>Linimasa</strong> kronologis per tanggal.
  </p>
</div>

---

## Motion Showcase

<div align="center">
  <img src="assets/showcase/kala-showcase.gif" alt=".kala Motion Graphics Preview" width="92%" />
  <br />
  <sub>
    <strong>Video Perkenalan HD 1080p (dengan audio Lo-Fi + Studio SFX):</strong>
    <a href="https://raw.githubusercontent.com/KingVolveyRAY/.kala/main/assets/showcase/kala-intro-promo.mp4">Unduh Langsung MP4 (1-Tap)</a> ·
    <a href="https://kala-sigma-livid.vercel.app">Buka Aplikasi Live</a>
  </sub>
</div>

---

## Cuplikan Antarmuka & Maskot 3D Kal

<table>
  <tr>
    <td width="50%" align="center">
      <strong>Beranda Desktop · Mode Terang (Kertas &amp; Waktu)</strong><br /><br />
      <img src="assets/showcase/desktop-light.png" alt="Desktop Light Dashboard" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Beranda Desktop · Mode Gelap (Arang Hangat)</strong><br /><br />
      <img src="assets/showcase/desktop-dark.png" alt="Desktop Dark Dashboard" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Maskot 3D Interaktif "Kal" (Three.js Prosedural)</strong><br /><br />
      <img src="assets/showcase/login-3d-kal.png" alt="Login Page with Procedural Three.js 3D Kal Mascot" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Mobile PWA (Android Standalone · 390px)</strong><br /><br />
      <img src="assets/showcase/mobile-light.png" alt="Mobile PWA Bento Dashboard" width="48%" />
    </td>
  </tr>
</table>

---

## Mengapa .kala Berbeda

| Pilar | Detail Implementasi |
| :--- | :--- |
| **Satu Linimasa Per Tanggal** | *Kala* berarti waktu. Pengeluaran, sesi olahraga, progres bacaan, centang kebiasaan, agenda, dan catatan berkumpul di rel kronologis berstempel jam monospace. |
| **Maskot 3D Kal (Three.js)** | Dibangun 100% prosedural dalam WebGL (`LatheGeometry` kaca borosilikat transmissive, 26 partikel pasir `InstancedMesh` mengalir, mata ekspresif yang mengikuti kursor & berkedip otomatis, serta reaksi selebrasi saat selesai mencatat). |
| **Karakter & Ikon Hidup** | Setiap navigasi dan kartu ringkasan memiliki karakter SVG buatan tangan dengan *idle breathing*, kedipan mata organik, koin melayang, detak jantung, dan *micro-interactions* pegas. |
| **Smooth Scroll & Motion 60–120 FPS** | Arsitektur animasi terpisah bersih: **Lenis** (`autoRaf: false` di `gsap.ticker`) untuk smooth scroll, **GSAP + ScrollTrigger** untuk *word-by-word title reveal*, dan **Motion** untuk transisi UI — ramah `prefers-reduced-motion`. |
| **Catat Cepat ≤ 10 Detik** | Modal desktop & bottom sheet mobile (pintasan `N`) untuk 7 jenis data, mengingat jenis terakhir dipakai, tersimpan seketika ke IndexedDB dengan tombol **Urungkan (5 detik)**. |
| **100% Offline-First & Sinkron Idempoten** | Data ditulis langsung ke **Dexie (IndexedDB)** → antrean `outbox` ber-`mutationId` → sinkron dua arah ke **Neon Postgres** saat online tanpa duplikat, lengkap dengan salinan konflik khusus untuk Catatan. |
| **Brankas Informasi Penting (E2EE)** | Enkripsi ujung-ke-ujung di perangkat via **Web Crypto API (PBKDF2-SHA256 + AES-256-GCM)**. Server hanya menerima `ciphertext`, `iv`, dan `salt`. |

---

## Fitur Lengkap (P0 + P1)

- **Autentikasi & Mode Pratinjau:** Daftar/masuk (Argon2id + cookie `httpOnly`, `Secure`, `SameSite=Lax`, CSRF origin guard, rate limit) atau coba langsung lewat Mode Pratinjau lokal yang bersih otomatis saat mendaftar.
- **Keuangan:** Transaksi bilangan bulat rupiah (`Rp45.000`), kategori bawaan & buatan sendiri, anggaran bulanan dengan peringatan **80%** dan **100%**, filter bulan/kategori, serta ekspor **CSV**.
- **Kesehatan (Olahraga):** Catat sesi, durasi, jarak km, target mingguan (**Senin–Minggu**), dan grafik menit harian.
- **Kalender & Agenda:** Kalender bulanan mulai Senin dengan titik penanda warna per modul, agenda hari ini & mendatang, plus pengingat.
- **Catatan:** Label warna pastel, sematkan, arsip, pencarian instan offline, dan **simpan otomatis** saat mengetik.
- **Kebiasaan:** Checklist unik per tanggal, perhitungan **streak** yang mempertahankan hari nonaktif, dan kalender konsistensi **28 hari**.
- **Buku:** Rak bacaan (`ingin dibaca`, `sedang dibaca`, `selesai`), validasi halaman `<= totalPages`, progres persentase, dan riwayat baca per tanggal.
- **Modul Khusus Opsional (Privat & Tersembunyi Bawaan):** Dapat dipilih saat pendaftaran/pratinjau atau dinyalakan kapan saja lewat **Pengaturan**:
  - **Kalender Menstruasi (Perempuan):** Catat tanggal haid, intensitas aliran, gejala, mood, fase harian, dan prediksi siklus otomatis secara privat.
  - **Vitalitas & Latihan (Laki-laki):** Pantau skor energi harian, durasi tidur, target hidrasi 2L, fokus latihan kekuatan, Personal Record (PR), dan skor pemulihan otot.
- **Pintasan Keyboard & Notifikasi:** Command Palette **`Ctrl+K`**, Catat Cepat **`N`**, lonceng notifikasi in-app (anggaran, agenda, kebiasaan), dan opt-in pengingat browser.

---

## Arsitektur Sistem

```mermaid
flowchart LR
  subgraph Client["PWA Client (React 19 + Vite + Workbox)"]
    UI["UI & Three.js 3D Kal\nGSAP + Lenis + Motion"]
    Crypto["Web Crypto API\nPBKDF2 + AES-256-GCM"]
    IDB["Dexie IndexedDB\n12 Entities + Outbox"]
    UI --> IDB
    UI --> Crypto --> IDB
  end

  subgraph Edge["Vercel Fluid Compute (sin1)"]
    API["Hono REST API (/api/v1/*)\nArgon2id · Zod · Custom Metrics"]
    Sync["Idempotent Sync Engine\nmutationId · userId Isolation"]
    API --> Sync
  end

  subgraph DB["Neon Lakebase Postgres (aws-ap-southeast-1)"]
    PG[("PostgreSQL 18\nPrisma + @prisma/adapter-pg")]
  end

  IDB <-->|"POST /sync/push\nGET /sync/pull?cursor="| API
  Sync <-->|"Pooled Connection\nattachDatabasePool()"| PG
```

---

## Struktur Proyek

```text
.kala/
├── api/index.ts              # Entry Vercel Functions (Fluid Compute Node.js)
├── server/                   # Hono API (/api/v1/*), Argon2id auth, idempotent sync engine
├── shared/                   # Zod schemas & pure domain calculations (unit tested)
├── prisma/schema.prisma      # 15-table PostgreSQL schema (Neon)
├── src/
│   ├── components/           # KalMascot3D (Three.js), AliveIcons, SmoothScrollProvider, QuickRecordModal
│   ├── lib/                  # Dexie IndexedDB, offline sync engine, Web Crypto AES-GCM, CSV export
│   ├── pages/                # 11 lazy-loaded routes (Beranda .. Pengaturan & Masuk)
│   └── styles/               # 3-layer design tokens (Kertas & Waktu — Light & Dark)
├── promo-video/              # Remotion motion graphics intro project + beat-locked SFX cues
├── assets/showcase/          # Animated SVG banner, screenshots, GIF, and HD promo MP4
├── tests/                    # Vitest unit & Neon Postgres isolation/sync tests
└── docs/PRD.md               # Product Requirements Document v1.0
```

---

## Menjalankan Secara Lokal

```bash
# 1. Clone repository
git clone https://github.com/KingVolveyRAY/.kala.git
cd .kala

# 2. Salin konfigurasi environment dan isi koneksi Neon Postgres
cp .env.example .env

# 3. Pasang dependensi & sinkronkan skema Prisma ke Neon
npm install
npm run db:push

# 4. Jalankan API lokal (:3001) + Vite PWA (:5173)
npm run dev
```

### Pengujian & Build

```bash
npm run typecheck   # TypeScript strict check
npm test            # Unit tests + Neon Postgres idempotency & userId isolation tests
npm run build       # Prisma generate + Vite production build + Workbox Service Worker
```

---

## Contributors

<div align="center">
  <table>
    <tr>
      <td align="center">
        <a href="https://github.com/KingVolveyRAY">
          <img src="https://avatars.githubusercontent.com/u/186352284?v=4&s=160" width="96" height="96" alt="KingVolveyRAY" style="border-radius: 50%;" />
          <br />
          <sub><b>Muhammad Rayhan Ramadhan</b></sub>
        </a>
        <br />
        <sub><a href="https://github.com/KingVolveyRAY">@KingVolveyRAY</a> · Creator &amp; Maintainer</sub>
      </td>
    </tr>
  </table>

  <p>
    <a href="https://github.com/KingVolveyRAY/.kala/graphs/contributors">
      <img src="https://img.shields.io/github/contributors/KingVolveyRAY/.kala?style=flat-square&color=4F46A5&labelColor=23213A" alt="GitHub Contributors" />
    </a>
    <a href="https://github.com/KingVolveyRAY/.kala/commits/main">
      <img src="https://img.shields.io/github/last-commit/KingVolveyRAY/.kala?style=flat-square&color=2E7D4B&labelColor=23213A" alt="Last Commit" />
    </a>
  </p>
</div>

---

<div align="center">
  <sub>Dibuat oleh <strong>Muhammad Rayhan Ramadhan (<a href="https://github.com/KingVolveyRAY">@KingVolveyRAY</a>)</strong> · <a href="https://kala-sigma-livid.vercel.app">kala-sigma-livid.vercel.app</a></sub>
</div>
