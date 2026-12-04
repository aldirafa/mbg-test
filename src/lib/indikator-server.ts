import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { persen, rataRata } from "@/lib/indikator";
import { STATUS_PENGADUAN_TERTUTUP } from "@/lib/status";
import { KENDALA_ITEMS } from "@/lib/refleksi-mingguan";
import { labelKategori } from "@/lib/pengaduan";

// Perhitungan indikator Dashboard Dinas 3 tab (Tema E). Definisi & rumus: src/lib/indikator.ts.
// Dipakai /api/dinas/dashboard (Dinas, dgn filter wilayah/jenjang) & /api/publik/stats
// (agregat publik, tanpa identitas). Tanggal distribusi = MenuHarian.tanggal (tanggal lokal
// SPPG, Tema D).

export type FilterWilayah = {
  provinsi?: string;
  kabupatenKota?: string;
  jenjang?: "SD" | "SMP" | "SMA";
};

export type OpsiIndikator = {
  // Halaman Transparansi publik: insiden yg dihitung cuma yg sudah TERKONFIRMASI (laporan
  // awal belum diverifikasi, jangan dipublikasikan).
  publik?: boolean;
};

const HARI = 24 * 3600_000;

function wherePublik(o: OpsiIndikator): Prisma.PengaduanWhereInput {
  return o.publik
    ? {
        OR: [
          { jenis: null },
          { jenis: { not: "insiden" } },
          { terkonfirmasiAt: { not: null } },
        ],
      }
    : {};
}
export const TANPA_WILAYAH = "Belum diatur";

function whereSekolah(f: FilterWilayah): Prisma.SekolahWhereInput {
  return {
    ...(f.provinsi ? { provinsi: f.provinsi } : {}),
    ...(f.kabupatenKota ? { kabupatenKota: f.kabupatenKota } : {}),
    ...(f.jenjang
      ? { OR: [{ jenjang: f.jenjang }, { jenjangList: { has: f.jenjang } }] }
      : {}),
  };
}

async function daftarSekolah(f: FilterWilayah) {
  return prisma.sekolah.findMany({
    where: whereSekolah(f),
    select: {
      id: true,
      namaSekolah: true,
      provinsi: true,
      kabupatenKota: true,
      jumlahSiswa: true,
      _count: { select: { siswa: true } },
    },
  });
}

async function ambilDistribusi(sekolahIds: string[], mulai: Date, akhir: Date) {
  return prisma.distribusi.findMany({
    where: {
      sekolahId: { in: sekolahIds },
      menu: { tanggal: { gte: mulai, lt: akhir } },
    },
    select: {
      id: true,
      sekolahId: true,
      status: true,
      ketepatanWaktu: true,
      porsiDiterima: true,
      menu: {
        select: {
          id: true,
          tanggal: true,
          jumlahPorsi: true,
          substitusi: true,
          rencanaMenuId: true,
        },
      },
    },
  });
}
type DistribusiI = Awaited<ReturnType<typeof ambilDistribusi>>[number];

// Pengaduan ortu/siswa gak menyimpan sekolahId -> dicocokkan lewat distribusi/anak/ortu.
function wherePengaduanSekolah(ids: string[]): Prisma.PengaduanWhereInput {
  return {
    OR: [
      { sekolahId: { in: ids } },
      { distribusi: { sekolahId: { in: ids } } },
      { siswa: { sekolahId: { in: ids } } },
      { orangtua: { siswa: { some: { sekolahId: { in: ids } } } } },
    ],
  };
}

async function ambilPengaduan(
  ids: string[],
  where: Prisma.PengaduanWhereInput,
  o: OpsiIndikator = {},
) {
  const rows = await prisma.pengaduan.findMany({
    where: { AND: [wherePengaduanSekolah(ids), where, wherePublik(o)] },
    select: {
      id: true,
      status: true,
      jenis: true,
      kategori: true,
      tingkatKeparahan: true,
      terkonfirmasiAt: true,
      createdAt: true,
      sekolahId: true,
      distribusi: { select: { sekolahId: true } },
      siswa: { select: { sekolahId: true } },
      orangtua: { select: { siswa: { select: { sekolahId: true }, take: 1 } } },
    },
  });
  const set = new Set(ids);
  return rows.map((p) => {
    const kandidat = [
      p.sekolahId,
      p.distribusi?.sekolahId,
      p.siswa?.sekolahId,
      p.orangtua?.siswa[0]?.sekolahId,
    ];
    return {
      ...p,
      sekolahIdEfektif:
        kandidat.find((k): k is string => !!k && set.has(k)) ?? null,
    };
  });
}

