// Kamus status lintas peran (UT Des 2026, pakar: "susun kamus status dengan definisi,
// pemicu perubahan status, aktor yang berwenang mengubah, dan tampilan status yang sama
// maknanya pada seluruh portal"). SATU sumber label & definisi buat Sekolah, SPPG, Orang
// Tua, & Dinas -- komponen <StatusBadge>/<KamusStatus> baca dari sini.

export type JenisStatus = "distribusi" | "pengaduan" | "flag" | "koreksi" | "bankMenu" | "insiden" | "kepatuhan";

export type DefinisiStatus = {
  label: string;
  // "proses" = masih berjalan/menunggu tindakan; "hasil" = keadaan akhir/hasil pemeriksaan.
  tahap: "proses" | "hasil";
  definisi: string;
  pemicu: string;
  oleh: string;
  warna: "informative" | "success" | "danger" | "warning" | "subtle";
};

export const KAMUS_STATUS: Record<JenisStatus, { judul: string; satuan: string; status: Record<string, DefinisiStatus> }> = {
  distribusi: {
    judul: "Status distribusi",
    satuan: "1 pengiriman menu ke 1 sekolah untuk 1 waktu makan",
    status: {
      dikirim: {
        label: "Menunggu konfirmasi sekolah",
        tahap: "proses",
        definisi: "SPPG sudah mencatat pengiriman, sekolah belum mencatat penerimaan.",
        pemicu: "SPPG mengunggah menu.",
        oleh: "SPPG",
        warna: "informative",
      },
      diterima: {
        label: "Diterima sesuai",
        tahap: "hasil",
        definisi: "Sekolah mencatat penerimaan: semua porsi diterima, layak, lolos checklist BGN, dan tiba ≤ 4 jam sejak dikirim.",
        pemicu: "Sekolah mengirim konfirmasi penerimaan tanpa temuan.",
        oleh: "Sekolah",
        warna: "success",
      },
      bermasalah: {
        label: "Bermasalah",
        tahap: "hasil",
        definisi:
          "Sekolah mencatat penerimaan dengan temuan: ada porsi tidak diterima/tidak layak, checklist BGN gagal, lewat batas 4 jam, atau komplain sekolah.",
        pemicu: "Konfirmasi dengan temuan, atau sekolah mengajukan komplain.",
        oleh: "Sekolah (otomatis oleh sistem dari isian sekolah)",
        warna: "danger",
      },
    },
  },
  pengaduan: {
    judul: "Status pengaduan",
    satuan: "1 laporan (nomor tiket PGD-…)",
    status: {
      diterima: {
        label: "Diterima",
        tahap: "proses",
        definisi: "Pengaduan sudah masuk sistem dan menunggu diperiksa.",
        pemicu: "Pelapor mengirim pengaduan.",
        oleh: "Pelapor (sekolah/orang tua)",
        warna: "warning",
      },
      diverifikasi: {
        label: "Diverifikasi",
        tahap: "proses",
        definisi: "Dinas sudah memeriksa dan memastikan laporan perlu ditindaklanjuti.",
        pemicu: "Dinas memverifikasi laporan.",
        oleh: "Dinas",
        warna: "informative",
      },
      ditindaklanjuti: {
        label: "Ditindaklanjuti",
        tahap: "proses",
        definisi: "Penanganan sedang berjalan (mis. SPPG diminta memperbaiki).",
        pemicu: "Dinas mencatat tindak lanjut.",
        oleh: "Dinas",
        warna: "informative",
      },
      selesai: {
        label: "Selesai",
        tahap: "hasil",
        definisi: "Penanganan selesai. Ringkasannya ada di tanggapan.",
        pemicu: "Dinas menutup pengaduan.",
        oleh: "Dinas",
        warna: "success",
      },
      tidak_terbukti: {
        label: "Tidak terbukti",
        tahap: "hasil",
        definisi: "Setelah diperiksa, laporan tidak dapat dibuktikan. Alasannya ada di tanggapan.",
        pemicu: "Dinas menutup pengaduan tanpa tindak lanjut.",
        oleh: "Dinas",
        warna: "subtle",
      },
    },
  },
  flag: {
    judul: "Status flag triangulasi",
    satuan: "1 ketidaksesuaian yang dideteksi otomatis pada 1 distribusi",
    status: {
      terbuka: {
        label: "Terbuka",
        tahap: "proses",
        definisi: "Sistem mendeteksi laporan yang tidak sinkron dan belum ditangani.",
        pemicu: "Sistem (job triangulasi).",
        oleh: "Sistem",
        warna: "danger",
      },
      ditindaklanjuti: {
        label: "Ditindaklanjuti",
        tahap: "proses",
        definisi: "Dinas sedang menangani.",
        pemicu: "Dinas mencatat tindak lanjut.",
        oleh: "Dinas",
        warna: "warning",
      },
      selesai: {
        label: "Selesai",
        tahap: "hasil",
        definisi: "Ketidaksesuaian sudah ditangani.",
        pemicu: "Dinas menutup flag.",
        oleh: "Dinas",
        warna: "success",
      },
    },
  },
  koreksi: {
    judul: "Status koreksi data",
    satuan: "1 pengajuan koreksi data penerimaan",
    status: {
      menunggu: {
        label: "Menunggu verifikasi",
        tahap: "proses",
        definisi: "Sekolah mengajukan koreksi. Data awal belum berubah.",
        pemicu: "Sekolah mengajukan koreksi beserta alasan.",
        oleh: "Sekolah",
        warna: "warning",
      },
      disetujui: {
        label: "Disetujui",
        tahap: "hasil",
        definisi: "Dinas menyetujui. Data penerimaan diganti, data awal tetap tersimpan di riwayat.",
        pemicu: "Dinas menyetujui koreksi.",
        oleh: "Dinas",
        warna: "success",
      },
      ditolak: {
        label: "Ditolak",
        tahap: "hasil",
        definisi: "Dinas menolak. Data penerimaan tidak berubah.",
        pemicu: "Dinas menolak koreksi.",
        oleh: "Dinas",
        warna: "danger",
      },
    },
  },
  // Tema E (UT Des 2026): status verifikasi insiden keamanan pangan (jawaban tim: bedakan
  // "Laporan awal" dari kejadian yg sudah "Terkonfirmasi"). Berlaku di samping status
  // pengaduan biasa (insiden tetap menjalani diterima -> diverifikasi -> ... -> selesai).
  insiden: {
    judul: "Status verifikasi insiden",
    satuan: "1 laporan insiden keamanan pangan",
    status: {
      laporan_awal: {
        label: "Laporan awal",
        tahap: "proses",
        definisi: "Insiden dilaporkan dan belum diverifikasi pihak berwenang. Alert sudah dikirim ke SPPG, Puskesmas, Dinkes, Disdik, dan BGN.",
        pemicu: "Orang tua, sekolah, atau siswa melaporkan insiden.",
        oleh: "Pelapor (alert dikirim otomatis oleh sistem)",
        warna: "warning",
      },
      terkonfirmasi: {
        label: "Terkonfirmasi",
        tahap: "hasil",
        definisi: "Insiden sudah diverifikasi Dinas, dengan tingkat keparahan ditetapkan. Alert kedua dikirim.",
        pemicu: "Dinas memverifikasi laporan insiden.",
        oleh: "Dinas",
        warna: "danger",
      },
    },
  },
  // Tema E (UT Des 2026): status kepatuhan pengisian sekolah -- supaya laporan yg BELUM
  // diisi tidak terbaca sebagai "tidak ada masalah".
  kepatuhan: {
    judul: "Status kepatuhan pengisian",
    satuan: "1 kewajiban isi (konfirmasi penerimaan atau refleksi mingguan)",
    status: {
      lengkap: {
        label: "Lengkap",
        tahap: "hasil",
        definisi: "Sudah diisi.",
        pemicu: "Sekolah mengisi konfirmasi/refleksi.",
        oleh: "Sekolah",
        warna: "success",
      },
      belum_diisi: {
        label: "Belum diisi",
        tahap: "proses",
        definisi: "Belum diisi, tapi masih dalam batas waktu (konfirmasi ≤ 2 jam setelah estimasi tiba; refleksi ≤ Senin 12.00).",
        pemicu: "Ada kewajiban isi yang baru muncul.",
        oleh: "Sistem",
        warna: "informative",
      },
      terlambat: {
        label: "Terlambat",
        tahap: "proses",
        definisi: "Lewat batas waktu dan belum diisi. Pengingat dikirim ke operator sekolah, lalu kepala sekolah (> 24 jam), lalu Dinas (> 48 jam).",
        pemicu: "Batas waktu terlewati.",
        oleh: "Sistem",
        warna: "danger",
      },
    },
  },
  // Tema D (UT Des 2026): status bank menu -- label & keterangan dari jawaban tim.
  bankMenu: {
    judul: "Status bank menu",
    satuan: "1 menu di bank menu SPPG",
    status: {
      draft: {
        label: "Draft",
        tahap: "proses",
        definisi: "Menu sedang disusun SPPG.",
        pemicu: "SPPG menyimpan menu baru atau mengubahnya.",
        oleh: "SPPG",
        warna: "subtle",
      },
      menunggu_verifikasi: {
        label: "Menunggu verifikasi",
        tahap: "proses",
        definisi: "Usulan dikirim ke ahli gizi.",
        pemicu: "SPPG mengajukan menu (foto referensi & item gizi lengkap).",
        oleh: "SPPG",
        warna: "warning",
      },
      revisi: {
        label: "Revisi",
        tahap: "proses",
        definisi: "Ada komponen yang harus diperbaiki.",
        pemicu: "Ahli gizi meminta revisi beserta catatannya.",
        oleh: "Ahli gizi",
        warna: "warning",
      },
      disetujui: {
        label: "Disetujui",
        tahap: "hasil",
        definisi: "Menu disetujui dan masuk bank menu.",
        pemicu: "Ahli gizi menyetujui.",
        oleh: "Ahli gizi",
        warna: "success",
      },
      ditolak: {
        label: "Ditolak",
        tahap: "hasil",
        definisi: "Menu tidak disetujui. Alasannya ada di catatan ahli gizi.",
        pemicu: "Ahli gizi menolak beserta alasannya.",
        oleh: "Ahli gizi",
        warna: "danger",
      },
    },
  },
};

export function infoStatus(jenis: JenisStatus, status: string): DefinisiStatus {
  return (
    KAMUS_STATUS[jenis].status[status] ?? {
      label: status,
      tahap: "proses",
      definisi: "",
      pemicu: "",
      oleh: "",
      warna: "informative",
    }
  );
}

// Transisi status pengaduan yg diizinkan (Dinas/Admin).
export const TRANSISI_PENGADUAN: Record<string, string[]> = {
  diterima: ["diverifikasi", "tidak_terbukti"],
  diverifikasi: ["ditindaklanjuti", "tidak_terbukti"],
  ditindaklanjuti: ["selesai"],
  selesai: [],
  tidak_terbukti: [],
};

export const STATUS_PENGADUAN_TERTUTUP = ["selesai", "tidak_terbukti"];
