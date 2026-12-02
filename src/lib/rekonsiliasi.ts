// Rekonsiliasi porsi penerimaan (UT Des 2026, pakar: "total dikirim = total diterima +
// bermasalah + status lain yang didefinisikan secara eksklusif ... jelaskan satuan hitung").
// Satuan: PORSI. Setiap porsi yg dikirim SPPG masuk TEPAT SATU kategori:
//   layak + tidak layak + tidak diterima (kurang) = dikirim
// dgn layak + tidak layak = diterima. Dipakai server (validasi) & client (preview live).

export type InputPorsi = {
  dikirimUmum: number;
  dikirimKhusus: number;
  diterimaUmum: number;
  diterimaKhusus: number;
  layak: number;
  tidakLayak: number;
};

export type HasilRekonsiliasi = {
  dikirim: number;
  diterima: number;
  layak: number;
  tidakLayak: number;
  kurang: number;
  // Pelanggaran aturan -> konfirmasi ditolak (harus dibetulkan dulu).
  galat: string[];
  // Data valid tapi ada selisih -> distribusi ditandai bermasalah (masuk triangulasi).
  masalah: string[];
};

export function rekonsiliasi(p: InputPorsi): HasilRekonsiliasi {
  const dikirim = p.dikirimUmum + p.dikirimKhusus;
  const diterima = p.diterimaUmum + p.diterimaKhusus;
  const kurang = Math.max(0, dikirim - diterima);
  const galat: string[] = [];
  const masalah: string[] = [];

  if (p.diterimaUmum > p.dikirimUmum) {
    galat.push(`Porsi umum diterima (${p.diterimaUmum}) melebihi yang dikirim SPPG (${p.dikirimUmum}).`);
  }
  if (p.diterimaKhusus > p.dikirimKhusus) {
    galat.push(`Porsi khusus diterima (${p.diterimaKhusus}) melebihi yang dikirim SPPG (${p.dikirimKhusus}).`);
  }
  if (p.layak + p.tidakLayak !== diterima) {
    galat.push(
      `Jumlah layak (${p.layak}) + tidak layak (${p.tidakLayak}) = ${p.layak + p.tidakLayak}, harus sama dengan porsi diterima (${diterima}).`
    );
  }

  if (galat.length === 0) {
    if (kurang > 0) masalah.push(`${kurang} porsi tidak diterima (dikirim ${dikirim}, diterima ${diterima}).`);
    if (p.tidakLayak > 0) masalah.push(`${p.tidakLayak} porsi tidak layak konsumsi.`);
  }

  return { dikirim, diterima, layak: p.layak, tidakLayak: p.tidakLayak, kurang, galat, masalah };
}
