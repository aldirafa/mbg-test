import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// Lupa PIN Mode Ahli Gizi -> Dinas/Admin menghapus PIN; SPPG lalu mengatur PIN baru.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || !["dinas", "admin"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const sppg = await prisma.sppg.findUnique({ where: { id } });
  if (!sppg) return NextResponse.json({ error: "SPPG tidak ditemukan" }, { status: 404 });
  await prisma.sppg.update({
    where: { id },
    data: { pinAhliGiziHash: null, pinGagal: 0, pinTerkunciSampai: null },
  });
  return NextResponse.json({ ok: true });
}
