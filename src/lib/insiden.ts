// Label & helper insiden (Tema E) yg aman dipakai di komponen klien (tanpa prisma).

export type TahapAlert = "laporan_awal" | "terkonfirmasi";

export const LABEL_TAHAP_INSIDEN: Record<TahapAlert, string> = {
  laporan_awal: "Laporan awal",
  terkonfirmasi: "Terkonfirmasi",
};

export const LABEL_KEPARAHAN: Record<string, string> = { ringan: "Ringan", sedang: "Sedang", berat: "Berat" };

export const LABEL_INSTANSI: Record<string, string> = {
  sppg: "SPPG",
  puskesmas: "Puskesmas",
  dinkes: "Dinas Kesehatan",
  disdik: "Dinas Pendidikan",
  bgn: "BGN",
  lainnya: "Lainnya",
};

export function tahapInsiden(p: { terkonfirmasiAt: Date | string | null }): TahapAlert {
  return p.terkonfirmasiAt ? "terkonfirmasi" : "laporan_awal";
}
