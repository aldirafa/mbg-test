import { TZ_OFFSET, TZ_TIMEZONE, isoKeTanggalJam, type Tz } from "@/lib/waktu";

// Klasifikasi ketepatan waktu kirim->terima (revisi feedback 20 Sep). TERPISAH dari
// aturan 4 jam checklist BGN (src/lib/bgn-checklist.ts, item "batas_waktu_4_jam") --
// itu tetap cek keamanan pangan/kelayakan konsumsi, gak diganti sama sekali. Field
// ini murni buat rekap statistik ketepatan waktu distribusi di dashboard Dinas.
//
// JUDGMENT CALL: tim cuma kasih satu angka acuan ("Terlambat > 15 menit"), tanpa angka
// "tepat waktu" atau tingkat keparahan lain. Threshold yang dipakai di sini:
//   <= 15 menit           -> tepat_waktu
//   > 15 menit s/d 30 menit -> terlambat_ringan
//   > 30 menit             -> terlambat_berat
// Ini disederhanakan jadi 3 klasifikasi (Bab 6.2 dsb minta 3-bucket: "Tepat waktu",
// "Terlambat <= 15 menit", "Terlambat > 15 menit") tapi dipecah 2 di sisi "terlambat"
// biar rekap Dinas lebih informatif (bisa gampang digabung balik jadi 2-bucket kalau
// mau strict ke spesifikasi asli -- lihat README). Gampang diubah kalau tim kasih
// angka resmi lain.
export type KlasifikasiKetepatanWaktu = "tepat_waktu" | "terlambat_ringan" | "terlambat_berat";

export const LABEL_KETEPATAN_WAKTU: Record<KlasifikasiKetepatanWaktu, string> = {
  tepat_waktu: "Tepat waktu (≤ 15 menit)",
  terlambat_ringan: "Terlambat 15–30 menit",
  terlambat_berat: "Terlambat > 30 menit",
};

const AMBANG_RINGAN_MENIT = 15;
const AMBANG_BERAT_MENIT = 30;

// selisih dalam menit antara waktuKirim & waktuTerima (keduanya ISO string / Date).
// Kalau waktuTerima < waktuKirim (data ga wajar), tetep diklasifikasi dari nilai
// absolut selisihnya -- validasi urutan waktu itu tanggung jawab pemanggil.
export function klasifikasiKetepatanWaktu(
  waktuKirim: string | Date,
  waktuTerima: string | Date
): KlasifikasiKetepatanWaktu {
  const kirim = typeof waktuKirim === "string" ? new Date(waktuKirim) : waktuKirim;
  const terima = typeof waktuTerima === "string" ? new Date(waktuTerima) : waktuTerima;
  const selisihMenit = Math.abs(terima.getTime() - kirim.getTime()) / 60000;

  if (selisihMenit <= AMBANG_RINGAN_MENIT) return "tepat_waktu";
  if (selisihMenit <= AMBANG_BERAT_MENIT) return "terlambat_ringan";
  return "terlambat_berat";
}

// --- UT Des 2026: keterlambatan berbasis JADWAL ACUAN sekolah -----------------------
// Pakar: "operator sekolah cukup mencatat jam kedatangan; klasifikasi terlambat/tidak
// dilakukan sistem berdasarkan jadwal acuan". Jadwal = Sekolah.jadwalTerimaPagi/Siang
// ("HH:MM", waktu lokal Sekolah.zonaWaktu), diatur Dinas. Ambang yg sama (15/30 menit)
// dipakai, tapi dihitung dari JADWAL (tiba lebih awal = tepat waktu), bukan dari jam kirim.
// Kalau jadwal belum diatur, pemanggil fallback ke klasifikasiKetepatanWaktu() di atas.


export const POLA_JAM = /^([01]\d|2[0-3]):[0-5]\d$/;

export function normalisasiZona(z: string | null | undefined): Tz {
  return z === "WITA" || z === "WIT" ? z : "WIB";
}

// Jadwal acuan pada TANGGAL LOKAL waktu tiba, mis. tiba 2 Des 10:20 WIB + jadwal "10:00"
// -> 2 Des 10:00 WIB.
export function jadwalPadaTanggal(waktuTiba: Date, jadwal: string, zona: Tz): Date {
  const { tanggal } = isoKeTanggalJam(waktuTiba.toISOString(), TZ_TIMEZONE[zona]);
  return new Date(`${tanggal}T${jadwal}:00${TZ_OFFSET[zona]}`);
}

export function klasifikasiDariSelisih(terlambatMenit: number): KlasifikasiKetepatanWaktu {
  if (terlambatMenit <= AMBANG_RINGAN_MENIT) return "tepat_waktu";
  if (terlambatMenit <= AMBANG_BERAT_MENIT) return "terlambat_ringan";
  return "terlambat_berat";
}

export type HasilKetepatan = {
  ketepatanWaktu: KlasifikasiKetepatanWaktu | null;
  jadwalTerima: Date | null;
  terlambatMenit: number | null;
  dasar: "jadwal" | "kirim" | null;
};

// Satu pintu dipakai konfirmasi sekolah, koreksi, & preview di UI.
export function hitungKetepatan(opts: {
  waktuTiba: Date;
  waktuKirim: Date | null;
  untukWaktu: "pagi" | "siang" | null;
  jadwalPagi: string | null;
  jadwalSiang: string | null;
  zona: string | null;
}): HasilKetepatan {
  const jadwal = opts.untukWaktu === "pagi" ? opts.jadwalPagi : opts.untukWaktu === "siang" ? opts.jadwalSiang : null;
  if (jadwal && POLA_JAM.test(jadwal)) {
    const jadwalTerima = jadwalPadaTanggal(opts.waktuTiba, jadwal, normalisasiZona(opts.zona));
    const terlambatMenit = Math.round((opts.waktuTiba.getTime() - jadwalTerima.getTime()) / 60000);
    return { ketepatanWaktu: klasifikasiDariSelisih(terlambatMenit), jadwalTerima, terlambatMenit, dasar: "jadwal" };
  }
  if (opts.waktuKirim) {
    return {
      ketepatanWaktu: klasifikasiKetepatanWaktu(opts.waktuKirim, opts.waktuTiba),
      jadwalTerima: null,
      terlambatMenit: null,
      dasar: "kirim",
    };
  }
  return { ketepatanWaktu: null, jadwalTerima: null, terlambatMenit: null, dasar: null };
}

export function teksSelisihJadwal(terlambatMenit: number): string {
  if (terlambatMenit === 0) return "tepat sesuai jadwal";
  const abs = Math.abs(terlambatMenit);
  const durasi = abs >= 60 ? `${Math.floor(abs / 60)} jam ${abs % 60} menit` : `${abs} menit`;
  return terlambatMenit > 0 ? `${durasi} setelah jadwal` : `${durasi} sebelum jadwal`;
}
