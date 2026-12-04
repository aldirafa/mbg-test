# MBG Digital - Model Triangulasi

Purwarupa sistem pengelolaan MBG Digital dengan model triangulasi
SPPG - Sekolah - Orangtua.

**Update timeline (per kesepakatan terbaru):** target sekarang adalah
**ujicoba internal**, bukan lagi pilot langsung ke SMAN 1 Garut -- itu
digeser ke 2027. Karena gak ada lagi tenggat pilot eksternal tahun ini,
seluruh fitur MVP + Fase 2 dikerjakan sekaligus dulu, baru QA menyeluruh
sekali di akhir sebelum ujicoba internal (bukan QA bertahap per modul
kayak sebelumnya).

Dokumen konsep & teknis lengkap ada di project Claude "MBG Digital Prof Elly"
(Konsep-Sistem-MBG-Digital-Triangulasi.docx & Dokumen-Teknis-MBG-Digital.docx).
Wireframe/prototype UX per peran MVP (sudah di-approve Prof Elly): lihat
artifact "Wireframe MBG Digital". Fitur Fase 2 (Suara Anak/CVI, Rating,
Pengaduan, Dashboard Publik) dikerjakan langsung dari dokumen + kesepakatan
chat, TANPA wireframe terpisah -- keputusan sadar buat ngejar kecepatan,
jadi UI-nya seadanya/fungsional dan wajar kalau perlu dirapikan pas QA.

## Stack

- Next.js 16 (App Router, TypeScript, Tailwind CSS v4)
- Prisma ORM + PostgreSQL (Supabase)
- Auth.js v5 (NextAuth) - Credentials provider, JWT session, role-based (sppg/sekolah/orangtua/dinas/admin)
- Supabase Storage - foto menu/distribusi

## Setup

```bash
npm install

cp .env.example .env
# isi semua nilai di .env (lihat penjelasan tiap variabel di .env.example):
# - DATABASE_URL: connection string Supabase (pakai Session Pooler kalau direct connection
#   gak bisa diakses -- laptop tanpa IPv6 keluar sering kena ini)
# - AUTH_SECRET: generate dengan `openssl rand -base64 32`
# - SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_STORAGE_BUCKET: lihat bagian
#   "Setup Supabase Storage" di bawah

npx prisma generate
npx prisma db push   # sinkronkan skema ke database (dev awal, sebelum pakai migrate)
npm run db:seed      # bikin akun awal per role, lihat output terminal buat kredensialnya

# Kalau kamu lagi update dari clone/pull sebelumnya dan schema.prisma berubah
# (mis. abis nambah entitas Fase 2), jalanin ulang 2 baris di atas
# (generate + db push) biar Prisma Client & database-nya sinkron.

npm run dev
```

Buka http://localhost:3000, login pakai salah satu akun hasil `npm run db:seed`.

### Setup Supabase Storage (buat upload foto)

1. Buka project Supabase kamu -> **Storage** (sidebar kiri) -> **New bucket**
2. Nama bucket: `mbg-photos`, centang **Public bucket** (biar foto bisa diakses lewat URL langsung -- cukup buat pilot, non-data sensitif)
3. Ambil kredensial dari **Project Settings -> API**:
   - `Project URL` -> isi ke `SUPABASE_URL`
   - `service_role` key (bagian "Project API keys", BUKAN yang `anon`/`public`) -> isi ke `SUPABASE_SERVICE_ROLE_KEY`
4. `SUPABASE_STORAGE_BUCKET` isi `mbg-photos` (atau nama bucket yang kamu pakai)

`service_role` key itu punya akses penuh ke database & storage -- jangan pernah dipakai di kode
sisi client, cuma dipakai di API route server-side (`src/lib/storage.ts` sudah begitu).

### Catatan penting soal `npx prisma generate`

Kalau kamu menjalankan step-step di atas lewat sesi Claude/Cowork (bukan
langsung di Terminal Mac kamu), `prisma generate` akan gagal dengan error
`403 Forbidden` saat fetch `binaries.prisma.sh`. Itu bukan bug di skema —
sandbox yang dipakai Claude untuk menyentuh file kamu cuma boleh akses
registry npm, bukan domain lain seperti binaries.prisma.sh atau bun.sh.
Laptop kamu sendiri tidak punya batasan itu, jadi tinggal jalankan
`npx prisma generate` (dan `npm run build`/`npm run dev`) langsung di
Terminal biasa, bukan lewat bridge.

## Struktur folder

```
src/
  app/
    login/         # form login (semua peran)
    sppg/          # portal SPPG - unggah menu, distribusi, lihat rating & pengaduan masuk
    sekolah/       # portal Sekolah - konfirmasi, rating, pengaduan, titik lokasi geo-fence
    orangtua/      # dashboard Orangtua - konfirmasi anak, rating, pengaduan
    dinas/         # dashboard Dinas/Admin - flag triangulasi, lokasi sekolah, pengaduan,
                   # feedback Suara Anak (CVI)
    suara-anak/    # PUBLIK, tanpa login - form Child Voice Interface (Fase 2, QR)
    transparansi/  # PUBLIK, tanpa login - dashboard transparansi agregat (Fase 2)
    api/
      auth/[...nextauth]/   # route handler Auth.js
      sppg/menu, sppg/distribusi, sppg/rating, sppg/pengaduan
      sekolah/distribusi, sekolah/konfirmasi, sekolah/komplain, sekolah/pesan-harian,
      sekolah/lokasi, sekolah/rating, sekolah/pengaduan
      orangtua/menu-hari-ini, orangtua/konfirmasi, orangtua/rating, orangtua/pengaduan
      dinas/flags, dinas/flags/[id], dinas/sekolah, dinas/sekolah/[id]/lokasi,
      dinas/pengaduan, dinas/pengaduan/[id], dinas/feedback-anak
      anak/feedback   # PUBLIK -- submit Child Voice Interface
      publik/stats    # PUBLIK -- angka agregat dashboard transparansi
  components/      # client component per dashboard peran + widget lintas-peran
                   # (RatingWidget, PengaduanPanel, dll) + session provider
  auth.ts          # config Auth.js lengkap (Credentials provider + Prisma)
  auth.config.ts   # config edge-safe dipakai proxy.ts (tanpa Prisma) -- termasuk
                   # daftar route publik (suara-anak, transparansi, & API publiknya)
  proxy.ts         # proteksi route (Next.js 16 -- pengganti middleware.ts): redirect ke /login
  lib/
    prisma.ts        # Prisma Client singleton
    storage.ts        # upload foto ke Supabase Storage
    auth-helpers.ts    # requireRole() -- guard role per halaman server component
    triangulasi.ts     # job pembanding 3 laporan -- lihat "Job triangulasi" di bawah
    geo.ts             # haversine + radius geo-fence -- dipakai Child Voice Interface
  types/next-auth.d.ts  # augmentasi tipe role & id di Session/JWT
prisma/
  schema.prisma    # skema DB -- MVP (Bagian 5 Dokumen Teknis) + Fase 2 (Bagian 11.2)
  seed.ts          # data awal: 1 SPPG, 1 Sekolah, 1 Orangtua+Siswa, 1 Dinas
```

Skema Prisma sekarang mencakup MVP (users, sppg, sekolah, siswa, orangtua,
menu_harian, distribusi, konfirmasi_orangtua, flag_triangulasi) DAN Fase 2
(feedback_anak, rating, pengaduan) -- lihat komentar di tiap model di
`schema.prisma` buat rujukan bagian dokumen & keputusan implementasi
masing-masing.

Field `distribusi.catatan` dipakai buat komplain ringkas sekolah -> SPPG per
distribusi (status `bermasalah`). Ini beda dari entitas `pengaduan` (Fase 2)
yang jadi sistem pengaduan trackable penuh (Bagian 6.5) dengan status
diterima/ditindaklanjuti/selesai dan bisa dari sekolah maupun orangtua.

## Alur yang sudah bisa dites end-to-end

1. Login sebagai SPPG (`sppg@mbgdigital.test`) -> unggah menu + foto -> otomatis
   terdistribusi ke semua sekolah yang terhubung ke SPPG itu.
2. Login sebagai Sekolah (`sekolah@mbgdigital.test`) -> konfirmasi terima ->
   generate pesan siap-bagi (buat di-copy ke WA) -- atau ajukan komplain kalau
   ada masalah.
3. Login sebagai Orangtua (`orangtua@mbgdigital.test`) -> lihat menu hari ini
   anaknya -> konfirmasi anak menerima makan atau lapor masalah.
4. Login sebagai Dinas (`dinas@mbgdigital.test`) -> lihat daftar flag
   triangulasi (kalau ada), filter per status, klik buat lihat detail &
   tandai ditindaklanjuti/selesai. Buat munculin flag: ajukan komplain
   sebagai Sekolah, atau bikin >=3 akun Orangtua konfirmasi "tidak
   diterima"/"ada masalah" pada distribusi yang sama (lihat "Job
   triangulasi" di bawah buat aturan lengkapnya).

