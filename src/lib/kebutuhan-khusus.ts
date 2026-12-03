// Kategori disabilitas & alergi/pantangan buat data entry sekolah (revisi rapat tim,
// 14 Sep). Disimpen di Sekolah.disabilitasData / Sekolah.alergiData sbg JSON dgn shape:
//   { [kodeKategori]: { jumlah: number, catatan?: string } }
// "catatan" opsional -- dipake sekolah buat keterangan tambahan per kategori (mis. nama
// anak, tingkat keparahan, dll), gak wajib diisi.

export type EntriKebutuhanKhusus = {
  jumlah: number;
  catatan?: string;
};

export type DataKebutuhanKhusus = Record<string, EntriKebutuhanKhusus>;

// Klasifikasi disabilitas anak sekolah Indonesia (Permendikbud/rujukan pendidikan
// khusus): A = tunanetra, B = tunarungu, C = tunagrahita, D = tunadaksa,
// E = tunalaras. (Kategori G/multi-disabilitas ada di sumber tapi gak diminta user.)
export const KATEGORI_DISABILITAS: { kode: string; label: string; deskripsi: string }[] = [
  { kode: "A", label: "Tunanetra", deskripsi: "Gangguan penglihatan" },
  { kode: "B", label: "Tunarungu", deskripsi: "Gangguan pendengaran" },
  { kode: "C", label: "Tunagrahita", deskripsi: "Hambatan intelektual" },
  { kode: "D", label: "Tunadaksa", deskripsi: "Hambatan fisik/motorik" },
  { kode: "E", label: "Tunalaras", deskripsi: "Hambatan emosi & perilaku" },
];

// Jenis kondisi makanan (UT Des 2026, orang tua: "pembedaan alergi, intoleransi, dan
// pantangan"). Alergi = reaksi imun (bisa fatal), intoleransi = gangguan cerna, pantangan =
// dihindari krn alasan lain (medis/keluarga). Dipakai buat ngelompokin checklist ortu.
export type JenisKondisiMakanan = "alergi" | "intoleransi" | "pantangan";

export const LABEL_JENIS_KONDISI: Record<JenisKondisiMakanan, { label: string; deskripsi: string }> = {
  alergi: { label: "Alergi", deskripsi: "Reaksi tubuh yang bisa berbahaya (gatal, sesak, bengkak) walau sedikit" },
  intoleransi: { label: "Intoleransi", deskripsi: "Gangguan pencernaan (mual, kembung, diare) setelah makan" },
  pantangan: { label: "Pantangan", deskripsi: "Dihindari karena alasan medis atau keluarga" },
};

// Alergi/pantangan makanan umum -- gabungan "Big 9" alergen FARE (yg paling sering
// jadi standar rujukan internasional) + contoh yg dikasih user sendiri (nasi,
// intoleransi laktosa/gluten, telur, kacang-kacangan -- beberapa udah overlap dgn Big 9
// tapi tetep dicantumin biar istilahnya familiar buat user lokal). "buah" ditambah dari
// hasil UT Des 2026 (contoh orang tua: alergi nangka).
export const KATEGORI_ALERGI: { kode: string; label: string; jenis: JenisKondisiMakanan }[] = [
  { kode: "susu", label: "Alergi susu / produk olahan susu", jenis: "alergi" },
  { kode: "laktosa", label: "Intoleransi laktosa", jenis: "intoleransi" },
  { kode: "telur", label: "Alergi telur", jenis: "alergi" },
  { kode: "kacang_tanah", label: "Alergi kacang tanah", jenis: "alergi" },
  { kode: "kacang_pohon", label: "Alergi kacang-kacangan (kenari, almond, mete, dll)", jenis: "alergi" },
  { kode: "kedelai", label: "Alergi kedelai", jenis: "alergi" },
  { kode: "gandum", label: "Alergi gandum", jenis: "alergi" },
  { kode: "gluten", label: "Intoleransi gluten", jenis: "intoleransi" },
  { kode: "makanan_laut_kerang", label: "Alergi makanan laut berkulit keras (udang, kepiting, dll)", jenis: "alergi" },
  { kode: "ikan", label: "Alergi ikan", jenis: "alergi" },
  { kode: "wijen", label: "Alergi wijen", jenis: "alergi" },
  { kode: "buah", label: "Alergi buah tertentu (mis. nangka)", jenis: "alergi" },
  { kode: "nasi", label: "Alergi/pantangan nasi", jenis: "pantangan" },
];

export const KODE_DISABILITAS = KATEGORI_DISABILITAS.map((k) => k.kode);
export const KODE_ALERGI = KATEGORI_ALERGI.map((k) => k.kode);

// Rekap jumlah siswa per kategori dari profil per-anak yg diisi orang tua
// (KebutuhanKhususSiswa) -- UT Des 2026: "input orang tua menjadi sumber data individual;
// sistem menghitung rekap otomatis untuk sekolah/SPPG". Cuma angka, tanpa nama anak.
export type RekapOrangtua = {
  disabilitas: Record<string, number>;
  alergi: Record<string, number>;
  // Jumlah anak yg ngisi teks "lainnya" (isinya gak direkap, cuma dihitung).
  lainnya: number;
  // Jumlah anak yg profilnya udah diisi orang tua (termasuk yg "tidak ada").
  totalAnakTerdata: number;
};

export function rekapDariSiswa(
  profil: { alergi: string[]; disabilitas: string[]; lainnya: string | null }[]
): RekapOrangtua {
  const rekap: RekapOrangtua = { disabilitas: {}, alergi: {}, lainnya: 0, totalAnakTerdata: profil.length };
  for (const p of profil) {
    for (const kode of p.disabilitas) rekap.disabilitas[kode] = (rekap.disabilitas[kode] ?? 0) + 1;
    for (const kode of p.alergi) rekap.alergi[kode] = (rekap.alergi[kode] ?? 0) + 1;
    if (p.lainnya?.trim()) rekap.lainnya += 1;
  }
  return rekap;
}
