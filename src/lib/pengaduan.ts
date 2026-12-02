// Kategori, jenis, nomor tiket, & aturan penanggung jawab pengaduan (UT Des 2026, orang
// tua): "bedakan masukan, keluhan mutu, dan laporan insiden keamanan pangan agar
// eskalasinya tepat" + "nomor tiket, tanggal penerimaan, status, unit penanggung jawab,
// dan ringkasan tindak lanjut". Aturan PJ & daftar kategori = judgment call, lihat
// docs/pertanyaan-tim-tema-a.md.

export type JenisPengaduan = "masukan" | "keluhan" | "insiden";
export type PenanggungJawab = "sppg" | "dinas";

export const JENIS_PENGADUAN: { value: JenisPengaduan; label: string; deskripsi: string }[] = [
  {
    value: "masukan",
    label: "Masukan",
    deskripsi: "Saran perbaikan, mis. variasi atau komposisi menu",
  },
  {
    value: "keluhan",
    label: "Keluhan mutu",
    deskripsi: "Rasa, porsi, kesegaran, kebersihan, atau menu tidak sesuai",
  },
  {
    value: "insiden",
    label: "Insiden keamanan pangan",
    deskripsi: "Makanan basi, benda asing, atau anak sakit setelah makan -- langsung ke Dinas",
  },
];

export const KATEGORI_PENGADUAN: { value: string; label: string }[] = [
  { value: "rasa", label: "Rasa (terlalu asin, hambar, dll)" },
  { value: "porsi", label: "Porsi (terlalu sedikit/banyak)" },
  { value: "kesegaran", label: "Kesegaran (kurang segar, basi)" },
  { value: "kebersihan", label: "Kebersihan makanan/wadah" },
  { value: "benda_asing", label: "Benda asing (rambut, ulat, dll)" },
  { value: "kesesuaian_menu", label: "Menu tidak sesuai info/rencana" },
  { value: "variasi", label: "Variasi & komposisi menu" },
  { value: "gangguan_kesehatan", label: "Anak sakit/alergi setelah makan" },
  { value: "data_anak", label: "Data anak tidak sesuai" },
  { value: "lainnya", label: "Lainnya" },
];

export const KODE_KATEGORI_PENGADUAN = KATEGORI_PENGADUAN.map((k) => k.value);

export function labelKategori(kode: string | null | undefined): string | null {
  if (!kode) return null;
  return KATEGORI_PENGADUAN.find((k) => k.value === kode)?.label ?? kode;
}

export function labelJenis(jenis: string | null | undefined): string | null {
  if (!jenis) return null;
  return JENIS_PENGADUAN.find((j) => j.value === jenis)?.label ?? jenis;
}

// Insiden keamanan pangan langsung ke Dinas; sisanya ke SPPG (Dinas tetap lihat semua
// lewat panel Kelola Pengaduan). Belum ada eskalasi otomatis ke BGN.
export function tentukanPenanggungJawab(jenis: JenisPengaduan): PenanggungJawab {
  return jenis === "insiden" ? "dinas" : "sppg";
}

export const LABEL_PENANGGUNG_JAWAB: Record<PenanggungJawab, string> = {
  sppg: "SPPG (dipantau Dinas)",
  dinas: "Dinas",
};

// Nomor tiket tampilan, mis. 123 -> "PGD-000123".
export function formatNomorTiket(nomor: number): string {
  return `PGD-${String(nomor).padStart(6, "0")}`;
}
