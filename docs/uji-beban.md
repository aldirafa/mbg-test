# Uji Beban MBG Digital (Tema F, UT Des 2026)

Tindak lanjut masukan pakar: *"Lakukan uji beban dan uji kinerja pada skenario akses serentak yang
realistis. Pantau waktu respons, kegagalan simpan/kirim..."*

## Cara menjalankan ulang

```bash
bun run build && bun run start          # build produksi, jangan pakai `bun run dev`
bun run uji-beban -- --base http://localhost:3000 --pengguna 200 --durasi 30
```

Skrip: [`scripts/uji-beban.mjs`](../scripts/uji-beban.mjs). Skrip login dengan akun seed lewat alur
Auth.js yang asli, lalu menjalankan 6 skenario. Tiap skenario dijalankan sejumlah `--pengguna` pengguna
virtual yang mengirim request terus-menerus tanpa jeda.

> ⚠️ Skenario "Suara Anak" **menulis data**. Jangan arahkan skrip ke database produksi/uji coba tanpa
> izin. Gunakan DB lokal atau salinan DB.

## Hasil (2 Des 2026)

**Lingkungan:** 1 proses `next start` di container 4 vCPU, Postgres 16 lokal di mesin yang sama, data
seed + hasil E2E. **Bukan** Vercel + Supabase: angka di bawah menggambarkan perilaku aplikasi, bukan
kapasitas infrastruktur produksi.

### 50 pengguna serentak, 15 detik per skenario

| Skenario | req/detik | p50 | p95 | p99 | Gagal |
|---|---|---|---|---|---|
| Ortu: beranda (menu hari ini) | 170 | 298 ms | 354 ms | 396 ms | 0% |
| Ortu: notifikasi (polling lonceng) | 243 | 204 ms | 245 ms | 269 ms | 0% |
| Sekolah: daftar distribusi | 236 | 211 ms | 249 ms | 260 ms | 0% |
| Dinas: statistik bulanan | 177 | 286 ms | 329 ms | 359 ms | 0% |
| Publik: transparansi | 499 | 97 ms | 131 ms | 150 ms | 0% |
| Suara Anak: kirim (tulis DB) | 475 | 104 ms | 136 ms | 151 ms | 0% |

### 200 pengguna serentak, 15 detik per skenario

| Skenario | req/detik | p50 | p95 | p99 | Gagal |
|---|---|---|---|---|---|
| Ortu: beranda (menu hari ini) | 216 | 940 ms | 1.064 ms | 1.073 ms | 0% |
| Ortu: notifikasi (polling lonceng) | 295 | 674 ms | 802 ms | 818 ms | 0% |
| Sekolah: daftar distribusi | 253 | 779 ms | 973 ms | 1.010 ms | 0% |
| Dinas: statistik bulanan | 185 | 1.142 ms | 1.278 ms | 1.302 ms | 0% |
| Publik: transparansi | 474 | 409 ms | 512 ms | 604 ms | 0% |
| Suara Anak: kirim (tulis DB) | 484 | 411 ms | 478 ms | 503 ms | 0% |

**Cara membaca:**
- **Tidak ada kegagalan** di 200 pengguna serentak.
- Throughput hampir sama di 50 dan 200 pengguna, sementara waktu respons naik kira-kira 4×. Artinya
  satu proses sudah jenuh CPU (antrean), bukan error.
- Skenario ini adalah beban **terus-menerus tanpa jeda**, jauh lebih berat dari pemakaian nyata.
  Contoh: 1.000 orang tua yang membuka portal bersamaan dengan polling lonceng tiap 60 detik hanya
  menghasilkan sekitar 17 req/detik.
- Di Vercel, fungsi serverless diskalakan horizontal, jadi batas jenuh 1 proses ini tidak berlaku
  langsung. Yang perlu dipantau di produksi adalah **koneksi database**.

## Temuan

1. **Diperbaiki: error 500 saat Suara Anak dikirim dobel.** Pada uji pertama, 0,65% kiriman Suara
   Anak gagal 500. Dua kiriman untuk anak yang sama (dobel tap / 2 perangkat) lolos cek "sudah
   mengisi" bersamaan, lalu ditolak constraint unik DB. Sekarang pelanggaran itu dijawab **409** dengan
   pesan "Kamu udah ngisi feedback…" (`src/app/api/anak/feedback/route.ts`). Setelah perbaikan: 0% gagal.
2. **Diperbaiki: konfirmasi penerimaan sekolah dobel.** Update status kini bersyarat "masih menunggu
   konfirmasi", sehingga dua kiriman bersamaan tidak saling menimpa. Yang kalah mendapat 409.
3. **Belum diperbaiki (di luar cakupan B+F): konfirmasi orang tua dobel.** `KonfirmasiOrangtua` tidak
   punya constraint unik per (distribusi, siswa). Dua klik bersamaan dari 2 perangkat bisa membuat 2
   baris, padahal job triangulasi menghitung jumlah baris. Usulan: tambah `@@unique([distribusiId,
   siswaId])` (perlu bersihkan duplikat lama dulu) dan ganti ke `upsert`.
4. **Pool koneksi DB di produksi.** Setiap fungsi serverless membuka koneksi Prisma sendiri. Pastikan
   `DATABASE_URL` memakai **Supabase pooler (port 6543, mode transaction) + `?pgbouncer=true`** agar
   lonjakan pengguna tidak menghabiskan slot koneksi Postgres.
5. **Pemborosan kecil yang sudah dirapikan:** `GET /api/sppg/pengaduan` sebelumnya memuat seluruh baris
   sekolah dan orang tua (termasuk no. WA ortu yang tidak ditampilkan). Sekarang hanya field yang
   dipakai dan dibatasi 100 terbaru.

## Tambahan Tema E: dashboard indikator (4 Des 2026)

Lingkungannya sama dengan uji di atas: 50 pengguna serentak, 10 detik per skenario, data seed + data
E2E (1–2 sekolah).

| Skenario | req/detik | p50 | p95 | p99 | Gagal |
|---|---|---|---|---|---|
| Dinas: indikator harian | 221 | 227 ms | 270 ms | 293 ms | 0% |
| Dinas: indikator bulanan | 209 | 241 ms | 292 ms | 320 ms | 0% |
| Dinas: capaian antarwilayah (setahun) | 240 | 212 ms | 237 ms | 245 ms | 0% |
| Dinas: kepatuhan sekolah | 219 | 225 ms | 333 ms | 410 ms | 0% |
| Publik: indikator bulanan | 349 | 144 ms | 183 ms | 204 ms | 0% |

**Catatan:** angka di atas didapat dengan data yang sangat sedikit, jadi belum mencerminkan beban
dengan data sungguhan. Indikator dihitung di aplikasi dari baris distribusi dalam periode yang
dipilih. Untuk skala kabupaten (ratusan sekolah × 20 hari layanan ≈ ribuan baris per bulan) cara ini
masih wajar. Untuk skala provinsi/nasional, tab antarwilayah "Setahun" perlu salah satu dari:
- agregasi di SQL (`GROUP BY`);
- tabel ringkasan harian;
- cache (misalnya `unstable_cache` 5–15 menit), terutama untuk halaman publik.

Usulan: uji ulang dengan data sintetis 500 sekolah × 1 tahun sebelum dipakai lintas kabupaten.

## Belum diuji

- Unggah foto berukuran besar serentak (bergantung kapasitas Supabase Storage).
- Uji di lingkungan Vercel + Supabase sungguhan. Perlu izin dan sebaiknya memakai project Supabase
  terpisah/salinan, karena skrip menulis data.
