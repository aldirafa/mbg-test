// Bank menu SPPG (Tema D, UT Des 2026). Alur dari jawaban tim:
//   Draft -> Menunggu verifikasi -> (Revisi -> Menunggu verifikasi) -> Disetujui / Ditolak
// Item bank menu disetujui SEKALI oleh ahli gizi internal SPPG; rencana bulanan & menu
// harian cukup memilih item yg sudah disetujui. Lihat docs/pertanyaan-tim-tema-d.md.

export type StatusBankMenu = "draft" | "menunggu_verifikasi" | "revisi" | "disetujui" | "ditolak";

export const URUTAN_STATUS_BANK_MENU: StatusBankMenu[] = [
  "draft",
  "menunggu_verifikasi",
  "revisi",
  "disetujui",
  "ditolak",
];

// Status yg boleh diedit SPPG (isi menu). Mengedit menu "disetujui" = bikin versi baru
// yg kembali ke draft (lihat api/sppg/bank-menu/[id]) supaya persetujuan lama gak
// "ikut" ke isi yg sudah berubah.
export const BOLEH_DIEDIT: StatusBankMenu[] = ["draft", "revisi", "disetujui", "ditolak"];
export const BOLEH_DIAJUKAN: StatusBankMenu[] = ["draft", "revisi"];

export type KeputusanAhliGizi = "disetujui" | "revisi" | "ditolak";

// Alasan substitusi menu (rencana vs realisasi). JUDGMENT CALL -- daftar awal, lihat
// pertanyaan tim. "lainnya" wajib disertai keterangan.
export const OPSI_ALASAN_SUBSTITUSI = [
  { value: "stok_tidak_tersedia", label: "Stok bahan tidak tersedia" },
  { value: "kualitas_bahan", label: "Kualitas bahan tidak memenuhi syarat" },
  { value: "harga_pasokan", label: "Harga/pasokan berubah" },
  { value: "kondisi_darurat", label: "Kondisi darurat (alat/dapur/listrik)" },
  { value: "penyesuaian_kebutuhan_khusus", label: "Penyesuaian kebutuhan khusus/alergi" },
  { value: "lainnya", label: "Lainnya" },
] as const;

export type AlasanSubstitusi = (typeof OPSI_ALASAN_SUBSTITUSI)[number]["value"];

export function labelAlasanSubstitusi(v: string | null | undefined): string {
  return OPSI_ALASAN_SUBSTITUSI.find((o) => o.value === v)?.label ?? (v || "-");
}

type ItemSnapshot = {
  siklus: number;
  namaMenu: string;
  energi: number;
  karbohidrat: number;
  lemak: number;
  proteinHewani: number;
  proteinNabati: number;
  pakaiPanganLokal: boolean;
  panganLokalRincian: string | null;
  sumber: string | null;
};

export type BankMenuSnapshot = {
  nama: string;
  jenjang: string | null;
  untukWaktu: string | null;
  deskripsi: string | null;
  fotoUrl: string | null;
  versi: number;
  items: ItemSnapshot[];
};

export function snapshotBankMenu(m: {
  nama: string;
  jenjang: string | null;
  untukWaktu: string | null;
  deskripsi: string | null;
  fotoUrl: string | null;
  versi: number;
  items: ItemSnapshot[];
}): BankMenuSnapshot {
  return {
    nama: m.nama,
    jenjang: m.jenjang,
    untukWaktu: m.untukWaktu,
    deskripsi: m.deskripsi,
    fotoUrl: m.fotoUrl,
    versi: m.versi,
    items: m.items.map((it) => ({
      siklus: it.siklus,
      namaMenu: it.namaMenu,
      energi: it.energi,
      karbohidrat: it.karbohidrat,
      lemak: it.lemak,
      proteinHewani: it.proteinHewani,
      proteinNabati: it.proteinNabati,
      pakaiPanganLokal: it.pakaiPanganLokal,
      panganLokalRincian: it.panganLokalRincian,
      sumber: it.sumber,
    })),
  };
}

// Sidik isi menu (nama item terurut) -- dipakai buat deteksi substitusi kalau SPPG gak
// milih bank menu yg sama dgn rencana tapi isinya sama persis.
export function sidikItem(items: { namaMenu: string }[]): string {
  return items
    .map((i) => i.namaMenu.trim().toLowerCase())
    .sort()
    .join("|");
}
