// Redesign Suara Anak / Child Voice Interface (feedback tim Prof Elly, 20 Sep) --
// ganti 2 pertanyaan biner (suka/habis: ya-tidak) jadi 3-pilihan + pertanyaan
// follow-up multi-select kondisional, plus pertanyaan baru "kondisi kemasan", plus
// pertanyaan penutup "ada yang mau diperbaiki" diganti dari teks bebas jadi
// multi-select + "Lainnya". Semua teks & emoji verbatim dari markdown yang dikasih
// tim -- JANGAN diubah tanpa konfirmasi ulang.
//
// Value enum (penilaian/kondisiHabis/kondisiKemasan) match Prisma enum PenilaianAnak /
// KondisiHabis / KondisiKemasan di schema. Opsi multi-select (alasan*/perbaikan*)
// disimpan sbg array kode string (bukan enum Prisma) krn sifatnya cuma daftar
// checkbox tetap, bukan domain value yang perlu integritas enum DB -- lihat
// FeedbackAnak.alasanSuka dkk (String[] @default([])).
//
// FeedbackAnak.suka & .habis (boolean legacy) TETAP dipertahankan buat backward-compat
// src/lib/triangulasi.ts (gak diubah logicnya) -- dihitung OTOMATIS di API route saat
// create: suka = (penilaian !== "tidak_suka"), habis = (kondisiHabis === "habis").

export const INTRO_SUARA_ANAK =
  "Website Suara Anak ini dirancang agar peserta didik dapat memberi umpan balik langsung atas menu makan siang harian dalam Program Makan Bergizi Gratis. Data ini menjadi input harian bagi Satuan Pelayanan Pemenuhan Gizi (SPPG) untuk menilai penerimaan menu dan tingkat sisa makanan per hari. Jawabanmu membantu sekolah membuat makanan yang lebih enak, nyaman, dan sesuai dengan kebutuhan anak.";

// Tambahan UT Des 2026 (BUKAN teks verbatim tim -- teks di atas tetap utuh): sejak orang
// tua bisa lihat jawaban anaknya sendiri di portal orang tua, anak perlu dikasih tahu.
export const INFO_JAWABAN_DILIHAT_ORTU =
  "Jawabanmu bisa dilihat oleh orang tuamu di Portal Orang Tua. Guru dan teman tidak bisa melihat jawabanmu. Kritik dan keluhanmu tidak akan membuatmu dihukum.";

export type OpsiSuaraAnak = {
  value: string;
  label: string;
  // true = opsi ini butuh input teks tambahan ("Lainnya: ___") kalau dipilih.
  butuhTeksLainnya?: boolean;
};

// --- 1. Penilaian menu (ganti "Suka gak menunya?") -------------------------------

export const PERTANYAAN_PENILAIAN = "Hari ini kamu suka makanannya?";

export const OPSI_PENILAIAN: OpsiSuaraAnak[] = [
  { value: "suka", label: "😊 Suka" },
  { value: "biasa", label: "😐 Biasa saja" },
  { value: "tidak_suka", label: "🙁 Tidak suka" },
];

// Follow-up kalau penilaian = "suka".
export const PERTANYAAN_ALASAN_SUKA = "Bagian mana yang kamu suka? Bisa pilih lebih dari satu.";

export const OPSI_ALASAN_SUKA: OpsiSuaraAnak[] = [
  { value: "rasa_enak", label: "❤️ Rasanya enak" },
  { value: "porsi_pas", label: "🍚 Porsinya pas" },
  { value: "sayur_enak", label: "🥗 Sayurannya enak" },
  { value: "lauk_enak", label: "🍗 Lauknya enak" },
  { value: "buah_enak", label: "🍊 Buahnya enak" },
  { value: "bau_enak", label: "👃 Baunya enak" },
  { value: "tampilan_menarik", label: "✨ Tampilannya menarik" },
];

// Follow-up kalau penilaian = "biasa" ATAU "tidak_suka".
export const PERTANYAAN_ALASAN_KURANG_SUKA = "Kalau ada yang kurang kamu suka, kenapa? Bisa pilih lebih dari satu.";

export const OPSI_ALASAN_KURANG_SUKA: OpsiSuaraAnak[] = [
  { value: "rasa_kurang_enak", label: "😋 Rasanya kurang enak" },
  { value: "kurang_asin_terlalu_asin", label: "🧂 Kurang asin / terlalu asin" },
  { value: "terlalu_pedas", label: "🌶️ Terlalu pedas" },
  { value: "tekstur_kurang_enak", label: "🍚 Teksturnya kurang enak" },
  { value: "bau_kurang_enak", label: "👃 Baunya kurang enak" },
  { value: "tidak_suka_jenis_makanan", label: "🥗 Tidak suka jenis makanannya" },
  { value: "porsi_terlalu_banyak", label: "🍽️ Porsinya terlalu banyak" },
  { value: "porsi_terlalu_sedikit", label: "🍚 Porsinya terlalu sedikit" },
  { value: "kurang_hangat", label: "🌡️ Makanannya kurang hangat" },
  { value: "lainnya", label: "💬 Lainnya", butuhTeksLainnya: true },
];

