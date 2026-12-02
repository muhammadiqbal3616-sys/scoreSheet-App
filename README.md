# 📋 IBASI — FIBA Basketball Scoresheet (Web & Mobile)

Aplikasi **Scoresheet Bola Basket** multiplatform (**Website** dan **Mobile App**) mengacu pada standar resmi **FIBA Official Basketball Rules — Appendix B (The Scoresheet)**, dengan fokus MVP pada format **Reguler 5x5** untuk penggunaan *live* selama pertandingan dan ekspor **PDF siap cetak (A4 Portrait)**.

---

## 📂 Struktur Direktori
- `web/`: Aplikasi **Website** (Vite + React + TypeScript + Tailwind CSS + Supabase).
- `shared/`: Model data, konstanta FIBA, dan engine pencatatan skor yang dipakai bersama oleh Web & Mobile.
- `docs/`:
  - `fiba-scoresheet-rules.md`: Ringkasan resmi aturan & pengkodean FIBA 5x5.
  - `supabase-schema.sql`: Skema tabel `matches` dan kebijakan RLS untuk Supabase.
- `mobile/`: Aplikasi **Mobile Companion PWA** (Vite + React + TypeScript + Tailwind CSS) — alat bantu input cepat berbasis gesture *hold-and-drag* radial wheel yang tersinkron real-time ke Website via kode pertandingan 6 karakter.
- `AGENTS.md`: Konteks arsitektur & panduan kerja untuk AI Agent.

---

## 🚀 Cara Menjalankan Web MVP

```bash
cd web
npm install
npm run dev
```

Buka URL yang tampil (default `http://localhost:5173`).

## 📱 Cara Menjalankan Mobile Companion (Alat Bantu HP)

```bash
cd mobile
npm install
npm run dev
```

Buka URL jaringan lokal (default `http://<IP-Laptop>:5174`) dari browser HP Android/iOS (bisa *Add to Home Screen* agar tampil fullscreen seperti aplikasi native).

1. Pastikan `mobile/.env` berisi `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` yang sama dengan `web/.env`.
2. Di Website (laptop), klik tombol **Kode HP** (6 karakter, misal `K7M4P2`) di navbar atas.
3. Masukkan kode tersebut di aplikasi HP → tombol input cepat langsung aktif dan tersinkron real-time.

---

### Konfigurasi Supabase (Online-First Cloud Sync)
1. Buka **Supabase Dashboard → SQL Editor**, lalu jalankan isi file `docs/supabase-schema.sql`.
2. Salin `web/.env.example` menjadi `web/.env`.
3. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari **Project Settings → API** di Supabase.
4. Restart `npm run dev`. (Tanpa `.env`, aplikasi tetap berjalan penuh dengan autosave lokal di browser.)
