// Tracking distribusi ala lacak paket (Tema D, UT Des 2026 -- usulan tim: "kayak di Shopee").
// Tahapan diturunkan dari timestamp Distribusi; dipakai sama di portal ortu, sekolah, SPPG.

export type StatusTahap = "selesai" | "berlangsung" | "menunggu";

export type KodeTahap = "direncanakan" | "disiapkan" | "dikemas" | "perjalanan" | "diterima" | "dibagikan";

export type Tahap = {
  kode: KodeTahap;
  judul: string;
  keterangan: string;
  status: StatusTahap;
  waktu: string | null;
};

export type InfoPerubahanMenu = {
  rencana: string;
  aktual: string;
  alasan: string;
  catatan: string | null;
};

export type TrackingDistribusi = {
  tahap: Tahap[];
  perubahanMenu: InfoPerubahanMenu | null;
};

type DistribusiTracking = {
  status: string;
  waktuKirim: Date | string | null;
  waktuTerima: Date | string | null;
  disiapkanAt: Date | string | null;
  dikemasAt: Date | string | null;
  berangkatAt: Date | string | null;
  dibagikanAt: Date | string | null;
};


const DEF: { kode: KodeTahap; judul: string; keterangan: string }[] = [
  { kode: "direncanakan", judul: "Menu direncanakan", keterangan: "Menu harian telah ditetapkan." },
  { kode: "disiapkan", judul: "Makanan sedang disiapkan", keterangan: "SPPG melakukan persiapan dan pengolahan makanan." },
  { kode: "dikemas", judul: "Pemeriksaan dan pengemasan", keterangan: "Makanan diperiksa dan dikemas sebelum distribusi." },
  { kode: "perjalanan", judul: "Dalam perjalanan ke sekolah", keterangan: "Makanan didistribusikan ke sekolah." },
  { kode: "diterima", judul: "Makanan diterima sekolah", keterangan: "Sekolah mengonfirmasi penerimaan makanan." },
  { kode: "dibagikan", judul: "Makanan dibagikan kepada anak", keterangan: "Distribusi makanan kepada penerima manfaat." },
];

const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null);

export function susunTracking(
  d: DistribusiTracking,
  perubahanMenu: InfoPerubahanMenu | null = null
): TrackingDistribusi {
  const diterima = d.status !== "dikirim";
  const berangkat = !!d.berangkatAt;
  const dikemas = !!d.dikemasAt;
  // Data lama (sebelum tahapan ada): waktuKirim = jam kirim yg dicatat SPPG.
  const waktuPerjalanan = iso(d.berangkatAt) ?? (diterima ? iso(d.waktuKirim) : null);

  const status: Record<KodeTahap, StatusTahap> = {
    direncanakan: "selesai",
    disiapkan: dikemas || berangkat || diterima ? "selesai" : d.disiapkanAt ? "berlangsung" : "menunggu",
    dikemas: dikemas || berangkat || diterima ? "selesai" : "menunggu",
    perjalanan: diterima ? "selesai" : berangkat ? "berlangsung" : "menunggu",
    diterima: diterima ? "selesai" : "menunggu",
    dibagikan: d.dibagikanAt ? "selesai" : "menunggu",
  };
  const waktu: Record<KodeTahap, string | null> = {
    direncanakan: null, // menu harian gak punya jam penetapan; tanggalnya ditampilkan di kartu
    disiapkan: iso(d.disiapkanAt),
    dikemas: iso(d.dikemasAt),
    perjalanan: waktuPerjalanan,
    diterima: diterima ? iso(d.waktuTerima) : null,
    dibagikan: iso(d.dibagikanAt),
  };
  return {
    tahap: DEF.map((t) => ({ ...t, status: status[t.kode], waktu: waktu[t.kode] })),
    perubahanMenu,
  };
}

// Urutan tahap yg diisi SPPG (berurutan) & oleh sekolah.
export const TAHAP_SPPG = ["disiapkan", "dikemas", "berangkat"] as const;
export type TahapSppg = (typeof TAHAP_SPPG)[number];
export const LABEL_TAHAP_SPPG: Record<TahapSppg, string> = {
  disiapkan: "Mulai disiapkan",
  dikemas: "Selesai diperiksa & dikemas",
  berangkat: "Berangkat ke sekolah",
};
