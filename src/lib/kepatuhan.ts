import { POLA_JAM, jadwalPadaTanggal, normalisasiZona } from "@/lib/ketepatan-waktu";
import { TZ_OFFSET } from "@/lib/waktu";

// Kepatuhan pengisian sekolah (UT Des 2026, Tema E). Jawaban tim:
//  - Konfirmasi penerimaan makanan maks. 2 jam setelah ESTIMASI kedatangan.
//  - Refleksi mingguan maks. Senin pukul 12.00 (untuk minggu sebelumnya).
//  - Pengingat pertama ke operator sekolah; terlambat > 24 jam -> kepala sekolah ikut
//    dikabari; > 48 jam -> eskalasi ke Dinas Kabupaten/Kota.
//  - Tampilkan flag/status + notifikasi.
// Fungsi di file ini murni (tanpa DB) supaya gampang diuji & dipakai di UI.

export const BATAS_KONFIRMASI_JAM = 2;
export const JAM_BATAS_REFLEKSI = "12:00";
const JAM = 3600_000;

export type LevelPengingat = 1 | 2 | 3;
export const ESKALASI: { level: LevelPengingat; setelahJam: number; penerima: string }[] = [
  { level: 1, setelahJam: 0, penerima: "Operator sekolah" },
  { level: 2, setelahJam: 24, penerima: "Kepala sekolah" },
  { level: 3, setelahJam: 48, penerima: "Dinas Kabupaten/Kota" },
];

export type StatusKepatuhan = "lengkap" | "belum_diisi" | "terlambat";

// Estimasi kedatangan = jadwal acuan sekolah (jam tiba pagi/siang, diatur Dinas) pada
// tanggal lokal pengiriman; kalau SPPG baru berangkat setelah jadwal, pakai jam berangkat.
// Tanpa jadwal: jam berangkat (tahap "Dalam perjalanan", Tema D), lalu jam kirim.
export function estimasiTiba(
  d: { waktuKirim: Date | null; berangkatAt: Date | null; untukWaktu: "pagi" | "siang" | null },
  s: { jadwalTerimaPagi: string | null; jadwalTerimaSiang: string | null; zonaWaktu: string | null }
): Date | null {
  const acuan = d.berangkatAt ?? d.waktuKirim;
  if (!acuan) return null;
  const jadwal = d.untukWaktu === "pagi" ? s.jadwalTerimaPagi : d.untukWaktu === "siang" ? s.jadwalTerimaSiang : null;
  if (jadwal && POLA_JAM.test(jadwal)) {
    const j = jadwalPadaTanggal(acuan, jadwal, normalisasiZona(s.zonaWaktu));
    return j.getTime() >= acuan.getTime() ? j : acuan;
  }
  return acuan;
}

export function batasKonfirmasi(estimasi: Date): Date {
  return new Date(estimasi.getTime() + BATAS_KONFIRMASI_JAM * JAM);
}

// periodeMulai = Senin minggu yg direfleksikan (YYYY-MM-DD, @db.Date). Batasnya Senin
// BERIKUTNYA pukul 12.00 waktu lokal sekolah.
export function batasRefleksi(periodeMulai: Date, zonaWaktu: string | null): Date {
  const senin = new Date(periodeMulai.getTime() + 7 * 24 * JAM).toISOString().slice(0, 10);
  return new Date(`${senin}T${JAM_BATAS_REFLEKSI}:00${TZ_OFFSET[normalisasiZona(zonaWaktu)]}`);
}

// Level pengingat yg sudah jatuh tempo utk keterlambatan sebesar ini (0 = belum lewat batas).
export function levelJatuhTempo(batas: Date, sekarang: Date): 0 | LevelPengingat {
  const lewatJam = (sekarang.getTime() - batas.getTime()) / JAM;
  if (lewatJam <= 0) return 0;
  return ESKALASI.filter((e) => lewatJam > e.setelahJam).at(-1)!.level;
}

export function statusKepatuhan(sudahDiisi: boolean, batas: Date | null, sekarang: Date): StatusKepatuhan {
  if (sudahDiisi) return "lengkap";
  if (batas && sekarang.getTime() > batas.getTime()) return "terlambat";
  return "belum_diisi";
}
