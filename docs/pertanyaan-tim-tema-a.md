# Pertanyaan untuk Tim: Tema A (Portal Orang Tua)

Tindak lanjut **Kompilasi Hasil Usability Testing MBG Digital** (Des 2026), bagian Portal Orang Tua.

Semua butir di bawah **sudah dikerjakan dengan pilihan sementara (default)**, supaya uji coba bisa jalan
tanpa menunggu jawaban. Pertanyaan ini disusun seolah butirnya masih ditahan: kalau jawaban tim berbeda
dengan default, perubahannya umumnya kecil dan lokasinya sudah dicatat.

Format tiap butir: **Pertanyaan** · *Default sekarang* · Lokasi perubahan.

---

## A. Persetujuan & penggunaan data anak

1. **Apakah teks penjelasan penggunaan data anak sudah sesuai dengan protokol penelitian/etik?**
   Teks memuat: data apa yang ditampilkan, untuk apa digunakan, siapa yang dapat melihat, dan apa
   tugas orang tua.
   *Default: draf dari tim developer, orang tua wajib mencentang "sudah membaca" sebelum mengirim.*
   Lokasi: `src/lib/info-data-anak.ts`.

2. **Apakah arti pilihan "bersedia" dan "tidak bersedia" sudah tepat?**
   *Default: "Bersedia" berarti anak menerima makanan MBG dan data alergi dipakai untuk menyiapkan
   menu. "Tidak bersedia" berarti anak tidak ikut pembagian, tetapi orang tua tetap bisa melihat menu
   dan mengirim pengaduan.* Lokasi: `src/lib/info-data-anak.ts`.

3. **Apa yang terjadi di lapangan jika orang tua memilih "tidak bersedia"?**
   *Default: di portal orang tua, tombol konfirmasi penerimaan disembunyikan untuk anak itu dan API
   menolaknya. Sekolah dan SPPG **belum** mendapat daftar anak yang tidak ikut, sehingga jumlah porsi
   belum otomatis berkurang.* Ini direncanakan masuk Tema B (Sekolah). Perlu konfirmasi: apakah sekolah
   boleh melihat **nama** anak yang tidak ikut, atau cukup jumlahnya?

4. **Apakah keputusan persetujuan boleh diubah kapan saja, tanpa batas?**
   *Default: ya, lewat tab Profil Anak. Setiap perubahan wajib dicentang ulang dan diketik nama
   lengkapnya (tanda tangan), lalu dicatat di riwayat yang tidak bisa dihapus.*

5. **Apakah tanda tangan cukup berupa nama yang diketik ulang?**
   Bagian "D. Tanda Tangan" pada formulir asli terpotong di screenshot.
   *Default: checkbox pernyataan + nama lengkap diketik, tanpa tanda tangan gambar.*

## B. Alergi & kebutuhan khusus

6. **Apakah daftar alergi, intoleransi, pantangan, dan disabilitas yang bisa dipilih orang tua sudah
   cukup?**
   *Default: 10 alergi (Big 9 FARE ditambah "buah tertentu" dari hasil UT), 2 intoleransi (laktosa,
   gluten), 1 pantangan (nasi), dan disabilitas A–E. Semuanya dilengkapi isian "lainnya".*
   Lokasi: `src/lib/kebutuhan-khusus.ts`.

7. **Apakah sekolah tetap boleh mengisi jumlah alergi/disabilitas secara manual?**
   *Default: ya. Input manual sekolah dan rekap otomatis dari orang tua **ditampilkan berdampingan,
   tidak dijumlahkan**, untuk menghindari anak yang sama terhitung dua kali. Input manual mencatat nama
   petugas yang terakhir menyimpan.* Pertanyaan lanjutan: apakah input manual sebaiknya dihapus setelah
   semua orang tua mengisi?

8. **Apakah sekolah/SPPG perlu melihat nama anak beralergi, misalnya untuk ompreng pengganti berlabel
   nama/kelas seperti di salah satu sekolah hasil UT?**
   *Default: tidak. Sekolah dan SPPG hanya melihat jumlah per kategori, tanpa nama.*
   Jika perlu, aksesnya sebaiknya dibatasi untuk peran tertentu saja.

## C. Menu & informasi gizi