export function tampilkanAlasanSuka(penilaian: string | null): boolean {
  return penilaian === "suka";
}

export function tampilkanAlasanKurangSuka(penilaian: string | null): boolean {
  return penilaian === "biasa" || penilaian === "tidak_suka";
}

// --- 2. Kondisi habis (ganti "Makanannya habis gak?") -----------------------------

export const PERTANYAAN_KONDISI_HABIS = "Makanannya kamu habiskan?";

export const OPSI_KONDISI_HABIS: OpsiSuaraAnak[] = [
  { value: "habis", label: "🍽️ Habis" },
  { value: "sisa_sedikit", label: "🥄 Masih tersisa sedikit" },
  { value: "sisa_banyak", label: "🍱 Masih tersisa banyak" },
];

// Follow-up kalau kondisiHabis != "habis" (masih ada sisa, sedikit ataupun banyak).
export const PERTANYAAN_ALASAN_TIDAK_HABIS = "Kenapa makanannya tidak habis? Bisa pilih lebih dari satu.";

export const OPSI_ALASAN_TIDAK_HABIS: OpsiSuaraAnak[] = [
  { value: "rasa_kurang_cocok", label: "😐 Rasanya kurang cocok" },
  { value: "porsi_terlalu_banyak", label: "🍚 Porsinya terlalu banyak" },
  { value: "tidak_suka_jenis_makanan", label: "🥗 Tidak suka jenis makanannya" },
  { value: "terlalu_pedas", label: "🌶️ Terlalu pedas" },
  { value: "terlalu_asin", label: "🧂 Terlalu asin" },
  { value: "lauk_sayur_kurang_suka", label: "🍗 Lauk/sayur kurang saya suka" },
  { value: "tidak_sempat", label: "⏰ Tidak sempat menghabiskan" },
  { value: "kurang_enak_setelah_makan", label: "🤢 Merasa kurang enak setelah makan" },
  { value: "lainnya", label: "Lainnya", butuhTeksLainnya: true },
];

export function tampilkanAlasanTidakHabis(kondisiHabis: string | null): boolean {
  return kondisiHabis === "sisa_sedikit" || kondisiHabis === "sisa_banyak";
}

// --- 3. Kondisi kemasan (pertanyaan baru) -----------------------------------------

export const PERTANYAAN_KONDISI_KEMASAN = "Bagaimana kondisi makanan saat kamu menerimanya?";

export const OPSI_KONDISI_KEMASAN: OpsiSuaraAnak[] = [
  { value: "bersih_rapi", label: "🙂 Bersih dan rapi" },
  { value: "cukup_bersih", label: "😐 Cukup bersih" },
  { value: "kurang_bersih", label: "🙁 Kurang bersih" },
];

// --- 4. Perbaikan diinginkan (ganti "Ada yang mau diperbaiki? (opsional)") --------
// catatanPerbaikan (field lama, satu-satunya field teks bebas versi lama) di-reuse
// jadi teks "Lainnya" pelengkap multi-select ini -- lihat komentar di schema.prisma.

export const PERTANYAAN_PERBAIKAN =
  "Kalau boleh mengubah satu hal dari makanan hari ini, kamu ingin apa?";

export const OPSI_PERBAIKAN: OpsiSuaraAnak[] = [
  { value: "porsi", label: "🍚 Porsinya" },
  { value: "rasa", label: "😋 Rasanya" },
  { value: "jenis_sayur", label: "🥗 Jenis sayur" },
  { value: "jenis_lauk", label: "🍗 Jenis lauk" },
  { value: "buah", label: "🍎 Buah" },
  { value: "suhu_makanan", label: "🌡️ Suhu makanan" },
  { value: "tampilan_makanan", label: "✨ Tampilan makanan" },
  { value: "sudah_cukup_baik", label: "👍 Sudah cukup baik" },
  { value: "lainnya", label: "💬 Lainnya", butuhTeksLainnya: true },
];

// =====================================================================================
// UT Des 2026 -- Tema C. Semua teks di bawah ini BUKAN verbatim tim (teks verbatim di
// atas tetap utuh) -- draf developer, lihat docs/pertanyaan-tim-tema-c.md.
// =====================================================================================

// Petunjuk netral pertanyaan terbuka (pakar: "perjelas aspek yang ingin digali ... pastikan
// contoh tidak mengarahkan anak pada jawaban tertentu").
export const PETUNJUK_PERBAIKAN = "Boleh tentang rasa, jenis menu, jumlah porsi, atau variasi makanan.";

