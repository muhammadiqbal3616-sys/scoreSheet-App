# IBASI — AI Agent Context & Rules

## 📌 Gambaran Proyek
**IBASI** adalah proyek pengembangan aplikasi **Scoresheet** yang tersedia dalam dua platform utama:
1. **Website (`web/`)**: Panel manajemen, pencatatan skor, tampilan papan skor/rekap, serta ekspor laporan (PDF/Excel).
2. **Mobile App (`mobile/`)**: Aplikasi mobile (Android/iOS) untuk pencatatan skor langsung secara cepat, intuitif, dan ergonomis.

## 🏗️ Struktur Workspace
- `web/`: Aplikasi Web Scoresheet.
- `mobile/`: Aplikasi Mobile Scoresheet.
- `shared/`: Model data, logika perhitungan skor, konstanta, dan aset bersama agar konsisten antara Web dan Mobile.
- `docs/`: Dokumentasi kebutuhan (PRD), aturan main/penilaian, dan rancangan arsitektur.

## ⚙️ Prinsip Pengembangan
1. **Single Source of Truth**: Skema data dan logika perhitungan skor diusahakan sinkron antara versi Web dan Mobile.
2. **Kecepatan & Akurasi Input**: UI scoresheet harus meminimalkan kesalahan ketik/tap, menyediakan fitur *undo/redo*, serta penyimpanan aman (autosave / offline-ready jika diperlukan).
3. **Auto-Update Memori**: Setiap perubahan arsitektur, pemilihan tech stack (misal Next.js/React/Vite untuk Web; Flutter/React Native/Expo/Capacitor untuk Mobile), atau penambahan fitur utama WAJIB dicatat di file `AGENTS.md` ini.

## 📝 Log Arsitektur & Tech Stack
- **Cabang Olahraga & Fokus MVP**: Bola Basket Reguler (5x5) mengacu pada standar **FIBA Official Basketball Rules — Appendix B (The Scoresheet)** ([docs/fiba-scoresheet-rules.md](docs/fiba-scoresheet-rules.md)). Format 3x3 menyusul di fase berikutnya.
- **Web (`web/`)**: Vite + React + TypeScript + Tailwind CSS. Online-first dengan integrasi **Supabase** (`@supabase/supabase-js`) untuk penyimpanan & daftar pertandingan online, plus autosave lokal sebagai pengaman saat live match.
- **Shared (`shared/`)**: Tipe data TypeScript, konstanta FIBA (warna tinta per kuarter, batas foul/timeout, kode foul), dan *pure reducer/engine* pencatatan skor (termasuk undo/redo, perhitungan running score, team fouls, penutupan kuarter & akhir pertandingan) agar siap dipakai ulang oleh `mobile/`.
- **Output Utama**: Rendering lembar FIBA Scoresheet A4 Portrait presisi tinggi siap cetak (**Print / Export PDF** langsung dari browser dengan kualitas vektor).
- **Aturan Nomor Punggung**: Bebas (`00`, `0–99`) dengan nilai default `4–15` mengikuti cetakan template.
- **Mobile (`mobile/`)**: Mobile Web / PWA Companion (Vite + React + TypeScript + Tailwind CSS) sebagai alat bantu input cepat saat pertandingan berlangsung. Terhubung ke `web/` menggunakan **Kode Pertandingan 6 karakter (`joinCode`)** melalui **Supabase Realtime Broadcast** (+ fallback `BroadcastChannel` lokal). Fitur utama: UI minimalis mobile-first dengan 6 baris log real-time + status sync, pemilih Tim A/B, tombol cepat `TO` (Timeout) & `IN` (Masuk Lapangan), tombol skor (`+1`, `+2`, `+3`) & fouls (`P`, `P1`, `P2`, `P3`, `T1`, `C1`) dengan mekanik **Hold & Drag Radial Quick-Select** (gaya radial wheel PUBG dengan dead zone batal & haptic feedback), tombol `Undo` 1-tap, serta Screen Wake Lock.