function hitungDasar(list: DistribusiI[]) {
  const terkonfirmasi = list.filter((d) => d.status !== "dikirim");
  const diklasifikasi = list.filter((d) => d.ketepatanWaktu != null);
  const tepat = diklasifikasi.filter(
    (d) => d.ketepatanWaktu === "tepat_waktu",
  ).length;
  const porsiDikirim = list.reduce((a, d) => a + (d.menu.jumlahPorsi ?? 0), 0);
  const porsiDiterima = terkonfirmasi.reduce(
    (a, d) => a + (d.porsiDiterima ?? 0),
    0,
  );
  const porsiRencanaTerkonfirmasi = terkonfirmasi.reduce(
    (a, d) => a + (d.menu.jumlahPorsi ?? 0),
    0,
  );
  const menuUnik = new Map(list.map((d) => [d.menu.id, d.menu]));
  const substitusi = [...menuUnik.values()].filter((m) => m.substitusi).length;
  return {
    totalPengiriman: list.length,
    terkonfirmasi: terkonfirmasi.length,
    diklasifikasi: diklasifikasi.length,
    tepat,
    terlambat: diklasifikasi.length - tepat,
    ketepatan: persen(tepat, diklasifikasi.length),
    porsiDikirim,
    porsiDiterima,
    pemenuhan: persen(porsiDiterima, porsiRencanaTerkonfirmasi),
    totalMenu: menuUnik.size,
    substitusi,
    persenSubstitusi: persen(substitusi, menuUnik.size),
  };
}

const ymd = (d: Date) => d.toISOString().slice(0, 10);

// ---------------------------------------------------------------- Tab 1: Harian
export async function indikatorHarian(
  tanggal: string,
  f: FilterWilayah,
  o: OpsiIndikator = {},
) {
  const mulai = new Date(`${tanggal}T00:00:00.000Z`);
  const akhir = new Date(mulai.getTime() + HARI);
  const sekolah = await daftarSekolah(f);
  const ids = sekolah.map((s) => s.id);
  const [distribusi, terbuka] = await Promise.all([
    ambilDistribusi(ids, mulai, akhir),
    ambilPengaduan(
      ids,
      {
        createdAt: { lt: akhir },
        status: {
          notIn: STATUS_PENGADUAN_TERTUTUP as ("selesai" | "tidak_terbukti")[],
        },
      },
      o,
    ),
  ]);
  const dasar = hitungDasar(distribusi);
  const perSekolah = sekolah
    .map((s) => {
      const ds = distribusi.filter((d) => d.sekolahId === s.id);
      const h = hitungDasar(ds);
      return {
        sekolahId: s.id,
        namaSekolah: s.namaSekolah,
        wilayah: s.kabupatenKota ?? TANPA_WILAYAH,
        pengiriman: ds.length,
        menungguKonfirmasi: ds.filter((d) => d.status === "dikirim").length,
        porsiDikirim: h.porsiDikirim,
        porsiDiterima: h.porsiDiterima,
        ketepatan: h.ketepatan,
        substitusi: h.substitusi,
      };
    })
    .filter((r) => r.pengiriman > 0);
  return {
    tanggal,
    nilai: {
      ketepatan: {
        nilai: dasar.ketepatan,
        pembilang: dasar.tepat,
        penyebut: dasar.diklasifikasi,
      },
      pemenuhan: {
        nilai: dasar.pemenuhan,
        pembilang: dasar.porsiDiterima,
        penyebut: null,
      },
      porsiDikirim: { nilai: dasar.porsiDikirim },
      porsiDiterima: { nilai: dasar.porsiDiterima },
      kasusTerbuka: {
        nilai: terbuka.length,
        insiden: terbuka.filter((p) => p.jenis === "insiden").length,
      },
      substitusi: {
        nilai: dasar.substitusi,
        persen: dasar.persenSubstitusi,
        penyebut: dasar.totalMenu,
      },
    },
    ringkas: {
      pengiriman: dasar.totalPengiriman,
      terkonfirmasi: dasar.terkonfirmasi,
    },
    perSekolah,
  };
}

