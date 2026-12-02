import { itemGagal, ringkasanItemGagal } from "@/lib/bgn-checklist";
import { hitungKetepatan, type HasilKetepatan } from "@/lib/ketepatan-waktu";
import { rekonsiliasi, type HasilRekonsiliasi } from "@/lib/rekonsiliasi";

// Aturan hasil penerimaan sekolah -- dipakai BERSAMA oleh konfirmasi pertama
// (/api/sekolah/konfirmasi) & persetujuan koreksi oleh Dinas (/api/dinas/koreksi/[id]),
// biar koreksi menghasilkan status/catatan/klasifikasi yg konsisten dgn input awal.
//
// Distribusi jadi "bermasalah" kalau: ada item WAJIB checklist BGN gagal, waktu tiba > 4
// jam sejak dikirim (aturan BGN), ATAU (UT Des 2026) ada selisih porsi -- porsi tidak
// diterima / tidak layak (lihat src/lib/rekonsiliasi.ts).
export const BATAS_JAM_BGN = 4;

export type InputPenerimaan = {
  waktuTerima: Date;
  porsiDiterimaUmum: number;
  porsiDiterimaKhusus: number;
  layakCount: number;
  tidakLayakCount: number;
  checklistBgn: Record<string, boolean>;
};

export type KonteksDistribusi = {
  waktuKirim: Date | null;
  porsiUmum: number | null;
  porsiKhusus: number | null;
  jumlahPorsi: number;
  untukWaktu: "pagi" | "siang" | null;
  jadwalTerimaPagi: string | null;
  jadwalTerimaSiang: string | null;
  zonaWaktu: string | null;
};

export type HasilPenerimaan = {
  galat: string[];
  rekon: HasilRekonsiliasi;
  ketepatan: HasilKetepatan;
  bermasalah: boolean;
  catatan: string | null;
};

export function hitungHasilPenerimaan(input: InputPenerimaan, ctx: KonteksDistribusi): HasilPenerimaan {
  // Menu lama tanpa pecahan umum/khusus: anggap semua porsi "umum".
  const dikirimUmum = ctx.porsiUmum ?? (ctx.porsiKhusus == null ? ctx.jumlahPorsi : 0);
  const dikirimKhusus = ctx.porsiKhusus ?? 0;
  const rekon = rekonsiliasi({
    dikirimUmum,
    dikirimKhusus,
    diterimaUmum: input.porsiDiterimaUmum,
    diterimaKhusus: input.porsiDiterimaKhusus,
    layak: input.layakCount,
    tidakLayak: input.tidakLayakCount,
  });

  const galat = [...rekon.galat];
  if (ctx.waktuKirim && input.waktuTerima.getTime() < ctx.waktuKirim.getTime()) {
    galat.push("Waktu tiba tidak boleh lebih awal dari waktu kirim SPPG.");
  }

  const masalah: string[] = [];
  if (ctx.waktuKirim) {
    const selisihJam = (input.waktuTerima.getTime() - ctx.waktuKirim.getTime()) / 3_600_000;
    if (selisihJam > BATAS_JAM_BGN) {
      masalah.push(`Waktu terima melebihi batas ${BATAS_JAM_BGN} jam sejak dikirim (selisih ${selisihJam.toFixed(1)} jam).`);
    }
  }
  if (itemGagal(input.checklistBgn).length > 0) masalah.push(ringkasanItemGagal(input.checklistBgn));
  masalah.push(...rekon.masalah);

  const ketepatan = hitungKetepatan({
    waktuTiba: input.waktuTerima,
    waktuKirim: ctx.waktuKirim,
    untukWaktu: ctx.untukWaktu,
    jadwalPagi: ctx.jadwalTerimaPagi,
    jadwalSiang: ctx.jadwalTerimaSiang,
    zona: ctx.zonaWaktu,
  });

  return {
    galat,
    rekon,
    ketepatan,
    bermasalah: masalah.length > 0,
    catatan: masalah.length > 0 ? masalah.join(" ") : null,
  };
}

// Field distribusi yg boleh dikoreksi + snapshot-nya (dataLama/dataUsulan KoreksiDistribusi).
export const FIELD_KOREKSI = [
  "waktuTerima",
  "porsiDiterimaUmum",
  "porsiDiterimaKhusus",
  "layakCount",
  "tidakLayakCount",
] as const;

export const LABEL_FIELD_KOREKSI: Record<(typeof FIELD_KOREKSI)[number], string> = {
  waktuTerima: "Waktu tiba",
  porsiDiterimaUmum: "Porsi diterima (umum)",
  porsiDiterimaKhusus: "Porsi diterima (khusus)",
  layakCount: "Jumlah layak",
  tidakLayakCount: "Jumlah tidak layak",
};

export type DataKoreksi = {
  waktuTerima: string;
  porsiDiterimaUmum: number;
  porsiDiterimaKhusus: number;
  layakCount: number;
  tidakLayakCount: number;
};
