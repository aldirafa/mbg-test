# Pertanyaan untuk Tim: Tema C (Suara Anak)

Tindak lanjut **Kompilasi Hasil Usability Testing MBG Digital** (Des 2026). Semua butir di bawah
**sudah dikerjakan dengan pilihan sementara (default)**. Pertanyaan disusun seolah butirnya masih
ditahan: kalau jawaban tim berbeda, perubahannya umumnya kecil dan lokasinya sudah dicatat.

Format tiap butir: **Pertanyaan** · *Default sekarang* · Lokasi perubahan.

---

## A. Frekuensi pengisian

1. **Sekolah mana yang memakai mode harian, dan mana yang mingguan?**
   *Default: diatur Dinas per sekolah (Pengelolaan → Registrasi Sekolah), default harian.*
   - Harian: 1x per anak per menu.
   - Mingguan: 1x per anak per minggu (Senin–Minggu), dengan pertanyaan yang sama tentang menu
     sepekan.

   Jalur "Laporkan masalah" tersedia kapan saja di kedua mode.

2. **Apakah pertanyaan mingguan cukup memakai pertanyaan harian yang disesuaikan, atau perlu
   instrumen mingguan tersendiri?** *Default: pertanyaan sama, kata "hari ini" diganti "minggu ini"
   (mis. "Minggu ini kamu suka makanannya?").* Lokasi: `TEKS_MINGGUAN` di `src/lib/suara-anak.ts`.

3. **Apakah entri mingguan ikut triangulasi?** *Default: tidak.* Triangulasi bekerja per distribusi
   (menu harian), sedangkan entri mingguan tidak terikat ke satu menu. Entri mingguan tetap masuk
   statistik Dinas, ringkasan sekolah/SPPG, dan portal ortu.

## B. Validitas & pendampingan

4. **Apakah pilihan "siapa yang mengisi" sudah tepat?** *Default:* Isi sendiri / Dibantu guru /
   Dibantu orang tua (di halaman anak), ditambah Dibantu orang tua (dari portal ortu) dan Dicatat
   sekolah (luring). Jawaban yang dibantu ditandai dan ringkasan menampilkan "% diisi sendiri".

5. **Apakah teks panduan pendamping sudah sesuai?** Isinya: bacakan apa adanya, jangan
   menyarankan/mengoreksi, jangan memaksa, tulis kritik apa adanya. Pendamping wajib mencentang
   pernyataan "jawaban berasal dari anak tanpa saya arahkan". Lokasi: `PANDUAN_PENDAMPING` di
   `src/lib/suara-anak.ts`.

6. **Perlukah aturan per kelompok usia?** Contoh: kelas 1–4 wajib dibantu, kelas 5 ke atas boleh
   sendiri. *Default: belum ada aturan per usia; anak/pendamping memilih sendiri.* Data
   kelas/jenjang sudah tersedia, jadi aturan ini mudah ditambahkan.

7. **Masuk dengan NIS/NISN tanpa login masih bisa dipakai pihak lain** (pakar mencontohkan guru yang
   mengisi atas nama anak). Apakah perlu kode unik per anak atau PIN?
   *Default: tetap NIS/NISN + penanda cara mengisi + soft-check lokasi.*
   Catatan: setelah NIS dimasukkan, halaman menampilkan nama yang disamarkan (huruf depan),
   kelas, dan sekolah. Jadi NIS yang ditebak bisa membuka kelas & sekolah seseorang. Apakah ini
   dapat diterima?

## C. Laporan masalah dari anak

8. **Apakah kategori laporan anak sudah cukup?** Daftarnya: rambut/benda asing, ulat/serangga,
   basi/bau, sakit setelah makan, wadah kotor/rusak, porsi kurang, lainnya.
   *Default: 4 kategori pertama = **insiden** (langsung ke Dinas), sisanya keluhan ke SPPG.*
   Lokasi: `KATEGORI_LAPORAN_ANAK`.

9. **Bolehkah anak melampirkan foto?** *Default: belum ada.* Anak sendiri bilang memotret itu
   merepotkan.

10. **Siapa yang boleh melihat identitas anak pelapor?** *Default: hanya admin. Role Dinas biasa,
    SPPG, dan sekolah melihat "Siswa (anonim)".*

## D. Penerima hasil & tindak lanjut

11. **Data apa yang dilihat SPPG dan sekolah?**
    *Default: SPPG dan sekolah melihat ringkasan agregat tanpa identitas, ditampilkan minimal 5
    jawaban. Isinya: % suka/habis, top alasan, dan % diisi sendiri. Sekolah juga melihat daftar
    siswa yang belum mengisi (tanpa isi jawaban) untuk keperluan input luring.*

12. **Alur pengumuman tindak lanjut ke anak:** *Default: SPPG menulis, Dinas menyetujui, baru tampil
    di halaman Suara Anak.* Apakah sekolah juga perlu bisa menulis pengumuman?

## E. Gamifikasi (keputusan: gamifikasi penuh)

13. **Apakah aturan poin sudah tepat?**
    *Default: 10 poin per pengisian, apa pun isinya. Kritik dapat poin yang sama.* Level/karakter:
    Tunas 🌱 → Penjelajah Rasa 🥕 (3x) → Detektif Gizi 🔍 (10x) → Juri Menu 🏅 (25x) → Duta Makan
    Sehat 🏆 (50x). Lokasi: `src/lib/gamifikasi.ts`.

14. **Apakah jawaban yang dibantu (ortu/guru/luring) ikut menambah poin anak?** *Default: ya
    (dihitung partisipasi).*

15. **Papan antarkelas:** *Default: % siswa per kelas yang sudah bersuara minggu ini, tanpa nama dan
    tanpa isi jawaban, tampil ke anak dan sekolah.* Pakar mengingatkan reward jangan jadi tekanan.
    Apakah papan ini boleh ditampilkan ke anak, atau cukup ke sekolah?

16. **Hadiah nyata** (mis. kelas dengan partisipasi tertinggi): ada rencana? *Default: tidak ada
    hadiah, hanya tampilan.*

## F. Lain-lain

17. **Target waktu pengisian ≤ 5 menit:** *Default: lama pengisian dicatat (dari jawaban pertama
    sampai kirim) dan mediannya tampil di tab Suara Anak sekolah.* Perlu dilaporkan ke Dinas juga?

18. **Akses tanpa HP:** *Default: QR + tautan untuk ditempel di kelas/grup kelas, perangkat bersama
    sekolah, input luring oleh sekolah, dan pengisian dari portal ortu di rumah.* Apakah sekolah
    uji coba punya perangkat bersama?

19. **Informed consent:** penjelasan di formulir persetujuan ortu kini menyebut Suara Anak bersifat
    **sukarela** dan tidak memengaruhi nilai anak. Apakah perlu persetujuan terpisah khusus Suara
    Anak, dan bagaimana dengan anak yang orang tuanya tidak bersedia ikut program?
