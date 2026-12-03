# Pertanyaan untuk Tim: Tema B + F (Portal Sekolah & Lintas Peran)

Tindak lanjut **Kompilasi Hasil Usability Testing MBG Digital** (Des 2026). Semua butir di bawah
**sudah dikerjakan dengan pilihan sementara (default)**. Pertanyaan disusun seolah butirnya masih
ditahan: kalau jawaban tim berbeda, perubahannya umumnya kecil dan lokasinya sudah dicatat.

Format tiap butir: **Pertanyaan** · *Default sekarang* · Lokasi perubahan.

---

## A. Keterlambatan & waktu penerimaan

1. **Berapa jadwal acuan jam makanan tiba di tiap sekolah, dan siapa yang menetapkannya?**
   *Default: diatur Dinas per sekolah untuk makan pagi & siang (contoh 07:00 dan 10:00), beserta zona
   waktu sekolah. Sekolah hanya melihat (read-only). Kalau jadwal belum diatur, keterlambatan
   dihitung dari jam kirim SPPG (perilaku lama).* Lokasi: Dinas → Pengelolaan → Registrasi Sekolah.

2. **Apa definisi resmi "tepat waktu" dan "terlambat"?**
   *Default: selisih jam tiba dengan jadwal. Sampai +15 menit = tepat waktu; 15–30 menit = terlambat
   ringan; > 30 menit = terlambat berat. Tiba lebih awal = tepat waktu.* Lokasi:
   `src/lib/ketepatan-waktu.ts` (2 konstanta). Pertanyaan lanjutan: apakah tiba **terlalu awal** juga
   perlu ditandai, misalnya karena makanan menunggu terlalu lama?

3. **Apakah satu jadwal per waktu makan cukup, atau jadwalnya berbeda per hari/sesi?**
   Transkrip menyebut jam terima bervariasi antarsekolah/sesi (10.00, 12.00, 13.30).
   *Default: satu jadwal per waktu makan per sekolah, berlaku setiap hari.*

## B. Rekonsiliasi porsi

4. **Apakah aturan rekonsiliasi berikut sudah tepat?** Satuan **porsi**; setiap porsi yang dikirim SPPG
   masuk tepat satu kategori: layak + tidak layak + tidak diterima = dikirim.
   *Default: isian yang tidak konsisten (diterima > dikirim, atau layak + tidak layak ≠ diterima)
   ditolak dan harus dibetulkan sebelum disimpan.* Lokasi: `src/lib/rekonsiliasi.ts`.

5. **Apakah selisih porsi (ada yang tidak diterima atau tidak layak) otomatis membuat distribusi
   "Bermasalah" dan masuk triangulasi?**
   *Default: ya, berapa pun selisihnya. Catatan temuan ditulis otomatis.* Pertanyaan lanjutan: perlu
   ambang toleransi (mis. selisih ≤ 1% belum dianggap bermasalah)?

## C. Status & koreksi data

6. **Apakah kamus status berikut sudah sesuai rumusan penelitian?** (`src/lib/status.ts`, tampil di
   semua portal lewat tombol "?" di samping status)
   - *Distribusi:* Menunggu konfirmasi sekolah (proses) → Diterima sesuai / Bermasalah (hasil).
   - *Pengaduan:* Diterima → Diverifikasi → Ditindaklanjuti → Selesai, atau ditutup Tidak terbukti.
     Penutupan "tidak terbukti" wajib disertai alasan.
   - *Flag triangulasi:* Terbuka → Ditindaklanjuti → Selesai.
   - *Koreksi:* Menunggu verifikasi → Disetujui / Ditolak.

7. **Siapa yang berwenang memverifikasi koreksi data penerimaan?**
   *Default: Dinas/Admin. Sekolah mengajukan koreksi beserta alasan. Data awal tidak berubah sampai
   disetujui, dan tetap tersimpan sebagai jejak audit setelahnya.* Yang bisa dikoreksi: waktu tiba,
   porsi diterima (umum/khusus), jumlah layak/tidak layak. Checklist BGN **tidak** bisa dikoreksi.
   Pertanyaan lanjutan: apakah checklist BGN perlu bisa dikoreksi juga, dan apakah koreksi perlu
   batas waktu (mis. maks. 3 hari setelah penerimaan)?

8. **Apakah statistik "% laporan diselesaikan" ikut menghitung pengaduan yang ditutup "tidak
   terbukti"?** *Default: ya (keduanya tertutup).* Lokasi: `src/app/api/dinas/analitik/route.ts`.

## D. Jenjang & registrasi

9. **Data jenjang tiap sekolah diambil dari mana (Dapodik/registrasi resmi), dan siapa yang
   memasukkannya?** *Default: Dinas memilih jenjang terdaftar (bisa lebih dari satu untuk yayasan)
   plus satu jenjang utama. Sekolah hanya melihat.*

10. **Untuk sekolah multi-jenjang, apakah satu menu memang ditujukan untuk satu jenjang?**
    *Default: ya. SPPG memilih jenjang sasaran dari jenjang terdaftar saat mengunggah menu, dan evaluasi
    gizi BGN mengikuti jenjang itu. Kalau menu yang sama dibagikan ke dua jenjang, SPPG mengunggah dua
    kali.*

## E. Refleksi mingguan

11. **Apakah label dimensi refleksi sudah konsisten dengan kerangka indikator penelitian?** Teks butir
    tidak diubah; yang ditambahkan hanya pengelompokan tampilan:
    - Kendala: *Sumber daya & sarana* (SDM, ruang simpan), *Ketepatan waktu* (keterlambatan SPPG),
      *Kebersihan & limbah*, *Lainnya*.
    - Persepsi: *Dampak pada pembelajaran* (kehadiran, nilai akademik, semangat belajar), *Gizi &
      karakter*. Lokasi: `src/lib/refleksi-mingguan.ts`.

12. **Butir "Keterlambatan makanan oleh SPPG" (jawaban: sudah/belum diselesaikan) — dipertahankan,
    diubah, atau dihapus?** Pakar menilai butir ini mencampur persepsi dengan fakta.
    *Default: butir tetap ada (verbatim), dan di sampingnya ditampilkan fakta minggu itu dari
    pencatatan harian (mis. "1 dari 5 pengiriman tercatat terlambat").*

13. **Penggabungan butir yang mirip** (pakar: kurangi jumlah pertanyaan tanpa menghilangkan makna):
    butir mana yang boleh digabung? Mohon pemetaan butir lama → baru dari tim peneliti. *Default:
    belum ada butir yang digabung.*

## F. Lain-lain

14. **Anak yang tidak ikut program:** apakah sekolah boleh melihat nama + kelas (perlu untuk
    pembagian di kelas)? *Default: ya untuk sekolah; SPPG hanya melihat jumlah.*

15. **Beban pengisian harian:** apakah durasi pengisian form penerimaan operator perlu diukur di uji
    coba berikutnya? Pakar menyarankan diuji, bukan diasumsikan. *Default: belum diukur. Form sudah
    dilengkapi draf otomatis agar bisa dilanjutkan.*

16. **Uji beban di lingkungan produksi:** berapa target jumlah pengguna serentak, dan bolehkah uji
    dijalankan ke salinan database Supabase? Hasil uji lokal: `docs/uji-beban.md`.
