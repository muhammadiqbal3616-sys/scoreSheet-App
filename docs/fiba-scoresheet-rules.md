# Panduan Resmi & Pengkodean FIBA Basketball Scoresheet (Reguler 5x5)

Dokumen ini merangkum aturan pengisian dan pengkodean **FIBA Official Basketball Rules — Appendix B (The Scoresheet)** yang diselaraskan dengan template FIBA Scoresheet Reguler yang digunakan pada proyek **IBASI**.

---

## 1. Aturan Warna Tinta (Pen Color Protocol)
Penggunaan 2 warna tinta wajib untuk membedakan kronologi kejadian di setiap kuarter/babak:

| Periode | Warna Tinta | Keterangan |
|---|---|---|
| Administrasi / Pra-pertandingan | **Biru / Hitam** | Info pertandingan, nama pemain, nomor lisensi, nomor punggung, nama pelatih & ofisial |
| **Period 1 (Q1)** | **Merah** | Lingkaran starter `Ⓧ`, skor, foul, team foul, timeout, garis tutup Q1 |
| **Period 2 (Q2)** | **Biru / Hitam** | Pemain masuk `x`, skor, foul, team foul, timeout, garis tutup Q2 |
| **Period 3 (Q3)** | **Merah** | Pemain masuk `x`, skor, foul, team foul, timeout, garis tutup Q3 |
| **Period 4 (Q4)** | **Biru / Hitam** | Pemain masuk `x`, skor, foul, team foul, timeout, garis tutup Q4 |
| **Extra Periods (Overtime)** | **Biru / Hitam** | Melanjutkan warna babak kedua (Q4), atau kontras bila diperlukan |

---

## 2. Bagian Header & Administrasi Pertandingan
- **Team A** (kiri / tim tuan rumah / disebut pertama) dan **Team B** (kanan / tim tamu).
- **Competition**, **Date**, **Time**, **Game No.**, **Place**.
- **Referee** (Crew Chief), **Umpire 1**, **Umpire 2**.
- **Table Officials** (bawah kiri): `Scorekeeper`, `Assistant Scorekeeper`, `Timekeeper`, `24" operator`.
- **Captain's signature in case of protest**: Hanya diisi jika ada protes resmi kapten tim.

---

## 3. Roster Pemain & Kolom "Player in"
- Maksimal **12 pemain** per tim.
- Kolom: `Licence no.`, `Players` (Kapten tim ditandai dengan `(CAP)` di belakang nama), `No.` (nomor punggung), `Player in`, `Fouls` (5 kotak: 1, 2, 3, 4, 5).
- **Starting Five (`Player in`)**:
  - Sebelum pertandingan, 5 pemain starter ditandai dengan huruf **`x`** kecil.
  - Saat pertandingan dimulai (Q1), ke-5 tanda `x` tersebut **dilingkari dengan tinta merah** (`Ⓧ`).
- **Pemain Cadangan (`Player in`)**:
  - Saat pemain cadangan pertama kali masuk ke lapangan, tulis tanda **`x`** (tanpa lingkaran) dengan **warna tinta sesuai kuarter saat ia masuk**.
  - Pemain yang tidak pernah masuk tidak perlu ditandai; di akhir pertandingan, kotak kosong boleh dibiarkan atau dicoret sesuai penutupan.

---

## 4. Pengkodean Fouls (Pelanggaran)

### A. Foul Pemain (FIBA 2026 Appendix B.8 — Maksimal 5 Fouls = Foul Out)
Setiap pelanggaran dicatat di kotak foul pemain (1 s.d. 5) menggunakan warna tinta kuarter berjalan, diikuti **jumlah lemparan bebas (Free Throws)** yang diberikan jika ada (`1`, `2`, atau `3`).

**Aturan Lingkaran (B.8.3)**: Setiap foul yang dihitung menuju **Game Disqualification (`GD`)** wajib **dilingkari**.
**Equal Penalties Cancelled (B.8.5)**: Tambahkan huruf **`c`** kecil di samping kode foul.

| Kode | Jenis Pelanggaran | Dilingkari? | Masuk Team Fouls? | Keterangan |
|---|---|---|---|---|
| `P`, `P1`, `P2`, `P3` | **Personal Foul** | Tidak | Ya | Pelanggaran kontak biasa |
| `Ⓣ1` (Cat. 1) | **Technical Foul Cat. 1** | **Ya** | Ya | Dihitung menuju `GD` (2x `Ⓣ`, 2x `ⒻⓁ`, atau `Ⓣ`+`ⒻⓁ` = `GD`) |
| `T1` (Cat. 2) | **Technical Foul Cat. 2** | Tidak | Ya | Tidak dihitung menuju `GD` (delay of game, hang on ring, dll.) |
| `DI1`, `DI2`, `DI3` | **Disruptive Foul** | Tidak | Ya | Pelanggaran menghambat transisi/flow (FIBA 2026 Art. 37) |
| `ⒻⓁ1`, `ⒻⓁ2`, `ⒻⓁ3` | **Flagrant Foul** | **Ya** | Ya | Pelanggaran keras/berbahaya (FIBA 2026 Art. 38), dihitung ke `GD` |
| `D`, `D2` | **Disqualifying Foul** | Tidak | Ya | Diskualifikasi langsung |
| `F` | **Fighting** | Tidak | Tidak | Ditulis di semua sisa kotak foul saat meninggalkan bench pada perkelahian |
| `GD` | **Game Disqualification** | Tidak | — | Ditulis di kotak berikutnya (atau di luar kanan kolom 5 jika terjadi pada foul ke-5) |