// ---------------------------------------------------------------- Tab 2: Bulanan
export async function indikatorBulanan(
  bulan: number,
  tahun: number,
  f: FilterWilayah,
  o: OpsiIndikator = {},
) {
  const mulai = new Date(Date.UTC(tahun, bulan - 1, 1));
  const akhir = new Date(Date.UTC(tahun, bulan, 1));
  const mulaiLalu = new Date(Date.UTC(tahun, bulan - 2, 1));
  const sekolah = await daftarSekolah(f);
  const ids = sekolah.map((s) => s.id);
  const [distribusi, distribusiLalu, pengaduan, refleksi] = await Promise.all([
    ambilDistribusi(ids, mulai, akhir),
    ambilDistribusi(ids, mulaiLalu, mulai),
    ambilPengaduan(ids, { createdAt: { gte: mulai, lt: akhir } }, o),
    prisma.refleksiMingguan.findMany({
      where: {
        sekolahId: { in: ids },
        periodeMulai: { gte: mulai, lt: akhir },
      },
      select: { sekolahId: true, periodeMulai: true, kendalaJawaban: true },
    }),
  ]);

  // Seri harian (dipakai grafik garis ketepatan & batang keterlambatan).
  const perTanggal = new Map<string, DistribusiI[]>();
  for (const d of distribusi) {
    const k = ymd(d.menu.tanggal);
    perTanggal.set(k, [...(perTanggal.get(k) ?? []), d]);
  }
  const seri = [...perTanggal.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([tanggal, list]) => {
      const h = hitungDasar(list);
      return {
        tanggal,
        ketepatan: h.ketepatan,
        pemenuhan: h.pemenuhan,
        terlambat: h.terlambat,
        pengiriman: list.length,
      };
    });

  const dasar = hitungDasar(distribusi);
  const lalu = hitungDasar(distribusiLalu);
  const rasioPemenuhan = distribusi
    .filter(
      (d) =>
        d.status !== "dikirim" &&
        d.menu.jumlahPorsi > 0 &&
        d.porsiDiterima != null,
    )
    .map((d) => ((d.porsiDiterima ?? 0) / d.menu.jumlahPorsi) * 100);

  const insiden = pengaduan.filter((p) => p.jenis === "insiden");
  const kategoriInsiden = [
    ...new Set(insiden.map((p) => p.kategori ?? "lainnya")),
  ];
  const matriksInsiden = kategoriInsiden.map((k) => {
    const baris = insiden.filter((p) => (p.kategori ?? "lainnya") === k);
    return {
      kategori: k,
      label: labelKategori(k) ?? k,
      ringan: baris.filter((p) => p.tingkatKeparahan === "ringan").length,
      sedang: baris.filter((p) => p.tingkatKeparahan === "sedang").length,
      berat: baris.filter((p) => p.tingkatKeparahan === "berat").length,
      belumDinilai: baris.filter((p) => !p.tingkatKeparahan).length,
      total: baris.length,
    };
  });

  const sekolahMengisi = new Set(refleksi.map((r) => r.sekolahId)).size;
  const kendalaBelum = KENDALA_ITEMS.map((it) => ({
    id: it.id,
    pertanyaan: it.pertanyaan,
    belumDiselesaikan: refleksi.filter(
      (r) =>
        (r.kendalaJawaban as Record<string, string>)[it.id] ===
        "belum_diselesaikan",
    ).length,
    sudahDiselesaikan: refleksi.filter(
      (r) =>
        (r.kendalaJawaban as Record<string, string>)[it.id] ===
        "sudah_diselesaikan",
    ).length,
  }));

  return {
    bulan,
    tahun,
    nilai: {
      rataKetepatan: {
        nilai: rataRata(
          seri.map((s) => s.ketepatan).filter((v): v is number => v != null),
        ),
      },
      trenTerlambat: {
        nilai: dasar.terlambat,
        sebelumnya: lalu.terlambat,
        perubahanPersen:
          lalu.terlambat > 0
            ? Math.round(
                ((dasar.terlambat - lalu.terlambat) / lalu.terlambat) * 1000,
              ) / 10
            : null,
      },
      rataPemenuhan: { nilai: rataRata(rasioPemenuhan) },
      tingkatSubstitusi: {
        nilai: dasar.persenSubstitusi,
        jumlah: dasar.substitusi,
        penyebut: dasar.totalMenu,
      },
      penyelesaian: {
        nilai: persen(
          pengaduan.filter((p) => STATUS_PENGADUAN_TERTUTUP.includes(p.status))
            .length,
          pengaduan.length,
        ),
        selesai: pengaduan.filter((p) =>
          STATUS_PENGADUAN_TERTUTUP.includes(p.status),
        ).length,
        total: pengaduan.length,
      },
      insiden: {
        nilai: insiden.length,
        terkonfirmasi: insiden.filter((p) => p.terkonfirmasiAt).length,
        laporanAwal: insiden.filter((p) => !p.terkonfirmasiAt).length,
      },
      refleksi: {
        nilai: persen(sekolahMengisi, sekolah.length),
        sekolahMengisi,
        totalSekolah: sekolah.length,
        jumlahLaporan: refleksi.length,
      },
    },
    seri,
    matriksInsiden,
    kendala: kendalaBelum,
  };
}

// ---------------------------------------------------------------- Tab 3: Antarwilayah
export type PeriodeWilayah = { tahun: number; triwulan: number | null };