9. **Siapa yang menyusun menu rencana/siklus bulanan, dan kapan dibagikan ke orang tua?**
   *Default: belum ada. Portal orang tua hanya menampilkan menu yang benar-benar dikirim, per hari dan
   per bulan.* Menu rencana akan dibangun di Tema D bersama bank menu dan approval ahli gizi.

10. **Siapa yang memverifikasi nilai gizi?**
    *Default: nilai gizi diisi SPPG dan ditampilkan ke orang tua dengan label "belum diverifikasi ahli
    gizi".* Label ini akan diganti setelah peran ahli gizi tersedia (Tema D).

11. **Apakah informasi harga/nilai makanan perlu ditampilkan ke orang tua?** (prioritas Rendah)
    *Default: tidak dibangun. Dicatat sebagai kebutuhan eksploratif sampai tujuan dan sumber datanya
    jelas.*

## D. Pengaduan

12. **Apakah daftar kategori pengaduan sudah tepat?**
    *Default: rasa, porsi, kesegaran, kebersihan, benda asing, menu tidak sesuai, variasi/komposisi,
    anak sakit/alergi setelah makan, data anak tidak sesuai, lainnya.* Lokasi: `src/lib/pengaduan.ts`.

13. **Bagaimana definisi resmi "insiden keamanan pangan"?**
    *Default: orang tua sendiri yang memilih jenis "Insiden" (contoh: makanan basi, benda asing, anak
    sakit setelah makan). Insiden langsung menjadi tanggung jawab Dinas, diberi tanda merah, dan
    diurutkan paling atas.* Perlu konfirmasi: apakah kategori tertentu (mis. benda asing) harus otomatis
    dianggap insiden?

14. **Siapa penanggung jawab tiap jenis pengaduan, dan apakah perlu eskalasi sampai BGN?**
    *Default: insiden ke Dinas, masukan dan keluhan ke SPPG (dipantau Dinas). Belum ada eskalasi ke
    BGN.*

15. **Siapa yang boleh menulis tanggapan tindak lanjut yang dibaca pelapor?**
    *Default: hanya Dinas/Admin. SPPG hanya bisa membaca.* Pertanyaan lanjutan: perlukah status
    tambahan "diverifikasi" selain diterima → ditindaklanjuti → selesai? Ini terkait kamus status
    lintas peran di Tema F.

16. **Apakah perlu kanal bantuan manusia (hotline/CS) di samping formulir pengaduan?**
    *Default: belum ada. Hanya formulir pengaduan dan notifikasi.*

## E. Suara Anak di portal orang tua

17. **Apakah orang tua boleh melihat jawaban Suara Anak milik anaknya sendiri?**
    Anak-anak saat UT menyatakan mereka lebih jujur karena tidak berbicara di depan orang dewasa.
    *Default: boleh, untuk jawaban 14 hari terakhir. Form Suara Anak kini memberi tahu anak: "Jawabanmu
    bisa dilihat oleh orang tuamu... Kritik dan keluhanmu tidak akan membuatmu dihukum."* Perlu
    persetujuan etik/tim.

18. **Berapa minimal jumlah jawaban sebelum ringkasan satu sekolah ditampilkan ke orang tua?**
    *Default: 5 jawaban, supaya jawaban anak lain tidak bisa ditebak.*
    Lokasi: `src/app/api/orangtua/feedback-anak/route.ts`.

## F. Notifikasi

19. **Kanal notifikasi apa yang dipakai saat produksi: WhatsApp Business, email, atau keduanya? Siapa
    yang menanggung biaya dan akunnya?**
    *Default: notifikasi di dalam aplikasi (ikon lonceng). Infrastruktur email (Resend) dan WhatsApp
    (Meta Cloud API) sudah siap dan **aktif otomatis begitu env var diisi**.* Lihat `.env.example`.

20. **Apakah nomor HP pada formulir persetujuan boleh dipakai untuk notifikasi WhatsApp?**
    *Default: ya. Nomor HP di formulir disimpan sebagai nomor WA orang tua.* Jika perlu persetujuan
    terpisah, tambahkan checkbox khusus di formulir.

21. **Notifikasi apa saja yang dikirim ke orang tua?**
    *Default: (a) menu baru dikirim ke sekolah anak, (b) status atau tanggapan pengaduan berubah.*