### B. Garis Pembatas Akhir Q2 & Penutupan Sisa Kotak Foul (B.8.7)
- **Akhir Kuarter 2 (Half-time)**: Gambar **garis tebal biru (zigzag/step-line)** menyusuri batas antara kotak foul yang sudah terisi (Q1–Q2) dan kotak kosong pada seluruh baris pemain dan Head Coach.
- **Akhir Pertandingan**: Coret seluruh sisa kotak foul kosong dengan **1 garis horizontal tebal biru menyambung**.
- **Roster < 12 Pemain (B.3.3.3)**: Tarik garis horizontal di baris kosong pertama; jika pemain `< 11`, lanjutkan secara diagonal dari batas kolom Fouls hingga pojok kanan bawah.

### C. Foul Head Coach & Bench (3 Kotak Foul)
- **`Ⓒ1`**: Technical foul pribadi Head Coach (**dilingkari**, tidak masuk Team Fouls).
- **`Ⓑ1` / `Ⓑ2`**: Technical foul Bench / Assistant Coach / Pemain cadangan (**dilingkari**, tidak masuk Team Fouls).
- **`ⒷⒹ1` / `ⒷⒹ2`**: Technical foul Accompanying Delegation Member (**dilingkari**).
- **`D2`**: Disqualifying foul langsung terhadap Head Coach.
- **Batas Diskualifikasi (`GD`)**: **2x `Ⓒ`** ATAU total **3x kombinasi `Ⓑ`/`ⒷⒹ`/`Ⓒ`**.

### D. Head Coach's Challenge — HCC (B.13)
- Setiap tim memiliki 1 jatah **HCC** per pertandingan (2 kotak di bawah Team Fouls: `[Quarter]` dan `[Minute]`, misal `Q4 | 9`). Jika tidak digunakan hingga akhir pertandingan, kedua kotak dicoret **`=`**.

### C. Team Fouls (4 Kotak per Period)
- Setiap kuarter (Period 1, 2, 3, 4) memiliki **4 kotak**.
- Setiap foul pemain (P, T, U, D) menandai 1 kotak secara berurutan dengan tanda **`X`** besar (warna tinta sesuai kuarter).
- Setelah kotak ke-4 terisi, tim berada dalam status **Team Foul Penalty (Bonus)** — setiap foul berikutnya (non-offensive) berhadiah 2 free throw.
- **Overtime (Extra Periods)**: Tidak memiliki kotak terpisah; Team Fouls di Overtime **melanjutkan status dari Period 4**.
- **Penutupan**: Kotak Team Fouls yang tidak terpakai di akhir kuarter dicoret dengan **dua garis horizontal sejajar (`=`)**.

---

## 5. Time-Outs
- **First Half (Period 1 & 2)**: 2 kotak.
- **Second Half (Period 3 & 4)**: 3 kotak (Catatan FIBA: maksimal 2 time-out dalam 2 menit terakhir Q4).
- **Extra Periods (Overtime)**: 1 kotak per periode tambahan (template menyediakan 3 kotak).
- **Cara Penulisan**: Tulis **menit ke berapa** time-out diambil (misal `4`, `8`, `10` — dalam hitungan menit waktu pertandingan yang tersisa/berjalan sesuai konvensi pencatat, standar FIBA: menit yang sedang berjalan pada game clock, misal sisa 05:30 ditulis `5` atau `6`).
- **Tidak Terpakai**: Di akhir babak (setelah Q2 dan setelah Q4), kotak time-out yang tidak terpakai dicoret dengan **dua garis horizontal sejajar (`=`)**.

---

## 6. Running Score (Skor Berjalan: 1–160)
Terdiri dari 4 blok (1–40, 41–80, 81–120, 121–160), masing-masing untuk Team A dan Team B.

| Jenis Poin | Simbol pada Angka Skor | Penulisan Nomor Pemain |
|---|---|---|
| **Free Throw (1 Poin)** | Titik tebal/bulatan penuh (**`•`**) pada angka skor | Tulis nomor punggung pemain di sebelah angka |
| **Field Goal 2 Poin** | Garis miring diagonal (**`/`**) mencoret angka skor baru | Tulis nomor punggung pemain di sebelah angka |
| **Field Goal 3 Poin** | Garis miring diagonal (**`/`**) mencoret angka skor baru | Tulis nomor punggung pemain dan **lingkari nomor pemainnya (`◯`)** |

*Catatan*: Free throw yang **gagal (missed)** tidak dicatat sama sekali di Running Score.

### Penutupan Akhir Kuarter (Q1, Q2, Q3, Q4)
1. Buat **lingkaran tebal (`◯`)** mengelilingi angka skor terakhir masing-masing tim (dengan warna tinta kuarter tersebut).
2. Tarik **garis horizontal tebal** di bawah angka skor terakhir dan di bawah nomor pemain terakhir.
3. Pindahkan selisih/skor kuarter tersebut ke kotak **Scores Period ①/②/③/④** di kanan bawah (ingat: yang ditulis di kotak Period ①–④ adalah **skor yang dicetak pada kuarter itu saja**, bukan akumulasi!).

### Penutupan Akhir Pertandingan (End of Game)
1. Lingkari skor akhir kedua tim dengan lingkaran tebal.
2. Tarik **dua garis horizontal sejajar (`=`)** di bawah skor akhir dan nomor pemain terakhir.
3. Tarik **garis diagonal panjang** dari bawah skor akhir ke sudut bawah kolom Running Score yang tersisa untuk mencegah perubahan skor.
4. Coret semua kotak kosong (sisa kotak foul pemain/coach dengan garis horizontal tunggal, sisa team foul & timeout dengan `=`).
5. Isi **Final Score Team A & Team B** serta **Name of winning team**.
6. Tanda tangan ofisial meja dan wasit (Referee menandatangani terakhir untuk mengesahkan scoresheet).
