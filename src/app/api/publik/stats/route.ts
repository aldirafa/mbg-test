import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { indikatorBulanan, indikatorHarian, indikatorWilayah } from "@/lib/indikator-server";

// Dashboard transparansi publik (Fase 2, Bagian 6.6) -- PUBLIK, tanpa login. Cuma
// angka agregat, TIDAK ADA data individual/PII (nama siswa, isi laporan, dst).
//
// Tema E (UT Des 2026): jawaban tim -- rekap per sekolah boleh dibuka utk publik dalam
// bentuk AGREGAT; 3 tab indikator Dashboard Dinas ikut tampil (agregat). Insiden yg
// dipublikasikan cuma yg sudah TERKONFIRMASI. ?tab=harian|bulanan|wilayah.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const tab = q.get("tab");
  if (tab) {
    const wib = new Date(Date.now() + 7 * 3600_000);
    const tahun = Number(q.get("tahun")) || wib.getUTCFullYear();
    if (tab === "harian") {
      const tanggal = q.get("tanggal") || wib.toISOString().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return NextResponse.json({ error: "Tanggal tidak valid" }, { status: 400 });
      const h = await indikatorHarian(tanggal, {}, { publik: true });
      return NextResponse.json({
        ...h,
        // Rekap per sekolah: nama sekolah + angka agregat saja.
        perSekolah: h.perSekolah.map((r) => ({
          namaSekolah: r.namaSekolah,
          wilayah: r.wilayah,
          porsiDikirim: r.porsiDikirim,
          porsiDiterima: r.porsiDiterima,
          ketepatan: r.ketepatan,
        })),
      });
    }
    if (tab === "bulanan") {
      const bulan = Number(q.get("bulan")) || wib.getUTCMonth() + 1;
      if (bulan < 1 || bulan > 12) return NextResponse.json({ error: "Bulan tidak valid" }, { status: 400 });
      return NextResponse.json(await indikatorBulanan(bulan, tahun, {}, { publik: true }));
    }
    if (tab === "wilayah") {
      const tw = Number(q.get("triwulan"));
      return NextResponse.json(
        await indikatorWilayah({ tahun, triwulan: tw >= 1 && tw <= 4 ? tw : null }, {}, "kabupatenKota", { publik: true })
      );
    }
    return NextResponse.json({ error: "Tab tidak dikenal" }, { status: 400 });
  }

  const [
    sppgAktif,
    totalSekolah,
    totalDistribusi,
    distribusiDikonfirmasiSekolah,
    totalSiswa,
    siswaDenganKonfirmasi,
    ratingOrangtua,
    ratingSemua,
  ] = await Promise.all([
    prisma.sppg.count({ where: { statusAktif: true } }),
    prisma.sekolah.count(),
    prisma.distribusi.count(),
    prisma.distribusi.count({ where: { status: { in: ["diterima", "bermasalah"] } } }),
    prisma.siswa.count(),
    prisma.konfirmasiOrangtua.findMany({
      distinct: ["siswaId"],
      select: { siswaId: true },
    }),
    prisma.rating.aggregate({ where: { orangtuaId: { not: null } }, _avg: { skor: true } }),
    prisma.rating.aggregate({ _avg: { skor: true } }),
  ]);
  // Tema E: status tindak lanjut pengaduan (agregat, tanpa identitas/isi).
  const perStatus = await prisma.pengaduan.groupBy({ by: ["status"], _count: { _all: true } });
  const jumlah = (st: string[]) => perStatus.filter((r) => st.includes(r.status)).reduce((a, r) => a + r._count._all, 0);

  const konsistensiPelaporanPersen =
    totalDistribusi > 0 ? Math.round((distribusiDikonfirmasiSekolah / totalDistribusi) * 100) : null;
  const partisipasiOrangtuaPersen =
    totalSiswa > 0 ? Math.round((siswaDenganKonfirmasi.length / totalSiswa) * 100) : null;

  return NextResponse.json({
    sppgAktif,
    totalSekolah,
    konsistensiPelaporanPersen,
    partisipasiOrangtuaPersen,
    kepuasanOrangtua: ratingOrangtua._avg.skor,
    kepuasanKeseluruhan: ratingSemua._avg.skor,
    tindakLanjut: {
      diterima: jumlah(["diterima"]),
      diproses: jumlah(["diverifikasi", "ditindaklanjuti"]),
      selesai: jumlah(["selesai", "tidak_terbukti"]),
    },
  });
}