Password semua akun seed sama, dicetak di terminal setelah `npm run db:seed`.

Selain `orangtua@mbgdigital.test`, seed juga bikin 6 akun dummy orangtua tambahan buat
testing tim peneliti (`orangtua1@` s.d. `orangtua6@mbgdigital.test`), masing-masing 1
anak di SMAN 1 Garut dengan NIS/NISN `1234567891` s.d. `1234567896` -- lihat
`prisma/seed.ts` buat daftar lengkap nama orangtua & anaknya. Ada juga 1 siswa tanpa akun
orangtua (Putri, `1234567897`), jadi total 8 NIS/NISN (`1234567890` s.d. `1234567897`)
siap dipakai uji coba Suara Anak.

Fitur Fase 2 yang bisa langsung dites juga:

5. Buka `/suara-anak` (gak perlu login) -> masukin NIS/NISN siswa seed
   (`1234567890`, Bilqis) -> isi feedback emoji -> kirim. Coba isi 2x buat
   lihat pesan "udah ngisi hari ini". Kalau diisi catatan perbaikan, cek
   dashboard Dinas -> flag baru jenis "Catatan dari anak (CVI)" langsung
   muncul.
6. Buka `/transparansi` (gak perlu login) -> lihat angka agregat.
7. Di dashboard Sekolah/Orangtua, coba widget "Kasih rating" & panel
   "Pengaduan" -> cek hasilnya muncul di dashboard SPPG (rating: agregat aja;
   pengaduan: baca-saja) dan di dashboard Dinas (panel "Kelola Pengaduan").
8. Di dashboard Sekolah, set "Titik Lokasi Sekolah" dulu (perlu izin lokasi
   browser) sebelum coba `/suara-anak` dari device yang sama, biar
   `lokasiTerverifikasi` bisa kebaca `true` (radius 10m).

## Job triangulasi (Fase 5)

Inti pembeda sistem ini (Bagian 4 & 6.2 Concept Note, Bagian 5.4/6.2 Dokumen
Teknis): bandingkan laporan SPPG, Sekolah & Orangtua, lalu tandai kasus yang
gak sinkron ke `flag_triangulasi` buat ditindaklanjuti Dinas.

Diimplementasikan sebagai **write-time trigger** (`src/lib/triangulasi.ts`,
fungsi `checkTriangulasi()`) -- dipanggil langsung tiap ada laporan baru yang
relevan, bukan cron terjadwal. Dipanggil dari tiga tempat:

- `POST /api/sekolah/komplain` (sekolah ajukan komplain)
- `POST /api/orangtua/konfirmasi` (orangtua konfirmasi/lapor masalah)
- `POST /api/anak/feedback` (anak submit Suara Anak/CVI)

Empat aturan saat ini (disepakati bareng user secara bertahap, detail
ambang batas belum dirinci di dokumen konsep/teknis -- ini keputusan
implementasi):

1. **Komplain sekolah** -- begitu sekolah menandai distribusi `bermasalah`
   (lewat form komplain), langsung dibikin flag jenis "Komplain kualitas
   dari sekolah".
2. **Selisih laporan penerimaan/porsi** -- gabungan sinyal dari Orangtua
   ("tidak_diterima"/"ada_masalah") DAN anak/CVI ("gak habis"), dihitung
   dalam 1 rasio yang sama karena keduanya indikasi porsi/kualitas
   bermasalah. Kalau >=20% dari total laporan (orangtua + anak) yang masuk
   utk 1 distribusi nunjukkin masalah, dibikin flag jenis "Selisih laporan
   penerimaan". Syarat minimal 3 laporan gabungan dulu sebelum aturan ini
   dicek, supaya 1 laporan tunggal belum langsung nge-flag saat data masih
   sangat sedikit. **"Suka/gak suka" dari CVI SENGAJA gak ikut dihitung** --
   itu soal selera, bukan sinyal ketidaksesuaian data (disepakati bareng
   user).
3. **Catatan perbaikan dari anak (CVI)** -- begitu ada 1 anak nulis catatan
   teks bebas, langsung dibikin flag jenis "Catatan dari anak (CVI)" (sama
   kayak komplain sekolah, gak nunggu jumlah tertentu). Detail flag berisi
   SEMUA catatan yang masuk utk distribusi itu (diregenerasi ulang tiap job
   jalan), tanpa nama/NIS-NISN anak -- konsisten sama aturan anonimisasi CVI
   ke role Dinas.
4. **Entri CVI yang lokasinya belum terverifikasi** (`lokasiTerverifikasi:
   false` -- GPS ditolak/lemah/di luar radius 10m) **tetap dihitung** ke
   aturan 2 & 3 di atas (disepakati bareng user) -- gagal verifikasi bukan
   berarti palsu, cuma perlu ditinjau manual (Bagian 3.3 Dok Teknis), bukan
   alasan exclude otomatis.

Flag yang statusnya masih "terbuka" akan diperbarui detailnya kalau job
jalan lagi (mis. jumlah laporan bertambah), tapi flag yang udah
"ditindaklanjuti"/"selesai" gak diutak-atik lagi -- biar kerjaan Dinas yang
udah jalan gak kereset.

Dashboard Dinas (`/dinas`) menampilkan semua flag, bisa difilter per status,
dan Dinas bisa majuin status flag terbuka -> ditindaklanjuti -> selesai
(linear, belum ada tombol mundur di MVP ini).

## Fase 2

Semua item Fase 2 (Bagian 11.2 roadmap) udah dibangun. Detail per fitur:

### Child Voice Interface / Suara Anak (Bagian 6.7, 3.3)

Form publik di `/suara-anak` -- tanpa login, dimaksudkan diakses lewat QR yang
ditempel di area makan siswa (QR-nya sendiri belum dibikin/dicetak, itu
kerjaan operasional, bukan bagian dari app ini). Alurnya: anak masukin
NIS/NISN, jawab 2 pertanyaan emoji (suka/gak suka, habis/gak habis), opsional
catatan perbaikan, kirim.

Keputusan yang udah DISEPAKATI bareng user (beda dari draf awal dokumen):
- **Consent** data anak diurus terpisah di level deployment/operasional --
  di luar scope frontend/backend aplikasi ini.
- **NIS/NISN** cuma dipakai server-side buat (1) cari siswa yang sesuai dan
  (2) cegah 1 anak ngisi 2x per hari (`@@unique([distribusiId, siswaId])` di
  `FeedbackAnak`). Identitas siswa (nama & NIS/NISN) di balik tiap entri
  feedback CUMA ditampilkan ke role **admin** di dashboard Dinas -- role
  **dinas** biasa lihat entrinya teranonimkan (lihat
  `src/app/api/dinas/feedback-anak/route.ts`).
