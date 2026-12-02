import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { STATUS_PENGADUAN_TERTUTUP } from "@/lib/status";

export async function GET() {
  const session = await auth();
  if (!session?.user || !["dinas", "admin"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const pengaduan = await prisma.pengaduan.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      sekolah: true,
      orangtua: true,
      sppg: true,
      siswa: { select: { nama: true, kelas: true, sekolah: { select: { namaSekolah: true } } } },
    },
  });
  // UT Des 2026: insiden keamanan pangan yg belum selesai selalu di paling atas.
  const prioritas = (p: (typeof pengaduan)[number]) => (p.jenis === "insiden" && !STATUS_PENGADUAN_TERTUTUP.includes(p.status) ? 0 : 1);
  pengaduan.sort((a, b) => prioritas(a) - prioritas(b));
  return NextResponse.json({ pengaduan });
}
