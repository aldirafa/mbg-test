import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// Daftar pengumuman tindak lanjut SPPG utk anak -- yg menunggu persetujuan di atas.
export async function GET() {
  const session = await auth();
  if (!session?.user || !["dinas", "admin"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const pengumuman = await prisma.pengumumanTindakLanjut.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { sppg: { select: { namaSppg: true } }, sekolah: { select: { namaSekolah: true } } },
  });
  pengumuman.sort((a, b) => Number(b.status === "menunggu") - Number(a.status === "menunggu"));
  return NextResponse.json({ pengumuman });
}
