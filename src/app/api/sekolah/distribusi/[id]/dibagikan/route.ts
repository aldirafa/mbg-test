import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// Tahap terakhir tracking: sekolah menandai makanan sudah dibagikan ke anak (Tema D, UT
// Des 2026). Hanya setelah sekolah mencatat penerimaan.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "sekolah") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sekolah = await prisma.sekolah.findUnique({ where: { userId: session.user.id } });
  if (!sekolah) return NextResponse.json({ error: "Data sekolah tidak ditemukan" }, { status: 404 });
  const { id } = await params;
  const d = await prisma.distribusi.findFirst({ where: { id, sekolahId: sekolah.id } });
  if (!d) return NextResponse.json({ error: "Distribusi tidak ditemukan" }, { status: 404 });
  if (d.status === "dikirim") {
    return NextResponse.json({ error: "Catat penerimaan makanan dulu sebelum menandai sudah dibagikan" }, { status: 409 });
  }
  if (d.dibagikanAt) return NextResponse.json({ error: "Sudah ditandai dibagikan" }, { status: 409 });
  const updated = await prisma.distribusi.update({
    where: { id },
    data: { dibagikanAt: new Date() },
    select: { id: true, dibagikanAt: true },
  });
  return NextResponse.json({ distribusi: updated });
}