- **Radius geo-fence: 10 meter** (bukan ±100-150m di draf dokumen awal), dari
  titik acuan yang di-set sekolah sendiri (kartu "Titik Lokasi Sekolah" di
  dashboard Sekolah) dan/atau dikoreksi Dinas/Admin (panel "Kelola Titik
  Lokasi Sekolah" di dashboard Dinas). Kalau lokasi gak match/GPS
  ditolak/lemah, submission TETAP disimpan (`lokasiTerverifikasi: false`)
  buat ditinjau manual -- bukan ditolak otomatis, sesuai Bagian 3.3 Dok
  Teknis.

Feedback CVI sekarang JUGA jadi sumber `checkTriangulasi()` (sesuai Bagian
6.2 -- "data ini menjadi sumber triangulasi tambahan"), bukan cuma tampil
terpisah lagi -- lihat aturan 2-4 di bagian "Job triangulasi" di atas buat
detail lengkapnya.

### Rating (Bagian 6.4)

Sekolah & Orangtua bisa ngasih skor 1-5 + catatan opsional ke SPPG mereka
kapan aja (widget `RatingWidget` di dashboard masing-masing). SPPG cuma
lihat HASIL agregat (rata-rata & jumlah) di dashboard-nya sendiri, gak lihat
siapa yang ngasih rating apa -- jaga anonimitas rater sesuai matriks peran
Bagian 4.

**Penyederhanaan MVP (judgment call, belum dirinci di dokumen):** dokumen
bilang rating "berkala" tapi gak nentuin intervalnya -- di sini rater bisa
ngirim kapan aja tanpa pembatasan frekuensi (mis. sekali per minggu). Kalau
mau lebih ketat, perlu ditambah validasi tanggal terakhir submit per rater.

### Pengaduan (Bagian 6.5)

Kanal pengaduan trackable penuh (`diterima -> ditindaklanjuti -> selesai`),
beda dari `distribusi.catatan` (komplain ringkas 1-distribusi, MVP). Sekolah
& Orangtua bisa ajukan (opsional terkait 1 distribusi tertentu), SPPG baca
yang terkait dirinya, Dinas kelola status semua pengaduan (panel "Kelola
Pengaduan" di dashboard Dinas).

### Dashboard Publik / Transparansi (Bagian 6.6)

Halaman publik di `/transparansi` -- tanpa login, cuma angka agregat (jumlah
SPPG aktif, jumlah sekolah, % konsistensi pelaporan sekolah, % partisipasi
orangtua, rata-rata rating). TIDAK ADA data individual/PII.

**Penyederhanaan MVP:** "partisipasi orangtua" dihitung sebagai proporsi
siswa terdaftar yang orangtuanya PERNAH ngirim minimal 1 konfirmasi
(bukan per-hari) -- metrik yang lebih presisi (mis. partisipasi harian/
mingguan) bisa disusun kalau dibutuhkan setelah lihat data riil dari
ujicoba internal.

### Info gizi & nomor menu di pesan WA ke sekolah (feedback Teh Lingga, tim Prof Elly)

Pesan "siap-bagi" yang di-generate di dashboard Sekolah (tombol salin/kirim
WA, lihat `src/app/api/sekolah/pesan-harian/route.ts`) sekarang JUGA
menyertakan nomor menu/siklus + rincian nilai gizi (energi/protein/lemak/
karbohidrat), terpisah buat Kategori I (SD) & Kategori II (SMP ke atas) --
sesuai contoh format WA yang dikirim Teh Lingga (2 screenshot, 26 Sep 2026).
Info status/porsi-diterima yang udah ada TETAP dipertahankan (digabung, bukan
diganti), per keputusan user.

Field baru di `MenuHarian` (`nomorMenu`, `siklus`, 4 nilai gizi Kategori I,
4 nilai gizi Kategori II -- lihat `prisma/schema.prisma`):
- **Wajib diisi** di form upload & edit menu SPPG (dashboard SPPG) -- divalidasi
  server-side lewat `src/lib/gizi.ts` (`parseGizi()`), dipakai bareng oleh
  `POST /api/sppg/menu` & `PATCH /api/sppg/menu/[id]`.
- **Nullable di level DB** (judgment call implementasi, bukan dari dokumen)
  -- biar data menu lama (sebelum field ini ada) gak rusak/perlu di-backfill
  paksa. Pesan WA otomatis nge-skip bagian nomor-menu/gizi kalau field-nya
  null di record lama, gak nge-crash.
- Angka desimal ditampilkan gaya Indonesia (koma, bukan titik) lewat
  `src/lib/format.ts` (`formatAngkaID()`), mis. `16,3` bukan `16.3`.
- Daftar menu di pesan WA dinomori otomatis dari `deskripsi` (dipisah per
  koma) -- kalau SPPG nulis deskripsi tanpa koma, tetap ditampilkan sebagai
  1 baris.

**Kolom Prisma baru -- WAJIB jalanin `npx prisma generate && npx prisma db
push` lagi lokal sebelum lanjut testing**, karena skema `MenuHarian` berubah.

### Perbaikan UX round pertama (feedback Teh Lingga & tim, sesi testing 14 Sep)

Sekumpulan perbaikan kecil ke UI Fase 2 berdasarkan hasil coba-coba pertama:

- **Rating**: kursor jadi pointer + bintang "nyala" saat di-hover (preview skor sebelum
  diklik). Widget juga gak lagi nyembunyiin diri permanen abis submit -- ada tombol
  "Kirim rating lagi", soalnya ternyata backend-nya emang udah support kirim berkali-kali
  dari awal (gak ada limit/cooldown), cuma UI-nya yang bikin kelihatan cuma bisa sekali.
- **Pengaduan**: dicek juga -- backend udah support kirim berkali-kali & submitter udah
  bisa lihat status pengaduannya sendiri (Diterima/Ditindaklanjuti/Selesai). Diputuskan
  gak perlu nambah visibilitas silang antar-pihak (sekolah lihat pengaduan ortu ke SPPG
  yang sama, dst) untuk sekarang -- kalau butuh, udah ada panel Dinas yang pegang semua.
- **Foto menu**: gak di-crop lagi (`object-contain` bukan `object-cover`) di semua tempat
  foto ditampilkan (Sekolah, SPPG, Orangtua).
- **Portal SPPG**: riwayat distribusi sekarang punya bagian "Lihat rincian" yang expand
  -- nampilin foto, nilai gizi lengkap Kategori I/II, dan detail per sekolah (status,
  porsi diterima, catatan bermasalah). Input upload foto diganti dari `<input
  type="file">` polos jadi kontrol custom (ikon + nama file) biar jelas bisa diklik.
- **Portal Orang Tua**: sekarang pakai `DashboardShell` yang sama kayak portal lain
  (konsisten tampilannya), dan tiap anak punya bagian "Lihat rincian menu" (expand) yang
  nampilin nomor menu/siklus, nilai gizi, & foto menu -- data ini sebenarnya udah
  dikirim API-nya dari awal, cuma belum ditampilkan di UI.
- **Transparansi**: kartu statistik dirombak gaya "icon badge" (terinspirasi contoh
  Tailwind Plus dari user, `@heroicons/react`), diadaptasi ke tema neutral/hitam
  aplikasi ini. Gak pakai indikator naik/turun kayak contohnya karena belum ada data
  historis buat dibandingin -- baru snapshot kondisi sekarang.

Package baru ditambahin user buat ini semua: `@heroicons/react`, `@headlessui/react`,
`motion`, `clsx` (project juga pindah dari npm ke bun buat package manager-nya).

### Revisi besar rapat tim 14 Sep -- item-per-item, evaluasi gizi BGN, alur
### penerimaan Sekolah, kebutuhan khusus, & sapuan Headless UI/Heroicons

Revisi paling gede sejauh ini, dari hasil rapat tim + Teh Lingga. Beberapa keputusan
arsitektur diambil lewat tanya-jawab sama user sebelum implementasi -- dicatat di sini:

**Model menu jadi item-per-item (ganti total dari deskripsi tunggal + gizi flat):**
- `MenuHarian.deskripsi` & 8 field gizi Kategori I/II lama sekarang **legacy-only**
  (dibiarkan nullable, cuma buat nampilin data lama) -- record baru pakai relasi
  `MenuItem[]` (nama, siklus, energi/karbo/lemak/protein hewani & nabati, opsi pangan
  lokal). **Tiap item boleh punya siklus sendiri-sendiri** dalam 1 upload (bukan 1
  siklus per menu) -- ringkasan gizi & evaluasi BGN dihitung & ditampilkan per siklus
  yang muncul di item-itemnya.
- Nama item pakai combobox creatable (`src/lib/menu-item-opsi.ts`) -- ada daftar nama
  umum yang otomatis nge-highlight kolom nutrisi terkait pas dipilih/diketik (mis.
  "Susu" highlight Protein Hewani **dan** Lemak sekaligus), tapi user tetap bebas ngetik
  nama custom.

**Evaluasi kecukupan gizi BGN (hijau/kuning/merah)** -- `src/lib/bgn.ts`:
- Ambang batas Energi/Protein/Lemak/Karbohidrat **cuma ada dari tim buat jenjang SMA -
  Makan Siang**. Ambang SMA - Makan Pagi **belum ada angka resmi** -- atas arahan user,
  sementara dipakein angka Makan Siang sbg placeholder, disimpen di key terpisah biar
  gampang diganti nanti tanpa nyentuh angka Makan Siang. Jenjang SD/SMP belum ada
  ambang sama sekali -> evaluasi dilewatin (bukan ditebak), badge-nya nampilin
  "Belum ada standar evaluasi".
- Aturan traffic-light: hijau = dalam rentang; kuning = di luar rentang tapi masih
  dalam toleransi 10% dari batas yang dilanggar; merah = lebih dari 10% di luar.
- `Sekolah.jenjang` (enum, default `SMA`) field baru -- nentuin ambang mana yang dipakai.

**SPPG: upload menu sekarang targetnya SATU sekolah + SATU waktu makan (ganti total)**
-- dulu otomatis broadcast ke semua sekolah di `sppg.sekolahList`, sekarang SPPG pilih
sekolah tujuan (dropdown) & Pagi/Siang per upload, plus porsi umum/khusus, nomor menu,
& waktu kirim manual (tanggal+jam+zona WIB/WITA/WIT, bukan otomatis `Date.now()`).
**TODO produk final** (diminta dicatat eksplisit oleh user): mekanisme assign
SPPG&harr;Sekolah masih prototype -- sekarang semua sekolah test dianggap dilayani 1
SPPG yang sama lewat `sppg.sekolahList` apa adanya. Perlu didesain ulang bareng tim
sebelum rilis (mis. gimana kalau 1 sekolah dilayani lebih dari 1 SPPG, atau
assignment-nya per periode).

**Sekolah: alur konfirmasi penerimaan dirombak total** (`/api/sekolah/konfirmasi`):
- Waktu terima sekarang input manual (tanggal+jam+zona), **otomatis dicek vs batas 4
  jam sejak `waktuKirim`**.
- Porsi diterima dipecah jadi umum & khusus (field lama `porsiDiterima` masih
  disimpen sbg total gabungan, buat kompatibilitas tampilan/pesan WA lama).
- Tambah input jumlah layak & tidak layak (hasil pemeriksaan fisik).
- **Checklist pra-penerimaan BGN penuh** (`src/lib/bgn-checklist.ts`, 9 item wajib + 2
  opsional -- suhu & kebutuhan khusus) wajib diisi. Kalau ADA item wajib yang gagal
  (atau waktu terima lewat 4 jam), penerimaan **otomatis diblokir** -- distribusi
  langsung berubah jadi status `bermasalah` (bukan `diterima`), pakai mekanisme
  `catatan` yang sudah ada (bukan bikin entitas rejection baru), dengan ringkasan item
  yang gagal ditulis otomatis. Ini masuk ke alur `checkTriangulasi` yang sama kayak
  komplain manual.
- **Catatan transkripsi**: teks checklist dari user ada 1 typo kecil ("Hasi pemeriksaan
  tekstur") yang dibetulin jadi "Hasil pemeriksaan tekstur" biar konsisten sama 3 item
  pemeriksaan sensorik lainnya yang pola kalimatnya sama persis. Kalau ternyata memang
  disengaja, gampang dikembaliin di `src/lib/bgn-checklist.ts`.

**Data kebutuhan khusus siswa** (`src/lib/kebutuhan-khusus.ts`, field baru di
`Sekolah`: `jenjang`, `disabilitasData`, `alergiData`):
- Kategori disabilitas A-E (tunanetra/tunarungu/tunagrahita/tunadaksa/tunalaras) --
  hasil riset klasifikasi pendidikan khusus Indonesia (kategori G/multi-disabilitas
  sengaja gak dimasukin, gak diminta user).
- Kategori alergi/pantangan gabungan "Big 9" FARE (standar internasional yang paling
  umum dirujuk) + contoh yang dikasih user sendiri (nasi, intoleransi laktosa/gluten,
  dll).
- Sekolah isi lewat form baru di dashboard-nya (`SekolahKebutuhanKhususForm`) --
  jumlah + catatan opsional per kategori.
- Portal SPPG dapat panel ringkasan (`PanelKebutuhanKhusus`, floating/sticky di layar
  besar, stack biasa di layar kecil) yang menjumlahkan data ini dari semua sekolah yang
  dilayani -- dipakai buat nyiapin porsi khusus.

**Sekolah: riwayat distribusi dikelompokkan per status** (Menunggu Konfirmasi /
Bermasalah / Diterima), masing-masing seksi expandable (Headless UI Disclosure) plus
"Lihat rincian" per baris (foto, item menu + evaluasi gizi per siklus, jawaban
checklist BGN kalau udah ada). Fitur pengelompokan ini **cuma di Portal Sekolah**
sesuai permintaan -- SPPG & Orang Tua di luar cakupan revisi ini.

**Sapuan Headless UI + Heroicons** (instruksi umum: maksimalkan penggunaan keduanya di
semua form, ganti kontrol HTML polos):
- Primitive baru di `src/components/ui/`: `Select` (Listbox), `LabeledCheckbox`
  (Checkbox+Field), `SegmentedRadioGroup` (RadioGroup), `CreatableCombobox` (Combobox),
  `FileInput` (diekstrak dari `FotoInput` SPPG biar dipakai ulang), `Expandable`
  (Disclosure generik + helper badge warna status gizi).
- Semua form baru (upload menu SPPG, konfirmasi Sekolah, kebutuhan khusus) pakai
  primitive ini. Toggle manual "Sembunyikan/Kelola ..." di beberapa panel Dinas
  (`FeedbackAnakViewer`, `PengaduanManager`, `SekolahLokasiManager`) & filter status di
  `DinasDashboard` juga diganti ke Headless UI Disclosure/RadioGroup.
- **Sengaja gak diutak-atik** (audit menemukan kandidat tapi risikonya lebih besar dari
  manfaatnya buat revisi ini): tombol bintang `RatingWidget` & tombol emoji 😋/🍽️ di
  `SuaraAnakForm` -- keduanya UI custom yang udah divalidasi user di ronde feedback
  sebelumnya, ganti ke `RadioGroup` generik berisiko regresi visual utk manfaat yang
  marginal. Kalau user mau, ini gampang dikerjain terpisah.

**Kolom Prisma baru (banyak) -- WAJIB jalanin `npx prisma generate && npx prisma db
push` lagi lokal sebelum lanjut testing.** Semua field baru nullable/ada default di
level DB (`MenuItem` sbg relasi baru, `Sekolah.jenjang` default `SMA`, dst) biar data
lama gak rusak -- tapi kode API/UI baru mengasumsikan field-field ini ada, jadi migrasi
DB-nya wajib jalan duluan.

### Fix & tambahan kecil setelah revisi 14 Sep (feedback testing lokal)

- **Bugfix**: `Select` (`src/components/ui/select.tsx`) sempat munculin warning React
  "changing from uncontrolled to controlled" pas dipakai di form upload menu SPPG --
  gara-gara Headless UI `Listbox` dikasih `value={undefined}` pas belum ada yang
  dipilih, baru defined begitu user milih. Fix: internal-nya sekarang selalu dikasih
  value defined (sentinel string kosong `""` buat "belum pilih"), disaring lagi di
  `onChange` biar API komponennya (`T | null`) gak berubah dari sisi pemakai.
- **Field baru "Sumber" per item menu** (`MenuItem.sumber`, enum `SumberGizi`:
  karbohidrat/energi/lemak/protein) -- dropdown single-select manual buat nandain item
  itu representasi sumber gizi apa. Ini **gantiin total** sistem highlight otomatis
  berdasarkan nama menu yang sempat dibuat di revisi sebelumnya (`highlightUntukNama`
  di `src/lib/menu-item-opsi.ts` udah dihapus) -- keputusan eksplisit user: gak ada lagi
  tebakan otomatis dari nama, semua ditandain manual. Nullable di level DB (pola yang
  sama kayak field-field lain), wajib diisi di form/API (`src/lib/menu-item-schema.ts`).
  Tampil di rincian riwayat SPPG & Sekolah, belum ditambahin ke pesan WA siap-bagi
  (dianggap data internal SPPG, bukan info yang perlu diteruskan ke sekolah/ortu --
  gampang ditambahin nanti kalau ternyata dibutuhkan).

**Ada field baru lagi di `MenuItem` -- jalanin `npx prisma generate && npx prisma db
push` sekali lagi lokal.**

## Belum dikerjakan (langkah berikutnya)

- Proteksi role per halaman sudah ada (`requireRole()`), tapi belum ada
  halaman "tidak diizinkan" yang jelas -- sekarang cuma redirect diam-diam.
- Ambang batas & aturan job triangulasi (termasuk yang gabungan
  orangtua+anak) masih judgment call MVP -- perlu dievaluasi ulang bareng
  Prof Elly/tim Dinas begitu ujicoba internal jalan (mis. apa 20%/minimal 3
  laporan udah pas, atau perlu jenis flag tambahan seperti "foto bukti gak
  sesuai jadwal" yang ada di wireframe awal tapi belum diimplementasi).
- Fitur Fase 2 dibangun tanpa wireframe (keputusan sadar demi kecepatan,
  lihat catatan di bagian atas) -- UI-nya fungsional tapi seadanya,
  kemungkinan perlu dirapikan pas QA menyeluruh sebelum ujicoba internal.
- QA menyeluruh (Fase 6 roadmap: unit/E2E testing, review UX Fase 2, cek
  keamanan endpoint publik `/api/anak/feedback` & `/api/publik/stats`
  terhadap abuse/rate-limit) -- belum dikerjakan, ini langkah berikutnya
  yang disepakati (Fase 2 dulu, QA sekali di akhir).

### Revisi besar 20 Sep (feedback tim Prof Elly -- consent orangtua, panduan
### kebutuhan khusus, refleksi mingguan, redesign Suara Anak, dashboard statistik Dinas)

Batch besar, 9 fitur/perubahan sekaligus. Beberapa keputusan di bawah adalah
**judgment call** krn spek yang dikasih tim gak selalu ngasih definisi presisi --
semua gampang direvisi begitu dikonfirmasi ulang.

**1. Formulir Persetujuan Orang Tua** (`PersetujuanOrangtua`, gate di
`PersetujuanOrangtuaGate`/`formulir-persetujuan-orangtua.tsx`, dipasang di
`OrangtuaDashboard`): orang tua WAJIB isi & submit formulir ini sebelum bisa akses
fitur harian (menu, konfirmasi terima, rating, pengaduan) -- keputusan eksplisit user:
**per ANAK**, bukan per akun orang tua (dashboard diblokir sampai SEMUA anak yang
terhubung ke akun itu udah punya record persetujuan). Identitas siswa (nama, kelas) &
nama orang tua ditampilkan read-only dari data yang udah ada; formulir cuma nambahin
No. HP kontak program, kesediaan ikut program (+ alasan kalau tidak bersedia), info
alergi versi orang tua (bebas teks, beda dari data terstruktur `Sekolah.alergiData`
yang diisi admin sekolah), & konfirmasi "tanda tangan". **Catatan penting**: bagian "D.
Tanda Tangan Persetujuan" di screenshot formulir asli yang dikasih user gak kebaca
lengkap (terpotong) -- diimplementasikan sbg checkbox konfirmasi + nama lengkap yang
diketik ulang (dianggap tanda tangan digital), BUKAN tanda tangan gambar/canvas. Kalau
ternyata maksud aslinya beda, gampang diganti di `formulir-persetujuan-orangtua.tsx` &
model `PersetujuanOrangtua`.

**2. Panduan deskriptif kebutuhan khusus** (BUKAN angka AKG resmi -- tim sendiri bilang
belum nemu standar resmi buat kondisi disabilitas/alergi, jadi yang ditampilkan cuma
info deskriptif "perhatian komposisi" + "pengganti"/"implikasi penyajian"):
- **Versi SPPG** (`src/lib/kebutuhan-khusus-panduan.ts`, tampil di `PanelKebutuhanKhusus`
  sppg-dashboard): disabilitas (kolom "Perhatian komposisi makanan") + alergi (kolom
  "Perhatian komposisi makanan" + "Pengganti"). Cuma nampilin kondisi yang datanya ada
  (jumlah > 0), lewat `Expandable` per kondisi.
- **Versi Sekolah** (`src/lib/kebutuhan-khusus-implikasi.ts`, tampil di
  `SekolahKebutuhanKhususForm`): disabilitas versi lebih detail dgn kolom tambahan
  "Implikasi penyajian" (cara mendampingi/menyajikan di lapangan). **Judgment call**:
  tim cuma ngasih tabel "Implikasi penyajian" versi disabilitas (bukan alergi) buat
  ditampilkan "di dashboard sekolah" -- karena gak ada versi allergy-nya, Sekolah tetap
  ditampilkan tabel alergi yang SAMA kayak versi SPPG (komposisi + pengganti), krn
  sekolah jelas juga butuh info ini pas nerima/nyiapin makanan buat anak alergi. Kalau
  ternyata Sekolah gak perlu lihat tabel alergi ini, gampang dihapus.
- Teks kedua tabel disalin **verbatim** dari markdown yang dikasih tim, termasuk
  redundansi "Tidak ada koreksi gizi khusus" utk Tunanetra/Tunarungu.

**3. Ketepatan waktu distribusi** (`Distribusi.ketepatanWaktu`, dihitung otomatis di
`/api/sekolah/konfirmasi` dari selisih `waktuKirim`->`waktuTerima`, **TERPISAH** dari
aturan batas 4 jam checklist BGN yang udah ada -- itu tetap soal keamanan pangan, gak
diubah). **Judgment call besar**: tim cuma kasih SATU angka acuan eksplisit ("Terlambat
> 15 menit") ke chat, tapi dashboard Dinas minta 3 bucket ("Tepat waktu" / "Terlambat
<= 15 menit" / "Terlambat > 15 menit") tanpa nentuin batas presisi antara "tepat waktu"
dan "terlambat <=15 menit" (transit kirim->terima secara alami gak pernah 0 menit, jadi
gak ada baseline "0 menit = tepat waktu" yang natural). Threshold yang dipakai sekarang
(`src/lib/ketepatan-waktu.ts`):
  - `<= 15 menit` &rarr; **Tepat waktu**
  - `15-30 menit` &rarr; **Terlambat ringan**
  - `> 30 menit` &rarr; **Terlambat berat**
  Ini sengaja dipecah jadi 3 klasifikasi yang lebih informatif drpd cuma 2-bucket
  ("tepat waktu" vs "terlambat >15 menit") biar rekap Dinas lebih berguna -- gampang
  digabung balik ke 2-bucket kalau tim mau strict ke wording asli. **Kalau tim kasih
  angka resmi lain, tinggal ubah 2 konstanta di `src/lib/ketepatan-waktu.ts`.**

**4. Refleksi Mingguan Sekolah** (`RefleksiMingguan`, satu submission per sekolah per
minggu -- upsert berdasar `periodeMulai` = tanggal Senin minggu itu WIB, bukan histori
tak terbatas kayak `Rating`): 2 survei checkbox, teks & opsi verbatim dari tim --
"kendala pelaksanaan MBG" (5 item, jawaban 3-way + "Lainnya" teks bebas di item ke-5) &
"persepsi sekolah" (5 item, skala 5 Sangat Setuju..Sangat Tidak Setuju). **Judgment
call**: tim nanya sendiri "FORMAT MINGGUAN/HARIAN BAIKNYA YA?" di pesannya -- dipilih
**MINGGUAN** (dikonfirmasi eksplisit lewat clarifying question). Form ada di
`SekolahRefleksiMingguanForm`, status "sudah/belum isi minggu ini" ditampilkan sbg
badge; Dinas lihat rekapnya (breakdown persentase per item, per bulan) di
`DinasStatistik`.

**5. Provinsi & Kabupaten/Kota** (`Sppg.provinsi`/`kabupatenKota`,
`Sekolah.provinsi`/`kabupatenKota`, dikelola Dinas lewat `SekolahLokasiManager` yang
diperluas & `SppgProfilManager` baru): **teks bebas, BUKAN dropdown dari daftar resmi**
(keputusan eksplisit user) -- dipakai sbg filter dashboard statistik Dinas. Konsekuensi:
filter provinsi/kabupaten di `DinasStatistik` cocok persis (exact match) sama teks yang
diisi manual, jadi rawan typo/inkonsistensi ejaan antar SPPG/sekolah -- kalau ini jadi
masalah nyata pas dipakai, upgrade ke dropdown dari daftar wilayah resmi (Kemendagri)
adalah langkah lanjutan yang jelas.

**6. Redesign Suara Anak / Child Voice Interface** (`src/lib/suara-anak.ts`,
`SuaraAnakForm`, `/api/anak/feedback`): teks intro + semua pertanyaan/opsi/emoji
disalin **verbatim** dari spek tim. Perubahan utama: 2 pertanyaan biner lama
(suka/habis ya-tidak) jadi 3-pilihan (`PenilaianAnak`, `KondisiHabis`) + follow-up
multi-select kondisional (`alasanSuka` kalau suka; `alasanKurangSuka` kalau
biasa/tidak suka; `alasanTidakHabis` kalau ada sisa), pertanyaan baru "kondisi kemasan"
(`KondisiKemasan`), & pertanyaan penutup "ada yang mau diperbaiki" (teks bebas) diganti
jadi multi-select + "Lainnya" (`perbaikanDiinginkan`, teks lainnya reuse field lama
`catatanPerbaikan`). **Field lama `suka`/`habis` (Boolean) TETAP dipertahankan &
dihitung OTOMATIS dari field baru saat create** (`suka = penilaian !== "tidak_suka"`,
`habis = kondisiHabis === "habis"`) -- `src/lib/triangulasi.ts` yang baca kedua field
itu SENGAJA gak disentuh sama sekali biar agregasi triangulasi lama tetap jalan persis
kayak sebelumnya. Data lama (submit sebelum revisi ini) otomatis fallback ke boolean
legacy di semua tempat yang nampilin data ini (`FeedbackAnakViewer`, `/api/dinas/
analitik`).

**7. Dashboard Statistik Dinas** (`DinasStatistik`, konsumsi `GET /api/dinas/
analitik?bulan=&tahun=&provinsi=&kabupatenKota=&jenjang=`) -- satu endpoint gabungan
biar filter diterapkan konsisten ke semua bagian: ketepatan waktu (rata-rata jam kirim/
terima pagi-siang + distribusi 3-bucket), % porsi diterima vs dikirim (bulanan), rekap
refleksi mingguan sekolah (breakdown persentase per item kendala + rata-rata skala
persepsi), data Suara Anak (breakdown penilaian/kondisi habis + top alasan disukai/
ingin diperbaiki), rata-rata rating orang tua, & "Data Dinas". **Judgment call buat
"Data Dinas"** (spek asli cuma nyebut nama metrik tanpa definisi persis):
  - **% sekolah melakukan pelaporan** = sekolah yang punya >=1 distribusi dgn status
    udah dikonfirmasi (`diterima`/`bermasalah`, bukan cuma `dikirim` & didiemin) dalam
    periode filter, dibagi total sekolah yang cocok filter.
  - **% sekolah terpantau** = superset dari pelaporan -- sekolah yang punya >=1
    distribusi TERCATAT sama sekali (SPPG udah kirim, terlepas udah dikonfirmasi atau
    belum) dalam periode itu.
  - **% kendala ditindaklanjuti** = `FlagTriangulasi` (masalah yang kedeteksi OTOMATIS
    oleh sistem triangulasi) yang statusnya udah bergerak dari "terbuka", dibagi total
    flag di periode itu.
  - **% laporan diselesaikan** = `Pengaduan` (komplain yang diajukan MANUAL oleh
    sekolah/orangtua) yang statusnya "selesai", dibagi total pengaduan di periode itu.
  Kalau definisi resminya beda, keempatnya gampang diubah di
  `src/app/api/dinas/analitik/route.ts` (bagian "Data Dinas", ada komentar sama persis
  di kode).
- Rating orang tua discope lewat anak-anak mereka yang sekolahnya cocok filter (model
  `Rating` orang tua gak nyimpen `sekolahId` langsung, cuma `orangtuaId` -- lihat
  komentar di model `Rating`).

**Kolom & model Prisma baru (BANYAK) -- WAJIB jalanin `npx prisma generate && npx
prisma db push` lagi lokal sebelum testing.** Model baru: `PersetujuanOrangtua`,
`RefleksiMingguan`. Enum baru: `PenilaianAnak`, `KondisiHabis`, `KondisiKemasan`,
`KetepatanWaktu`. Field baru: `Sppg`/`Sekolah.provinsi`/`kabupatenKota`,
`Distribusi.ketepatanWaktu`, dan ~9 field baru di `FeedbackAnak`. Semua nullable/ada
default di level DB biar data lama gak rusak.

### Hasil Usability Testing Des 2026 -- Tema A: Portal Orang Tua

Kompilasi hasil UT dari tim Prof Elly & Teh Lingga (pakar, orang tua, anak) dikerjakan
**per tema, 1 PR per tema**. Tema A = semua butir Portal Orang Tua (Tinggi/Sedang/Rendah).
Butir yang butuh keputusan kebijakan diisi default dulu (*judgment call*) -- daftar
pertanyaannya buat tim ada di **`docs/pertanyaan-tim-tema-a.md`** (ditulis seolah butirnya
masih ditahan, lengkap dengan default yang dipakai & lokasi kodenya).

**Temuan saat audit:** portal orang tua sebelumnya cuma nampilin field menu LEGACY
(`deskripsi` + gizi flat) -- menu item-per-item (`MenuItem`, revisi 14 Sep) gak tampil sama
sekali ke orang tua. Sekarang pakai `MenuItem` (fallback ke `deskripsi` utk menu lama).

**Yang berubah:**
- **Dashboard jadi 4 tab** (`orangtua-dashboard.tsx` + `src/components/orangtua/`):
  *Beranda* (ringkasan per anak: menu hari ini, konfirmasi, Suara Anak, rating, tombol
  "Laporkan masalah"), *Menu* (kalender menu realisasi per bulan), *Pengaduan*, *Profil Anak*
  (data dasar/statis terpisah dari aktivitas harian -- masukan pakar).
- **Menu harian**: tanggal + waktu makan + jam kirim/terima, label "Menu terakhir" kalau
  belum ada menu hari ini (dibanding dlm WIB dari `waktuKirim`), komponen menu, foto, ringkasan
  gizi per siklus (`RingkasanGiziSiklus`) dgn label "belum diverifikasi ahli gizi".
- **Persetujuan**: penjelasan penggunaan data anak (wajib dicentang "sudah membaca", teks di
  `src/lib/info-data-anak.ts`), arti tiap pilihan bersedia/tidak, **bisa diubah kapan aja** dari
  Profil Anak, tiap submit dicatat di `RiwayatPersetujuan` (append-only). No. HP di formulir
  disinkron ke `Orangtua.noWa` (dipakai notifikasi WA). Anak yg "tidak bersedia": konfirmasi
  penerimaan disembunyikan & ditolak API (409), menu tetap tampil sbg informasi.
- **Alergi & disabilitas per anak diisi orang tua** (`KebutuhanKhususSiswa`, checklist
  dikelompokkan alergi/intoleransi/pantangan + disabilitas A-E + "lainnya"). Diisi sekali di
  formulir awal, diubah di Profil Anak (gak diminta ulang). **Rekap otomatis**
  (`rekapDariSiswa()` di `src/lib/kebutuhan-khusus.ts`) tampil di panel SPPG & form Sekolah
  sbg "dari orang tua", **berdampingan** (bukan dijumlah) dgn input manual sekolah -- input
  manual sekarang mencatat nama petugas (`Sekolah.kebutuhanKhususDiubahOleh`). Persetujuan lama
  yg alerginya masih teks bebas tetap kebaca & diminta melengkapi checklist di Profil Anak.
- **Pengaduan** (`src/lib/pengaduan.ts`): jenis (masukan/keluhan/**insiden**), kategori, anak
  terkait, **nomor tiket** `PGD-000123` (`Pengaduan.nomor`, record lama otomatis kebagian
  nomor), **penanggung jawab** otomatis (insiden -> Dinas, lainnya -> SPPG), & **tanggapan**
  tindak lanjut yg diisi Dinas di panel Kelola Pengaduan (insiden terbuka disorot merah &
  diurut paling atas). SPPG tujuan sekarang diturunkan server-side dari sekolah anak.
- **Suara Anak di portal orang tua**: jawaban anak sendiri (14 hari) + ringkasan agregat
  sekolah (min. 5 jawaban biar gak ketebak), plus **klarifikasi** orang tua yg disimpan
  terpisah (`KlarifikasiFeedbackAnak`) -- jawaban asli anak gak pernah diubah. Form Suara Anak
  nambahin info "jawabanmu bisa dilihat orang tuamu" (teks intro verbatim tim gak diubah).
- **Notifikasi** (`src/lib/notifikasi.ts`, lonceng di `DashboardShell` utk semua peran):
  menu baru dikirim -> ortu di sekolah itu; pengaduan baru -> SPPG/Dinas; status/tanggapan
  pengaduan berubah -> pelapor. In-app selalu aktif. **Email (Resend) & WhatsApp (Meta Cloud
  API) aktif otomatis kalau env var-nya diisi & valid** -- lihat `.env.example` (file ini dulu
  ke-ignore `.gitignore`, sekarang di-commit). Diisi tapi salah format = kanal mati + warning
  di log. Kanal eksternal dikirim lewat `after()` jadi gak memperlambat response.

**Belum dibangun (sengaja, lihat pertanyaan tim):** menu rencana/siklus bulanan & verifikasi
ahli gizi (Tema D, bareng bank menu), daftar anak tidak ikut program utk sekolah/SPPG
(Tema B), info harga (prioritas Rendah, eksploratif), hotline/CS.

**Kolom & tabel Prisma baru -- WAJIB `npx prisma generate && npx prisma db push` lokal.**
Model baru: `RiwayatPersetujuan`, `KebutuhanKhususSiswa`, `KlarifikasiFeedbackAnak`,
`Notifikasi`. Enum baru: `JenisPengaduan`, `PenanggungJawabPengaduan`. Field baru di
`PersetujuanOrangtua`, `Pengaduan`, `Sekolah`. Semua aditif (cuma
`persetujuan_orangtua.ada_alergi` yg jadi nullable) -- SQL lengkapnya di
`docs/migrasi/2026-12-tema-a-portal-orangtua.sql`.

### Hasil Usability Testing Des 2026 -- Tema B + F: Portal Sekolah & lintas peran

Lanjutan Tema A (PR terpisah, di atas branch Tema A). Default kebijakan & pertanyaan untuk tim:
**`docs/pertanyaan-tim-tema-b-f.md`**. Pertanyaan Tema D+E (SPPG & Dinas) sudah disiapkan lebih
awal di **`docs/pertanyaan-tim-tema-d-e.md`**.

**Portal Sekolah -- modul terpisah** (`sekolah-dashboard.tsx` + `src/components/sekolah/`):
*Penerimaan Harian* (badge jumlah menunggu), *Refleksi Mingguan* (penanda belum diisi), *Profil
Sekolah*, *Pengaduan & Rating*. Tombol "Laporkan masalah" di header; pengaduan diberi keterangan
"isi hanya bila ada masalah" & pakai jenis/kategori/tiket yg sama dgn orang tua.

**Pencatatan penerimaan** (`src/lib/penerimaan.ts`, dipakai bareng konfirmasi & koreksi):
- Operator cukup mencatat **jam tiba** (tombol "Tiba sekarang"); zona waktu ikut data sekolah.
  **Keterlambatan dinilai sistem dari jadwal acuan sekolah** (`Sekolah.jadwalTerimaPagi/Siang`,
  diatur Dinas) -- `Distribusi.jadwalTerima` (snapshot) & `terlambatMenit`. Tanpa jadwal: fallback ke
  selisih kirim->terima (perilaku lama). Cek batas 4 jam BGN tetap terpisah.
- **Rekonsiliasi porsi** (`src/lib/rekonsiliasi.ts`): layak + tidak layak + tidak diterima = dikirim
  (satuan porsi), dicek live di form & di server. Isian tak konsisten ditolak; selisih valid bikin
  status Bermasalah + catatan otomatis (ikut triangulasi).
- **Draf otomatis** per perangkat (`useDraft`, localStorage) utk form penerimaan & refleksi.
- **Koreksi data dgn jejak audit** (`KoreksiDistribusi`): sekolah mengajukan + alasan, Dinas
  setujui/tolak (panel "Verifikasi Koreksi Data"); data awal gak pernah ditimpa. Komplain manual
  sekolah tetap dipertahankan saat koreksi angka disetujui.
- Konfirmasi dobel (2 tab/dobel klik) ditolak 409 lewat update bersyarat.

**Kamus status lintas peran** (`src/lib/status.ts`, `<StatusChip>`/`<KamusStatus>` dgn penjelasan
"?" di semua portal): label distribusi dirapikan (*Menunggu konfirmasi sekolah* = proses; *Diterima
sesuai* / *Bermasalah* = hasil). Pengaduan + status **Diverifikasi** & **Tidak terbukti** (wajib alasan);
transisi divalidasi server. "% laporan diselesaikan" di statistik ikut menghitung tidak terbukti.

**Jenjang = data registrasi** (`Sekolah.jenjangList`, panel Dinas "Registrasi Sekolah"): bisa >1
jenjang (yayasan); sekolah cuma lihat read-only (pemilih jenjang di form sekolah dihapus). SPPG
memilih jenjang sasaran per menu (`MenuHarian.jenjang`) dari jenjang terdaftar saja -- evaluasi gizi
BGN mengikuti jenjang menu. Filter statistik Dinas mencakup sekolah multi-jenjang.

**Lain-lain:** sekolah melihat **nama + kelas anak yg tidak ikut program** & progres persetujuan
ortu; SPPG cuma jumlahnya (+ pengingat di form upload). Refleksi mingguan diberi **label dimensi** &
**fakta minggu ini** di samping butir keterlambatan (teks butir tetap verbatim).
`GET /api/sppg/pengaduan` dirampingkan (dulu ikut kirim no. WA ortu ke SPPG). Suara Anak dobel
serentak sekarang 409, bukan 500 (ketemu lewat uji beban).

**Uji beban:** `bun run uji-beban -- --base <url> --pengguna 200` (`scripts/uji-beban.mjs`); hasil
& temuan di **`docs/uji-beban.md`** (0% gagal di 200 pengguna serentak, lokal).

**Kolom & tabel Prisma baru -- WAJIB `npx prisma generate && npx prisma db push` lokal.** Model baru
`KoreksiDistribusi` (+ enum `StatusKoreksi`), 2 nilai baru di `StatusPengaduan`, field baru di
`Sekolah`, `MenuHarian`, `Distribusi`. SQL: `docs/migrasi/2026-12-tema-bf-sekolah.sql` (jalankan
setelah migrasi Tema A).

### Hasil Usability Testing Des 2026 -- Tema C: Suara Anak

Default kebijakan & pertanyaan untuk tim: **`docs/pertanyaan-tim-tema-c.md`**.

**Halaman `/suara-anak` jadi alur bertahap** (`suara-anak-form.tsx` + `src/components/suara-anak/`):
NIS/NISN -> **beranda anak** (`GET /api/anak/sesi`: menu yg dinilai + foto + gizi ringkas, level &
poin, papan partisipasi kelas, "Kata kalian & tindak lanjutnya") -> pilih **siapa yg mengisi**
(sendiri / dibantu guru / dibantu orang tua, + panduan pendamping yg wajib dicentang) -> penilaian
**ATAU "Laporkan masalah"** -> layar apresiasi + progres. Teks pertanyaan verbatim tim tetap; yg
baru: petunjuk netral di pertanyaan terbuka, kolom "lainnya" jadi teks panjang (500 karakter), versi
pertanyaan mingguan (`TEKS_MINGGUAN`).

**Mode harian / mingguan per sekolah** (`Sekolah.modeSuaraAnak`, diatur Dinas di Registrasi
Sekolah): harian = 1x per anak per menu; mingguan = 1x per anak per minggu (`FeedbackAnak.mode`,
`periodeMulai`, `distribusiId` jadi nullable; constraint unik `[siswaId, periodeMulai]`). Entri
mingguan gak ikut triangulasi per-distribusi, tapi masuk statistik & ringkasan.

**Pendampingan & validitas:** `FeedbackAnak.caraMengisi` (sendiri / dibantu_guru / dibantu_ortu /
luring_sekolah) + `dicatatOlehUserId`; ringkasan menampilkan "% diisi sendiri". Logika simpan
dipakai bareng 3 jalur di `src/lib/suara-anak-server.ts`: publik, **portal ortu** ("Isi Suara Anak
bersama anak", `POST /api/orangtua/suara-anak`), & **input luring sekolah** (`POST
/api/sekolah/suara-anak/luring`). Lama pengisian dicatat (`durasiDetik`, target <= 5 menit).

**Laporan masalah dari anak** (`POST /api/anak/laporan`): jalur insidental kapan saja, masuk ke
sistem pengaduan yg sama (`Pengaduan.dariSiswa`, nomor tiket, PJ otomatis -- rambut/ulat/basi/sakit
= insiden ke Dinas). Pelapor tampil "Siswa (anonim)", identitas cuma utk admin.

**Penerima hasil:** tab **Suara Anak** di portal Sekolah (ringkasan agregat, partisipasi per
kelas, QR + tautan utk ditempel di kelas, daftar siswa belum mengisi & input luring) dan SPPG
(ringkasan per sekolah & per menu). SPPG menulis **pengumuman tindak lanjut**
(`PengumumanTindakLanjut`) -> Dinas menyetujui (panel "Pengumuman Tindak Lanjut untuk Siswa") ->
tampil di beranda anak. Semua ringkasan tanpa identitas & minimal 5 jawaban
(`src/lib/suara-anak-agregat.ts`).

**Gamifikasi penuh** (`src/lib/gamifikasi.ts`): poin dari PARTISIPASI saja (10/pengisian, kritik
= poin sama), 5 level/karakter, papan antarkelas berdasarkan % partisipasi (tanpa nama/isi jawaban).

Lain-lain: penjelasan penggunaan data di formulir persetujuan ortu menyebut Suara Anak sukarela &
gak memengaruhi nilai; viewer Dinas menandai cara mengisi & mode, peringatan lokasi cuma utk
pengisian lewat HP di sekolah. Dependency baru: `qrcode`.

**Kolom & tabel Prisma baru -- WAJIB `npx prisma generate && npx prisma db push` lokal.** SQL:
`docs/migrasi/2026-12-tema-c-suara-anak.sql` (jalankan setelah migrasi Tema A & B+F).

### Hasil Usability Testing Des 2026 -- Tema D: Portal SPPG

Jawaban tim: `RESPON_PERTANYAAN_ALDIAN.docx`. Default kebijakan & pertanyaan lanjutan:
**`docs/pertanyaan-tim-tema-d.md`**.

**Bank menu per SPPG + persetujuan ahli gizi** (tab **Bank Menu**, `src/components/sppg/bank-menu-sppg.tsx`):
- Model `BankMenu` + `BankMenuItem`.
- Ada 5 status: Draft, Menunggu verifikasi, Revisi, Disetujui, Ditolak. Definisinya ada di
  `KAMUS_STATUS.bankMenu`.
- Foto referensi wajib sebelum diajukan.
- Revisi/Ditolak wajib disertai alasan, yang ditampilkan di kartu menu.
- Item yang sudah disetujui tidak bisa diubah. Perubahan dilakukan lewat **"Buat versi baru"** (`versi`).
- Riwayat append-only (`RiwayatBankMenu`, berisi snapshot JSON) mendokumentasikan master data dari waktu ke waktu.

**Mode Ahli Gizi** (tab **Verifikasi Ahli Gizi**):
- Ahli gizi bagian dari SPPG, jadi tidak ada akun baru. Persetujuan memakai **PIN 6 digit** terpisah
  (`Sppg.pinAhliGiziHash`, bcrypt).
- Setelah 5 kali salah, PIN terkunci 15 menit.
- Setiap keputusan mencatat nama ahli gizi.
- Lupa PIN: Dinas → Profil Wilayah SPPG → "Reset PIN Ahli Gizi".

**Rencana menu bulanan** (tab **Rencana Bulanan**, `RencanaMenu`):
- Rencana dipilih dari bank menu yang sudah disetujui, per tanggal × pagi/siang × jenjang
  (opsional).
- Rencana ditampilkan ke orang tua.

**Unggah menu harian** (`src/lib/menu-harian-server.ts`):
- Menu dipilih dari bank, lalu item & foto referensi terisi otomatis dan menu ditandai **"Diverifikasi
  ahli gizi"**.
- Menu di luar bank tetap bisa dikirim, tapi otomatis menjadi usulan bank menu (Menunggu
  verifikasi).
- Kalau menu berbeda dari rencana di tanggal & waktu makan yang sama, menu ditandai **substitusi**
  dan **alasan wajib diisi** (`OPSI_ALASAN_SUBSTITUSI`).
- Zona waktu SPPG diatur Dinas (`Sppg.zonaWaktu`) dan dikunci di form.
- Foto aktual harian opsional, dikompres di browser ke ≤300 KB (`src/lib/kompres-foto.ts`). Server
  menolak file >1 MB atau yang bukan gambar.

**Lacak distribusi seperti lacak paket** (`src/lib/tracking.ts`, `src/components/tracking-distribusi.tsx`):
- Ada 6 tahap: Menu direncanakan → Makanan sedang disiapkan → Pemeriksaan & pengemasan → Dalam
  perjalanan → Diterima sekolah → Dibagikan kepada anak, plus blok **Informasi perubahan menu**
  (rencana vs aktual + alasan).
- SPPG mencatat tahap 2–4 (`POST /api/sppg/distribusi/[id]/tahap`).
- Sekolah mencatat tahap 6 ("Sudah dibagikan ke anak", `POST /api/sekolah/distribusi/[id]/dibagikan`).
- Tracking tampil di portal ortu, sekolah, dan SPPG.

**Portal ortu:**
- Tab Menu menampilkan **Rencana vs Realisasi** per tanggal, dengan badge "Berbeda dari rencana" &
  alasannya.
- Foto aktual dibedakan dari foto referensi.

**SPPG:** tab **Sekolah Dilayani** menampilkan nama, jenjang, jadwal & zona waktu. Aturan dari tim:
1 sekolah dilayani 1 SPPG.

**Keamanan:**
- Respons yang menyertakan SPPG memakai select `SPPG_AMAN` (`src/lib/prisma.ts`), jadi hash PIN
  tidak pernah ikut terkirim.
- Dinas cuma melihat `pinDiatur`.

**Kolom & tabel Prisma baru -- WAJIB `npx prisma generate && npx prisma db push` lokal.**
- SQL: `docs/migrasi/2026-12-tema-d-sppg.sql` (jalankan setelah migrasi Tema C).
- Seed menambahkan 3 contoh bank menu yang sudah disetujui.

### Hasil Usability Testing Des 2026 -- Tema E: Dashboard Dinas

Jawaban tim: `RESPON_PERTANYAAN_ALDIAN.docx`. Default kebijakan & pertanyaan lanjutan:
**`docs/pertanyaan-tim-tema-e.md`**.

**Dashboard indikator 3 tab** (tab **Indikator**, `src/components/dinas/dashboard-indikator.tsx`):
- Tab *Harian*, *Bulanan*, dan *Capaian & tren antarwilayah*. Isinya indikator resmi dari tim,
  ditulis apa adanya (definisi, periode, satuan, sumber data) di `src/lib/indikator.ts`, plus cara
  sistem menghitungnya (`rumus`). Tombol ⓘ di tiap kartu/grafik menampilkan definisinya.
- Perhitungan ada di `src/lib/indikator-server.ts`, endpoint `GET /api/dinas/dashboard?tab=...`.
- Filter provinsi / kabupaten-kota / jenjang. Statistik bulanan lama tetap ada di bawah tab Bulanan.
- Grafik SVG tanpa library (`src/components/ui/grafik.tsx`), dengan aturan:
  - satu warna seri (`--viz-series-1`, dicek di mode terang & gelap);
  - tooltip saat hover dan tampilan tabel untuk tiap grafik;
  - perbandingan antarwilayah memakai batang horizontal + tabel;
  - lebar mengikuti layar, jadi teks tetap terbaca di HP.

**Kepatuhan pengisian & pengingat berjenjang** (`src/lib/kepatuhan.ts`, `src/lib/kepatuhan-server.ts`):
- Batas pengisian:
  - Konfirmasi penerimaan paling lambat **2 jam setelah perkiraan tiba** (jadwal sekolah; kalau
    tidak ada, jam berangkat/kirim SPPG).
  - Refleksi mingguan paling lambat **Senin 12.00** waktu sekolah.
- Status per sekolah: **Lengkap / Belum diisi / Terlambat** (`KAMUS_STATUS.kepatuhan`). Tujuannya agar
  laporan yang kosong tidak terbaca sebagai "tidak ada masalah".
  - Dinas: tab **Kepatuhan**.
  - Sekolah: banner di portal.
- Eskalasi pengingat:
  - Begitu terlambat: operator sekolah.
  - Lewat 24 jam: **kepala sekolah** (email/WA, kontaknya diisi sekolah di tab Profil).
  - Lewat 48 jam: **Dinas**.
- Tiap level dikirim sekali saja (`PengingatKepatuhan`, unik per jenis+ref+level).

**Pengingat dijalankan tiap jam lewat GitHub Actions** (`.github/workflows/kepatuhan.yml`), karena
Vercel Hobby cuma boleh cron harian. Workflow memanggil `POST /api/cron/kepatuhan` dengan header
`Authorization: Bearer <CRON_SECRET>`. Tanpa `CRON_SECRET` di server, endpoint menjawab 503. Kalau
secret salah, jawabannya 401. Pengaturan:
1. Buat secret acak, misalnya `openssl rand -hex 32`.
2. Simpan sebagai env **`CRON_SECRET`** di Vercel (Production; Preview kalau perlu), lalu redeploy.
3. Simpan juga di GitHub → Settings → Secrets and variables → Actions:
   - **`CRON_SECRET`** (nilai yang sama);
   - **`APP_URL`**, misalnya `https://mbg-test.vercel.app` (tanpa garis miring di akhir).
4. Uji dari tab Actions → "Pengingat kepatuhan" → *Run workflow*.

**Alert insiden keamanan pangan** (`src/lib/alert-insiden.ts`):
- Saat insiden dilaporkan (oleh sekolah, orang tua, atau anak), alert **Laporan awal** langsung
  dikirim ke:
  - akun Dinas dan SPPG (di aplikasi);
  - WA SPPG;
  - **Kontak Instansi** aktif di wilayah sekolah. Puskesmas, Dinkes, Disdik dan BGN dikelola di
    Pengelolaan → *Kontak Instansi*. Kontak tanpa wilayah menerima semua alert.
- Isi alert:
  - sekolah & lokasi, waktu, jenis;
  - jumlah terdampak (field opsional di form insiden);
  - status;
  - siapa yang menindaklanjuti.
- Saat Dinas memverifikasi insiden, **tingkat keparahan wajib diisi** (ringan/sedang/berat). Status
  insiden berubah jadi **Terkonfirmasi** dan alert kedua dikirim.
- Jejak penerima & kanal tersimpan di `AlertInsiden` dan tampil di panel **Alert Insiden** di atas
  Dashboard Dinas.

**Impor siswa Excel/CSV** (`src/lib/impor-siswa.ts`, `src/components/impor-siswa.tsx`):
- Bisa dari sekolah (tab Profil) atau Dinas (Pengelolaan, pilih sekolah).
- Format mengikuti ekspor peserta didik Dapodik: header boleh diawali baris judul. Kolom yang dibaca
  hanya *Nama*, *NISN* (atau *NIPD*), dan *Rombel Saat Ini*/Kelas.
- Alur: pratinjau → laporan baris bermasalah (NISN bukan 10 digit, ganda, nama kosong, terdaftar di
  sekolah lain) → simpan baris yang valid. Siswa yang sudah ada diperbarui berdasarkan NISN.
- CSV boleh memakai `,` atau `;`. Template bisa diunduh.
- Data orang tua **tidak** diimpor; sesuai jawaban tim, data itu diverifikasi sekolah.

**Transparansi publik:**
- Indikator 3 tab yang sama dalam bentuk agregat (`/api/publik/stats?tab=...`).
- Ringkasan per sekolah hanya berisi nama, wilayah, porsi, dan ketepatan.
- Agregat tindak lanjut pengaduan: diterima / diproses / selesai.
- Insiden yang ditampilkan **hanya yang sudah terkonfirmasi**.
- Tidak ada nama siswa/ortu, isi laporan, atau klaim sanksi.

**Kolom & tabel Prisma baru -- WAJIB `npx prisma generate && npx prisma db push` lokal.**
- SQL: `docs/migrasi/2026-12-tema-e-dinas.sql` (jalankan setelah migrasi Tema D).
- Dependensi baru: `read-excel-file` (parsing .xlsx di browser).