export function rentangPeriode(p: PeriodeWilayah) {
  const bulanAwal = p.triwulan ? (p.triwulan - 1) * 3 : 0;
  const jumlahBulan = p.triwulan ? 3 : 12;
  const bulan = Array.from({ length: jumlahBulan }, (_, i) => {
    const m = bulanAwal + i;
    return {
      mulai: new Date(Date.UTC(p.tahun, m, 1)),
      akhir: new Date(Date.UTC(p.tahun, m + 1, 1)),
      label: m + 1,
    };
  });
  return { mulai: bulan[0].mulai, akhir: bulan[bulan.length - 1].akhir, bulan };
}

export async function indikatorWilayah(
  p: PeriodeWilayah,
  f: FilterWilayah,
  kelompok: "kabupatenKota" | "provinsi",
  o: OpsiIndikator = {},
) {
  const { mulai, akhir, bulan } = rentangPeriode(p);
  const sekolah = await daftarSekolah(f);
  const ids = sekolah.map((s) => s.id);
  const [distribusi, pengaduan] = await Promise.all([
    ambilDistribusi(ids, mulai, akhir),
    ambilPengaduan(
      ids,
      { createdAt: { gte: mulai, lt: akhir }, jenis: "insiden" },
      o,
    ),
  ]);
  const wilayahSekolah = new Map(
    sekolah.map((s) => [
      s.id,
      (kelompok === "provinsi" ? s.provinsi : s.kabupatenKota) ?? TANPA_WILAYAH,
    ]),
  );
  const namaWilayah = [...new Set(wilayahSekolah.values())].sort((a, b) =>
    a === TANPA_WILAYAH ? 1 : b === TANPA_WILAYAH ? -1 : a.localeCompare(b),
  );

  const baris = namaWilayah.map((w) => {
    const sk = sekolah.filter((s) => wilayahSekolah.get(s.id) === w);
    const ds = distribusi.filter((d) => wilayahSekolah.get(d.sekolahId) === w);
    const h = hitungDasar(ds);
    // Penerima aktual per sekolah = rata-rata porsi diterima per hari layanan.
    let aktual = 0;
    let target = 0;
    let terlayani = 0;
    for (const s of sk) {
      const diterima = ds.filter(
        (d) => d.sekolahId === s.id && d.status !== "dikirim",
      );
      const hariLayanan = new Set(diterima.map((d) => ymd(d.menu.tanggal)))
        .size;
      if (diterima.length) terlayani++;
      if (hariLayanan)
        aktual +=
          diterima.reduce((a, d) => a + (d.porsiDiterima ?? 0), 0) /
          hariLayanan;
      target += s.jumlahSiswa ?? s._count.siswa;
    }
    const ins = pengaduan.filter(
      (x) => x.sekolahIdEfektif && wilayahSekolah.get(x.sekolahIdEfektif) === w,
    );
    return {
      wilayah: w,
      jumlahSekolah: sk.length,
      sekolahTerlayani: terlayani,
      cakupanPenerima: persen(Math.round(aktual), target),
      penerimaAktual: Math.round(aktual),
      targetPenerima: target,
      cakupanSekolah: persen(terlayani, sk.length),
      ketepatan: h.ketepatan,
      pemenuhan: h.pemenuhan,
      porsiDiterima: h.porsiDiterima,
      insiden: ins.length,
      insidenTerkonfirmasi: ins.filter((x) => x.terkonfirmasiAt).length,
      trenPemenuhan: bulan.map(
        (b) =>
          hitungDasar(
            ds.filter(
              (d) => d.menu.tanggal >= b.mulai && d.menu.tanggal < b.akhir,
            ),
          ).pemenuhan,
      ),
      trenInsiden: bulan.map(
        (b) =>
          ins.filter((x) => x.createdAt >= b.mulai && x.createdAt < b.akhir)
            .length,
      ),
    };
  });

  const total = hitungDasar(distribusi);
  const totalAktual = baris.reduce((a, b) => a + b.penerimaAktual, 0);
  const totalTarget = baris.reduce((a, b) => a + b.targetPenerima, 0);
  const totalTerlayani = baris.reduce((a, b) => a + b.sekolahTerlayani, 0);
  return {
    periode: p,
    kelompok,
    bulan: bulan.map((b) => b.label),
    nilai: {
      cakupanPenerima: {
        nilai: persen(totalAktual, totalTarget),
        pembilang: totalAktual,
        penyebut: totalTarget,
      },
      cakupanSekolah: {
        nilai: persen(totalTerlayani, sekolah.length),
        pembilang: totalTerlayani,
        penyebut: sekolah.length,
      },
      kinerjaDistribusi: { nilai: total.ketepatan },
      trenPemenuhan: { nilai: total.pemenuhan },
      trenInsiden: { nilai: pengaduan.length },
      capaianWilayah: { nilai: namaWilayah.length },
    },
    wilayah: baris,
  };
}
