# Pertanyaan untuk Tim: Tema D + E (Portal SPPG & Dashboard Dinas)

Disiapkan **sebelum** pengerjaan, supaya jawabannya sudah ada saat tema ini dikerjakan. Butir diambil
dari Kompilasi Hasil Usability Testing (Des 2026). Untuk tiap pertanyaan dicantumkan default yang
akan dipakai kalau belum ada jawaban.

---

## Tema D: Portal SPPG

### Bank menu, perencanaan, & ahli gizi (prioritas Tinggi)

1. **Siapa "ahli gizi" di sistem ini?** Pilihannya: akun peran baru (mis. ahli gizi Dinas/Puskesmas,
   ahli gizi internal SPPG), atau tugas yang dirangkap akun yang sudah ada.
   *Default rencana: peran baru `ahli_gizi`, satu atau beberapa akun per kabupaten/kota.*

2. **Siapa pemilik bank menu: per SPPG, per kabupaten/kota, atau nasional?**
   *Default rencana: per kabupaten/kota (dikelola ahli gizi), bisa dipakai semua SPPG di wilayahnya.*

3. **Alur persetujuan menu:** bank menu → rencana menu periode (bulanan/siklus) → disetujui ahli gizi →
   dikirim ke sekolah. Apakah setiap rencana bulanan perlu disetujui, atau cukup item bank menu yang
   disetujui sekali?
   *Default rencana: item bank menu (nama, bahan, gizi, standar) disetujui sekali; rencana bulanan
   cukup memilih dari item yang sudah disetujui.*

4. **Bagaimana jika menu yang benar-benar dikirim berbeda dari rencana (substitusi)?** Orang tua minta
   bisa membandingkan rencana dengan realisasi (contoh: rencana ikan, yang diterima telur).
   *Default rencana: SPPG wajib memilih alasan substitusi, dan perbedaannya tampil di portal orang tua.*

5. **Menu baru di luar bank menu:** apakah SPPG boleh mengirim menu yang belum disetujui?
   *Default rencana: boleh sebagai "usulan", ditandai "belum diverifikasi", lalu ditinjau ahli gizi.*

6. **Data gizi rujukan:** apakah memakai Tabel Komposisi Pangan Indonesia (TKPI), dan siapa yang
   mengisi nilai gizi per bahan?

### Foto, zona waktu, & daftar sekolah

7. **Kebijakan foto:** apakah foto referensi cukup ada di bank menu, dan foto aktual harian bersifat
   opsional? Berapa batas ukuran foto?
   *Default rencana: foto referensi di bank menu; foto harian opsional, dikompres otomatis ke maks.
   ±300 KB.*

8. **Zona waktu SPPG:** apakah otomatis mengikuti lokasi/kabupaten SPPG dan dikunci?
   *Default rencana: ya, diatur Dinas di profil SPPG (sama seperti sekolah di Tema B).*

9. **Relasi SPPG ↔ sekolah:** apakah satu sekolah bisa dilayani lebih dari satu SPPG, dan apakah
   penugasannya berlaku per periode? Saat ini semua sekolah uji coba dianggap dilayani satu SPPG.

## Tema E: Dashboard Dinas & tata kelola

### Struktur dashboard (prioritas Tinggi)

10. **Indikator per tingkat:**
    - *operasional/harian:* contoh ketepatan distribusi, porsi dikirim vs diterima, kasus terbuka
    - *taktis/mingguan–bulanan:* contoh rekap refleksi, tren keterlambatan
    - *strategis:* contoh capaian & tren antarwilayah

    Mohon daftar indikator resmi per tingkat beserta **definisi, periode, satuan, dan sumber data**.
    *Default rencana: memakai indikator yang sudah ada di dashboard statistik, dipecah ke 3 tab, plus
    grafik batang/garis.*

11. **Dashboard berjenjang:** siapa melihat apa (Dinas kabupaten, provinsi, pusat/BGN)? Apakah
    hierarkinya provinsi → kabupaten/kota → SPPG → sekolah?
    *Default rencana: akun Dinas dibatasi ke wilayahnya (provinsi/kabupaten), admin melihat semua.*

12. **Pemisahan akun operator vs manajemen:** fungsi apa saja milik operator (input/administrasi) dan
    apa milik manajemen (meninjau & memutuskan)? Mis. siapa yang boleh menyetujui koreksi data atau
    menutup pengaduan?

### Monitoring & alert (prioritas Tinggi)

13. **Kepatuhan pengisian:** kapan sekolah dianggap "belum mengisi"? Contoh: distribusi belum
    dikonfirmasi lebih dari X jam setelah jadwal tiba, atau refleksi minggu lalu belum diisi sampai
    Senin. Siapa yang menerima pengingat: sekolah, Dinas, atau keduanya?

14. **Alert insiden keamanan pangan:** siapa saja yang harus menerima alert (Dinas Kesehatan,
    Dinas Pendidikan, BGN, Puskesmas?), lewat kanal apa (in-app, WA, email), dan berapa lama batas
    waktu respons?
    Pertanyaan lanjutan: apakah perlu status **"terkonfirmasi"** terpisah dari "laporan awal" (pakar:
    bedakan laporan awal dengan kejadian yang sudah terkonfirmasi)?

15. **Eskalasi & kewenangan sanksi:** siapa yang berwenang menahan/menghentikan SPPG, dan apakah
    keputusan itu dicatat di sistem dan diumumkan ke orang tua? Pakar mengingatkan agar aplikasi tidak
    "memberi sanksi" tanpa dasar SOP.

### Data & keterbukaan

16. **Impor Excel/CSV:** data apa saja yang perlu diimpor (sekolah, siswa, orang tua, SPPG,
    jadwal)? Apakah ada template data awal dari Dinas atau Dapodik?
    *Default rencana: template CSV untuk sekolah + siswa + akun orang tua, dengan pratinjau, validasi
    kolom, cek duplikasi, dan laporan kesalahan sebelum disimpan.*

17. **Klasifikasi data:** data mana yang **publik** (halaman Transparansi), **operasional terbatas**,
    dan **pribadi/sensitif**? Apakah rekap per sekolah boleh dibuka untuk publik, atau hanya per
    kabupaten?

18. **Transparansi tindak lanjut ke publik:** apakah status tindak lanjut pengaduan/insiden (secara
    agregat, tanpa identitas) boleh tampil di halaman Transparansi?

19. **Pemilik & penanggung jawab platform:** siapa pemilik platform, administrator, operator, dan
    pengambil keputusan di tiap tingkat? Ini menentukan peran akun yang perlu dibuat.
