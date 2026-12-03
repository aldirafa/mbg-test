import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// SPPG cuma baca pengaduan yang terkait diri sendiri (role matrix Bagian 4) -- gak bisa
// ubah status, itu wewenang Dinas. UT Des 2026 (pengaduan SPPG lambat dimuat): cuma ambil
// field yg ditampilkan (dulu ikut seluruh baris sekolah & orang tua, termasuk no. WA ortu
// yg gak perlu dilihat SPPG) & dibatasi 100 terbaru.
export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "sppg") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sppg = await prisma.sppg.findUnique({ where: { userId: session.user.id } });
  if (!sppg) {
    return NextResponse.json({ error: "Data SPPG tidak ditemukan untuk akun ini" }, { status: 404 });
  }
  const pengaduan = await prisma.pengaduan.findMany({
    where: { sppgId: sppg.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      sekolah: { select: { namaSekolah: true } },
      orangtua: { select: { nama: true } },
    },
  });
  return NextResponse.json({ pengaduan });
}
