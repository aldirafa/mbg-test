# Pertanyaan Lanjutan untuk Tim: Tema E (Dashboard Dinas)

Ini tindak lanjut dari jawaban tim di `RESPON_PERTANYAAN_ALDIAN.docx` (Des 2026). Semua butir di
bawah **sudah dikerjakan dengan pilihan sementara (default)**. Kalau tim memilih lain, perubahannya
umumnya kecil, dan lokasinya sudah dicatat di tiap butir.

Format tiap butir: **Pertanyaan** · *Default sekarang* · Lokasi perubahan.

Sudah sesuai jawaban tim, jadi tidak ditanyakan lagi:

- Dashboard 3 tab dengan indikator resmi beserta definisi, periode, satuan & sumber data.
- Batas konfirmasi ≤ 2 jam setelah perkiraan tiba; refleksi mingguan paling lambat Senin 12.00.
- Eskalasi: operator → kepala sekolah (> 24 jam) → Dinas (> 48 jam), dengan penanda status dan
  notifikasi.
- Alert insiden ke SPPG, Puskesmas, Dinkes, Disdik, BGN lewat WA & email, dengan 2 status:
  Laporan awal dan Terkonfirmasi.
- Impor Excel/CSV mengikuti Dapodik; data orang tua diverifikasi sekolah.
- Agregat per sekolah dan 3 tab indikator boleh tampil di halaman publik.

---

## A. Cara menghitung indikator

1. **Cakupan penerima manfaat: "penerima aktual" dan "target" diambil dari mana?**
   *Default: penerima aktual = rata-rata porsi diterima per hari layanan di tiap sekolah. Target =
   jumlah siswa yang diisi Dinas di data registrasi; kalau kosong, dipakai jumlah siswa yang
   terdaftar di sistem.* · `indikatorWilayah` di `src/lib/indikator-server.ts`
2. **Tepat waktu itu batasnya berapa menit?**
   *Default: ≤ 15 menit dari jadwal acuan sekolah. Aturan ini dari Tema B dan dihitung saat sekolah
   konfirmasi.* · `src/lib/ketepatan-waktu.ts`
3. **Penyelesaian pengaduan: apakah "Tidak terbukti" dihitung selesai?**
   *Default: ya. Yang dihitung selesai adalah status Selesai + Tidak terbukti.*
   · `STATUS_PENGADUAN_TERTUTUP` di `src/lib/status.ts`
4. **Substitusi menu dihitung per menu atau per komponen menu?**
   *Default: per menu (hari × waktu makan) yang berbeda dari rencana bulanan.* Per komponen bisa
   ditambahkan kalau perlu. · `hitungDasar`
5. **Tanggal acuan indikator: tanggal menu atau tanggal konfirmasi?**
   *Default: tanggal menu (hari makan).*
6. **Sekolah sasaran untuk "cakupan sekolah terlayani"?**
   *Default: semua sekolah terdaftar di sistem. Sekolah terlayani = sekolah yang punya ≥ 1
   penerimaan terkonfirmasi di periode itu.* Kalau ada daftar sekolah sasaran resmi per wilayah,
   kami perlu datanya.
7. **Wilayah sekolah yang belum diisi.**
   *Default: masuk kelompok "Belum diatur". Dinas bisa mengisinya di Pengelolaan → Lokasi/Wilayah
   Sekolah.*

## B. Kepatuhan & pengingat

8. **Kalau sekolah tidak punya jadwal tiba, perkiraan tiba diambil dari mana?**
   *Default: jam berangkat SPPG (tahap "Dalam perjalanan"); kalau tidak ada, jam kirim menu.*
   · `estimasiTiba` di `src/lib/kepatuhan.ts`
9. **Konfirmasi yang terlambat sampai kapan masih dipantau?**
   *Default: 14 hari terakhir. Data yang lebih lama tidak dikejar pengingat lagi.* · `JENDELA_HARI`
10. **Pengingat level 1 dikirim lewat apa?**
    *Default: notifikasi di aplikasi (lonceng) + email akun sekolah, kalau email aktif. Level 2 ke
    email/WA kepala sekolah. Level 3 ke akun Dinas.*
11. **Kalau kontak kepala sekolah belum diisi?**
    *Default: operator diingatkan ulang, dengan keterangan bahwa kontak kepala sekolah belum ada.
    Panel Kepatuhan Dinas menandai "Kontak kepsek kosong".*
12. **Pengingat dicek tiap jam. Perlu lebih cepat?**
    *Default: tiap jam (GitHub Actions). Pengingat bisa terlambat sampai ±1 jam dari batas.*

## C. Insiden

13. **Siapa yang berwenang mengonfirmasi insiden?**
    *Default: akun Dinas/Admin, saat memverifikasi pengaduan berjenis insiden. Tingkat keparahan
    wajib dipilih.*
14. **Definisi tingkat keparahan ringan/sedang/berat?**
    *Default: belum ada definisi baku. Usulan:*
    - *Ringan: keluhan tanpa gejala.*
    - *Sedang: gejala ringan, ditangani di sekolah/Puskesmas.*
    - *Berat: rawat inap, atau banyak anak terdampak.*

    Mohon definisi resminya supaya bisa ditampilkan di form.
15. **Daftar kontak instansi diisi siapa?**
    *Default: Dinas, lewat Pengelolaan → Kontak Instansi. Kontak tanpa kabupaten/kota menerima
    semua alert, misalnya BGN pusat.* Mohon daftar kontak awal untuk uji coba.
16. **WA belum aktif.**
    Alert WA baru terkirim setelah env WhatsApp diatur. Sementara itu, jejak alert mencatat
    "belum terkirim (kanal belum aktif)".

## D. Impor siswa

17. **NISN kosong.**
    *Default: pakai NIPD sebagai nomor induk. NISN yang diisi wajib 10 digit.*
18. **NISN sudah terdaftar di sekolah lain.**
    *Default: baris ditolak. Pindah sekolah diurus Dinas, tidak lewat impor.*
19. **Siswa yang tidak ada di file baru.**
    *Default: tidak dihapus. Impor hanya menambah/memperbarui.* Kalau perlu, bisa ditambah opsi
    "nonaktifkan siswa yang tidak ada di file".
20. **Kolom Dapodik lain (JK, tanggal lahir, NIK).**
    *Default: diabaikan, belum ada kebutuhan di sistem.* NIK sengaja tidak disimpan (data pribadi).

## E. Ditunda (sesuai jawaban tim)

- Akses dashboard berjenjang (kabupaten/provinsi/pusat) dan pembedaan operator vs manajemen.
- Kewenangan sanksi/penghentian SPPG. Halaman publik tidak menampilkan klaim sanksi.
- Kepemilikan platform & tata kelola data.
