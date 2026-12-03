import {
  OPSI_ALASAN_KURANG_SUKA,
  OPSI_ALASAN_SUKA,
  OPSI_ALASAN_TIDAK_HABIS,
  OPSI_PERBAIKAN,
  type OpsiSuaraAnak,
} from "@/lib/suara-anak";

// Ringkasan agregat Suara Anak utk SPPG, Sekolah, & halaman anak (UT Des 2026, Tema C).
// Cuma angka & top alasan -- TANPA identitas anak. Ditampilkan cuma kalau minimal
// AGREGAT_MIN jawaban (biar jawaban individu gak bisa ditebak), sama dgn portal ortu.
export const AGREGAT_MIN = 5;

export type EntriAgregat = {
  suka: boolean;
  habis: boolean;
  penilaian: string | null;
  kondisiHabis: string | null;
  kondisiKemasan: string | null;
  alasanSuka: string[];
  alasanKurangSuka: string[];
  alasanTidakHabis: string[];
  perbaikanDiinginkan: string[];
  caraMengisi: string;
};

const persen = (n: number, t: number) => (t ? Math.round((n / t) * 100) : 0);

function top(lists: string[][], opsi: OpsiSuaraAnak[], n = 3) {
  const hitung: Record<string, number> = {};
  for (const l of lists) for (const v of l) hitung[v] = (hitung[v] ?? 0) + 1;
  return Object.entries(hitung)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([v, jml]) => ({ value: v, label: opsi.find((o) => o.value === v)?.label ?? v, jumlah: jml }));
}

export function ringkasSuaraAnak(entri: EntriAgregat[]) {
  const total = entri.length;
  if (total < AGREGAT_MIN) return { total, cukup: false as const };
  // Data lama (sebelum redesign 20 Sep) cuma punya boolean suka/habis -> fallback.
  const pen = entri.map((e) => e.penilaian ?? (e.suka ? "suka" : "tidak_suka"));
  const hab = entri.map((e) => e.kondisiHabis ?? (e.habis ? "habis" : "sisa_banyak"));
  return {
    total,
    cukup: true as const,
    penilaian: {
      suka: persen(pen.filter((v) => v === "suka").length, total),
      biasa: persen(pen.filter((v) => v === "biasa").length, total),
      tidak_suka: persen(pen.filter((v) => v === "tidak_suka").length, total),
    },
    habis: {
      habis: persen(hab.filter((v) => v === "habis").length, total),
      sisa_sedikit: persen(hab.filter((v) => v === "sisa_sedikit").length, total),
      sisa_banyak: persen(hab.filter((v) => v === "sisa_banyak").length, total),
    },
    kemasanKurangBersih: persen(entri.filter((e) => e.kondisiKemasan === "kurang_bersih").length, total),
    topDisukai: top(entri.map((e) => e.alasanSuka), OPSI_ALASAN_SUKA),
    topKurangDisukai: top(entri.map((e) => e.alasanKurangSuka), OPSI_ALASAN_KURANG_SUKA),
    topAlasanSisa: top(entri.map((e) => e.alasanTidakHabis), OPSI_ALASAN_TIDAK_HABIS),
    topPerbaikan: top(
      entri.map((e) => e.perbaikanDiinginkan.filter((v) => v !== "sudah_cukup_baik")),
      OPSI_PERBAIKAN
    ),
    // Pakar: jangan anggap jawaban dibantu identik dgn suara langsung anak -> dilaporkan.
    persenDiisiSendiri: persen(entri.filter((e) => e.caraMengisi === "sendiri").length, total),
  };
}

export type RingkasanSuaraAnak = ReturnType<typeof ringkasSuaraAnak>;

export const SELECT_AGREGAT = {
  suka: true,
  habis: true,
  penilaian: true,
  kondisiHabis: true,
  kondisiKemasan: true,
  alasanSuka: true,
  alasanKurangSuka: true,
  alasanTidakHabis: true,
  perbaikanDiinginkan: true,
  caraMengisi: true,
} as const;
