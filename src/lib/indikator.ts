// Indikator resmi Dashboard Dinas (UT Des 2026, Tema E) -- VERBATIM dari jawaban tim
// (RESPON_PERTANYAAN_ALDIAN.docx): 3 tab (Harian / Bulanan / Capaian & tren antarwilayah),
// tiap indikator dgn definisi operasional, periode, satuan, & sumber data. `rumus` =
// cara sistem menghitungnya (catatan tim + default kita, lihat docs/pertanyaan-tim-tema-e.md).

export type TabDashboard = "harian" | "bulanan" | "wilayah";

export type DefinisiIndikator = {
  kode: string;
  nama: string;
  definisi: string;
  periode: string;
  satuan: string;
  sumber: string;
  rumus: string;
};

export const INDIKATOR: Record<TabDashboard, DefinisiIndikator[]> = {
  harian: [
    {
      kode: "ketepatan",
      nama: "Ketepatan waktu distribusi",
      definisi: "Persentase pengiriman yang tiba sesuai jadwal",
      periode: "Harian",
      satuan: "%",
      sumber: "Log distribusi SPPG dan konfirmasi sekolah",
      rumus: "Pengiriman tepat waktu ÷ total pengiriman (yang sudah dikonfirmasi sekolah) × 100%. Tepat waktu = tiba ≤ 15 menit dari jadwal acuan sekolah.",
    },
    {
      kode: "pemenuhan",
      nama: "Pemenuhan jumlah porsi",
      definisi: "Perbandingan jumlah porsi diterima dengan jumlah yang direncanakan",
      periode: "Harian",
      satuan: "%",
      sumber: "Data pengiriman dan tanda terima sekolah",
      rumus: "Porsi diterima ÷ porsi direncanakan × 100%, untuk pengiriman yang sudah dikonfirmasi sekolah.",
    },
    {
      kode: "porsiDikirim",
      nama: "Jumlah porsi dikirim",
      definisi: "Total paket makanan yang dikirim SPPG",
      periode: "Harian",
      satuan: "Porsi",
      sumber: "Dashboard SPPG",
      rumus: "Jumlah porsi pada semua menu yang dikirim SPPG pada tanggal tersebut.",
    },
    {
      kode: "porsiDiterima",
      nama: "Jumlah porsi diterima",
      definisi: "Total paket makanan yang dikonfirmasi diterima sekolah",
      periode: "Harian",
      satuan: "Porsi",
      sumber: "Konfirmasi penerimaan sekolah",
      rumus: "Jumlah porsi diterima yang dicatat sekolah pada konfirmasi penerimaan.",
    },
    {
      kode: "kasusTerbuka",
      nama: "Kasus/insiden terbuka",
      definisi: "Jumlah laporan masalah yang belum selesai",
      periode: "Harian",
      satuan: "Kasus",
      sumber: "Sistem pengaduan dan incident tracking",
      rumus: "Pengaduan & insiden yang dilaporkan sampai tanggal tersebut dan statusnya belum Selesai/Tidak terbukti.",
    },
    {
      kode: "substitusi",
      nama: "Substitusi menu",
      definisi: "Jumlah atau persentase perubahan menu dari rencana",
      periode: "Harian",
      satuan: "Kasus / %",
      sumber: "Log realisasi menu",
      rumus: "Menu yang berbeda dari rencana bulanan ÷ seluruh menu yang dikirim × 100%.",
    },
  ],
  bulanan: [
    {
      kode: "rataKetepatan",
      nama: "Rata-rata ketepatan distribusi",
      definisi: "Rata-rata persentase pengiriman tepat waktu",
      periode: "Mingguan/bulanan",
      satuan: "%",
      sumber: "Log distribusi",
      rumus: "Rata-rata dari ketepatan waktu harian pada hari-hari yang ada pengiriman terkonfirmasi.",
    },
    {
      kode: "trenTerlambat",
      nama: "Tren keterlambatan",
      definisi: "Perubahan frekuensi keterlambatan dibanding periode sebelumnya",
      periode: "Mingguan/bulanan",
      satuan: "Kasus / %",
      sumber: "Log distribusi",
      rumus: "Jumlah pengiriman terlambat bulan ini dibanding bulan lalu; perubahan dalam %.",
    },
    {
      kode: "rataPemenuhan",
      nama: "Tingkat pemenuhan porsi",
      definisi: "Rata-rata persentase porsi yang diterima dibanding rencana",
      periode: "Bulanan",
      satuan: "%",
      sumber: "Data pengiriman dan penerimaan",
      rumus: "Rata-rata (porsi diterima ÷ porsi direncanakan) per pengiriman terkonfirmasi.",
    },
    {
      kode: "tingkatSubstitusi",
      nama: "Tingkat substitusi menu",
      definisi: "Persentase hari atau komponen menu yang mengalami substitusi",
      periode: "Bulanan",
      satuan: "%",
      sumber: "Bank menu dan realisasi",
      rumus: "Menu yang berbeda dari rencana ÷ seluruh menu yang dikirim × 100%.",
    },
    {
      kode: "penyelesaian",
      nama: "Penyelesaian pengaduan",
      definisi: "Persentase kasus yang selesai dibanding seluruh kasus yang dilaporkan",
      periode: "Mingguan/bulanan",
      satuan: "%",
      sumber: "Sistem pengaduan",
      rumus: "Pengaduan bulan ini yang berstatus Selesai/Tidak terbukti ÷ seluruh pengaduan bulan ini × 100%.",
    },
    {
      kode: "insiden",
      nama: "Jumlah insiden",
      definisi: "Total insiden berdasarkan jenis dan tingkat keparahan",
      periode: "Bulanan",
      satuan: "Kasus",
      sumber: "Incident tracking",
      rumus: "Laporan insiden keamanan pangan bulan ini, dipecah per jenis (kategori) dan tingkat keparahan (ditetapkan Dinas saat konfirmasi).",
    },
    {
      kode: "refleksi",
      nama: "Rekap refleksi pelaksanaan",
      definisi: "Ringkasan capaian, kendala, penyebab, dan tindak lanjut",
      periode: "Bulanan",
      satuan: "Dokumen / status",
      sumber: "Form monitoring dan evaluasi",
      rumus: "Persentase sekolah yang mengisi refleksi mingguan, dan kendala yang belum diselesaikan.",
    },
  ],
  wilayah: [
    {
      kode: "cakupanPenerima",
      nama: "Cakupan penerima manfaat",
      definisi: "Persentase penerima manfaat aktual dibanding target penerima manfaat",
      periode: "Triwulanan/tahunan",
      satuan: "%",
      sumber: "Data penerima manfaat",
      rumus: "Rata-rata porsi diterima per hari layanan tiap sekolah ÷ jumlah siswa terdaftar (target) × 100%.",
    },
    {
      kode: "cakupanSekolah",
      nama: "Cakupan sekolah terlayani",
      definisi: "Persentase sekolah yang telah menerima MBG dibanding sekolah sasaran",
      periode: "Triwulanan/tahunan",
      satuan: "%",
      sumber: "Master data sekolah dan penugasan SPPG",
      rumus: "Sekolah dengan ≥ 1 penerimaan terkonfirmasi ÷ sekolah terdaftar × 100%.",
    },
    {
      kode: "kinerjaDistribusi",
      nama: "Kinerja distribusi antarwilayah",
      definisi: "Perbandingan tingkat ketepatan distribusi antarwilayah",
      periode: "Triwulanan",
      satuan: "%",
      sumber: "Log distribusi",
      rumus: "Ketepatan waktu distribusi per wilayah.",
    },
    {
      kode: "trenPemenuhan",
      nama: "Tren pemenuhan porsi",
      definisi: "Perubahan tingkat pemenuhan porsi dari waktu ke waktu",
      periode: "Triwulanan/tahunan",
      satuan: "%",
      sumber: "Data pengiriman dan penerimaan",
      rumus: "Pemenuhan porsi per bulan dalam periode, per wilayah.",
    },
    {
      kode: "trenInsiden",
      nama: "Tren insiden",
      definisi: "Perubahan jumlah dan jenis insiden antarperiode dan wilayah",
      periode: "Triwulanan/tahunan",
      satuan: "Kasus",
      sumber: "Sistem pengaduan dan insiden",
      rumus: "Jumlah laporan insiden per bulan dalam periode, per wilayah.",
    },
    {
      kode: "capaianWilayah",
      nama: "Capaian layanan per wilayah",
      definisi: "Perbandingan capaian indikator utama antarprovinsi/kabupaten/kota",
      periode: "Triwulanan/tahunan",
      satuan: "% / jumlah",
      sumber: "Dashboard statistik",
      rumus: "Tabel indikator utama per wilayah (kabupaten/kota atau provinsi).",
    },
  ],
};

export function cariIndikator(tab: TabDashboard, kode: string): DefinisiIndikator | undefined {
  return INDIKATOR[tab].find((i) => i.kode === kode);
}

export function persen(bagian: number, total: number): number | null {
  if (total <= 0) return null;
  return Math.round((bagian / total) * 1000) / 10;
}

export function rataRata(nilai: number[]): number | null {
  if (!nilai.length) return null;
  return Math.round((nilai.reduce((a, b) => a + b, 0) / nilai.length) * 10) / 10;
}