// Versi mingguan dari pertanyaan yg sama (mode mingguan: menilai menu sepekan).
export const TEKS_MINGGUAN: Record<string, string> = {
  [PERTANYAAN_PENILAIAN]: "Minggu ini kamu suka makanannya?",
  [PERTANYAAN_KONDISI_HABIS]: "Minggu ini makanannya biasanya kamu habiskan?",
  [PERTANYAAN_KONDISI_KEMASAN]: "Minggu ini bagaimana kondisi makanan saat kamu menerimanya?",
  [PERTANYAAN_PERBAIKAN]: "Kalau boleh mengubah satu hal dari makanan minggu ini, kamu ingin apa?",
};

export function teksPertanyaan(teks: string, mode: "harian" | "mingguan") {
  return mode === "mingguan" ? (TEKS_MINGGUAN[teks] ?? teks) : teks;
}

// Batas panjang teks "Lainnya" (anak minta ruang uraian lebih panjang).
export const MAKS_TEKS_LAINNYA = 500;

// --- Cara mengisi & pendampingan -------------------------------------------------------
export type CaraMengisi = "sendiri" | "dibantu_guru" | "dibantu_ortu" | "luring_sekolah";

export const LABEL_CARA_MENGISI: Record<CaraMengisi, string> = {
  sendiri: "Diisi sendiri",
  dibantu_guru: "Dibantu guru",
  dibantu_ortu: "Dibantu orang tua",
  luring_sekolah: "Dicatat sekolah (luring)",
};

export const OPSI_CARA_MENGISI_PUBLIK: { value: CaraMengisi; emoji: string; label: string; deskripsi: string }[] = [
  { value: "sendiri", emoji: "🙋", label: "Aku isi sendiri", deskripsi: "Kamu baca & jawab sendiri" },
  { value: "dibantu_guru", emoji: "🧑‍🏫", label: "Dibantu guru", deskripsi: "Guru membacakan, kamu yang menjawab" },
  { value: "dibantu_ortu", emoji: "👪", label: "Dibantu orang tua", deskripsi: "Orang tua membacakan, kamu yang menjawab" },
];

// Panduan pendamping (pakar: "pendamping membacakan/mengetik jawaban tanpa menggantikan
// pendapat anak ... tidak mengarahkan pilihan").
export const PANDUAN_PENDAMPING: string[] = [
  "Bacakan pertanyaan dan pilihan jawaban apa adanya.",
  "Biarkan anak memilih sendiri. Jangan menyarankan atau mengoreksi jawabannya.",
  "Kalau anak tidak tahu atau tidak mau menjawab, tidak apa-apa. Jangan dipaksa.",
  "Tulis kritik anak apa adanya, termasuk yang kurang enak didengar.",
  "Jawaban yang dibantu ditandai dan dihitung terpisah dari jawaban yang diisi sendiri.",
];

export const PERNYATAAN_PENDAMPING =
  "Saya hanya membacakan/membantu mengetik, dan jawaban berasal dari anak tanpa saya arahkan.";

// --- Laporan masalah dari anak (jalur insidental, terpisah dari penilaian rutin) ------
// Dipetakan ke kategori & jenis pengaduan yg sama (src/lib/pengaduan.ts): masalah keamanan
// pangan -> insiden (ke Dinas), lainnya -> keluhan (ke SPPG).
export const KATEGORI_LAPORAN_ANAK: {
  value: string;
  emoji: string;
  label: string;
  kategoriPengaduan: string;
  jenis: "keluhan" | "insiden";
}[] = [
  { value: "rambut_benda_asing", emoji: "🪮", label: "Ada rambut / benda asing", kategoriPengaduan: "benda_asing", jenis: "insiden" },
  { value: "ulat_serangga", emoji: "🐛", label: "Ada ulat / serangga", kategoriPengaduan: "benda_asing", jenis: "insiden" },
  { value: "basi_bau", emoji: "🤢", label: "Basi / bau tidak enak", kategoriPengaduan: "kesegaran", jenis: "insiden" },
  { value: "sakit", emoji: "🤒", label: "Aku/teman sakit setelah makan", kategoriPengaduan: "gangguan_kesehatan", jenis: "insiden" },
  { value: "kemasan_kotor", emoji: "📦", label: "Wadah kotor / rusak", kategoriPengaduan: "kebersihan", jenis: "keluhan" },
  { value: "porsi_kurang", emoji: "🍚", label: "Porsi kurang / tidak kebagian", kategoriPengaduan: "porsi", jenis: "keluhan" },
  { value: "lainnya", emoji: "💬", label: "Masalah lain", kategoriPengaduan: "lainnya", jenis: "keluhan" },
];

// --- Apresiasi setelah kirim (pakar: "akui partisipasi, jangan janji usul pasti dipakai")
export const PESAN_APRESIASI = [
  "Makasih udah jujur! Pendapatmu dibaca pengelola makanan.",
  "Keren! Suaramu ikut membantu makanan di sekolahmu jadi lebih baik.",
  "Terima kasih sudah berbagi. Setiap jawaban penting, termasuk kritik.",
];
