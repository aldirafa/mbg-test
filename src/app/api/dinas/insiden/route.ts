import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma, SPPG_AMAN } from "@/lib/prisma";
import { STATUS_PENGADUAN_TERTUTUP } from "@/lib/status";

// Panel "Alert Insiden" di atas Dashboard Dinas (Tema E): insiden yg masih terbuka +
// insiden 30 hari terakhir, lengkap dgn tahap (Laporan awal / Terkonfirmasi) & jejak
// alert (siapa saja yg dikabari, lewat kanal apa).
const HARI = 24 * 3600_000;

export async function GET() {
  const session = await auth();
  if (!session?.user || !["dinas", "admin"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const SEKOLAH = { select: { namaSekolah: true, kabupatenKota: true } } as const;
  const rows = await prisma.pengaduan.findMany({
    where: {
      jenis: "insiden",
      OR: [
        { status: { notIn: STATUS_PENGADUAN_TERTUTUP as ("selesai" | "tidak_terbukti")[] } },
        { createdAt: { gte: new Date(Date.now() - 30 * HARI) } },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      nomor: true,
      isi: true,
      status: true,
      kategori: true,
      createdAt: true,
      jumlahTerdampak: true,
      tingkatKeparahan: true,
      terkonfirmasiAt: true,
      sekolah: SEKOLAH,
      distribusi: { select: { sekolah: SEKOLAH } },
      siswa: { select: { sekolah: SEKOLAH } },
      orangtua: { select: { siswa: { select: { sekolah: SEKOLAH }, take: 1 } } },
      sppg: { select: SPPG_AMAN },
      alertInsiden: { orderBy: { createdAt: "asc" }, select: { id: true, tahap: true, penerima: true, createdAt: true } },
    },
  });
  return NextResponse.json({
    insiden: rows.map(({ sekolah, distribusi, siswa, orangtua, ...r }) => ({
      ...r,
      sekolah: sekolah ?? distribusi?.sekolah ?? siswa?.sekolah ?? orangtua?.siswa[0]?.sekolah ?? null,
    })),
  });
}
