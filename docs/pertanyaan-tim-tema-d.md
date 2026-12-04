# Pertanyaan Lanjutan untuk Tim: Tema D (Portal SPPG)

Ini tindak lanjut dari jawaban tim di `RESPON_PERTANYAAN_ALDIAN.docx` (Des 2026). Semua butir di
bawah **sudah dikerjakan dengan pilihan sementara (default)**. Kalau tim memilih lain, perubahannya
umumnya kecil, dan lokasinya sudah dicatat di tiap butir.

Format tiap butir: **Pertanyaan** · *Default sekarang* · Lokasi perubahan.

Sudah sesuai jawaban tim, jadi tidak ditanyakan lagi:

- Bank menu dimiliki tiap SPPG dan riwayatnya tercatat.
- Ahli gizi bagian dari SPPG, jadi tidak ada akun baru.
- Persetujuan cukup sekali per item, dengan 5 status dan kolom alasan.
- Tracking 6 tahap plus info perubahan menu.
- Menu di luar bank mengikuti alur yang sama.
- Zona waktu otomatis dan dikunci.
- Foto referensi wajib.
- Foto harian opsional, maksimal 300 KB.
- 1 sekolah dilayani 1 SPPG.

---

## A. Bank menu & ahli gizi

1. **Format bank menu default yang akan dilampirkan tim seperti apa?**
   *Default: belum ada impor. Seed memuat 3 contoh menu yang sudah disetujui.*

   Usulan format Excel, satu baris per item:

   - Nama Menu
   - Waktu (Pagi/Siang)
   - Jenjang (opsional)
   - No. item
   - Nama item
   - Sumber gizi (karbohidrat/energi/lemak/protein)
   - Energi (kkal)
   - Karbohidrat (g)
   - Lemak (g)
   - Protein hewani (g)
   - Protein nabati (g)
   - Pangan lokal (Ya/Tidak)

   Foto referensi diunggah terpisah oleh SPPG. Setelah formatnya pasti, impor bisa dibuat. Lokasi:
   `prisma/seed.ts` atau endpoint impor baru.

2. **Apakah bank menu default dari tim langsung berstatus "Disetujui", atau tetap harus diverifikasi
   ahli gizi tiap SPPG?** *Default yang diusulkan: langsung Disetujui, karena sudah disusun tim ahli.*

3. **Verifikasi ahli gizi memakai PIN 6 digit di akun SPPG ("Mode Ahli Gizi"). Cukup, atau ahli gizi
   perlu akun sendiri nanti?** *Default: PIN.* Setelah 5 kali salah, PIN terkunci 15 menit. Reset
   dilakukan oleh Dinas. Lokasi: `src/lib/ahli-gizi-server.ts`.

4. **Bolehkah SPPG menghapus menu yang sudah Ditolak?** *Default: tidak.* Hanya Draft yang belum
   pernah dipakai yang bisa dihapus. Menu yang Ditolak tetap tersimpan sebagai jejak, dan masih bisa
   diperbaiki lalu diajukan ulang. Lokasi: `api/sppg/bank-menu/[id]/route.ts`.

## B. Menu di luar bank & substitusi

5. **Menu di luar bank: kirim dulu lalu diverifikasi, atau harus disetujui sebelum dikirim?**
   *Default: boleh dikirim.* Menu itu otomatis menjadi usulan bank menu (Menunggu verifikasi). Ke
   orang tua dan sekolah, menu ditandai "belum diverifikasi ahli gizi". Setelah disetujui, tandanya
   berubah menjadi "Diverifikasi ahli gizi". Lokasi: `bacaFormMenuHarian` di
   `src/lib/menu-harian-server.ts`.

6. **Daftar alasan substitusi sudah tepat?** *Default:*
   - Stok bahan tidak tersedia
   - Kualitas bahan tidak layak
   - Harga/pasokan berubah
   - Kondisi darurat
   - Penyesuaian kebutuhan khusus
   - Lainnya (wajib keterangan)

   Lokasi: `OPSI_ALASAN_SUBSTITUSI` di `src/lib/bank-menu.ts`.

7. **Kapan sebuah menu dihitung sebagai substitusi?** *Default: menu aktual berbeda dari rencana di
   tanggal dan waktu makan yang sama.* Dua menu dianggap berbeda kalau bank menu-nya berbeda **dan**
   susunan itemnya berbeda. Mengganti versi bank menu yang isinya sama tidak dihitung substitusi.
   Kalau tidak ada rencana, menu tidak dihitung substitusi.

8. **Rencana bulanan per jenjang atau satu untuk semua?** *Default: bisa keduanya.* Rencana khusus
   jenjang (SD/SMP/SMA) dipakai lebih dulu daripada rencana "Semua jenjang".

## C. Tracking

9. **Siapa yang mencatat tahap "Disiapkan", "Pemeriksaan & pengemasan", dan "Dalam perjalanan"?**
   *Default: SPPG, dengan tombol per tahap di Riwayat.* Tahap dicatat berurutan dan waktunya
   otomatis. "Dalam perjalanan" juga otomatis selesai ketika sekolah mencatat penerimaan.

10. **"Dibagikan kepada anak" dicatat oleh siapa?** *Default: sekolah*, lewat tombol "Sudah
    dibagikan ke anak" setelah penerimaan dicatat.

11. **Kalau tahap 2–4 tidak dicatat SPPG, perlu pengingat/flag?** *Default: tidak.* Tahap yang
    kosong ditampilkan sebagai "Menunggu". Flag kepatuhan dibahas di Tema E.

## D. Ditunda sesuai jawaban tim

- Nilai gizi otomatis dari TKPI. Untuk sementara, ahli gizi mengisi manual.
- Daftar sekolah resmi dari Dinas Pendidikan.
