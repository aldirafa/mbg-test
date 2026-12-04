import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma, SPPG_AMAN } from "@/lib/prisma";
import { checkTriangulasi } from "@/lib/triangulasi";

const bodySchema = z.object({
  distribusiId: z.string(),
  catatan: z.string().min(1),
});

// Komplain ringkas terikat ke satu distribusi (mis. porsi kurang / kualitas turun).
// Ini BUKAN sistem pengaduan trackable penuh (entitas pengaduan menyusul di Fase 2).
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "sekolah") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sekolah = await prisma.sekolah.findUnique({ where: { userId: session.user.id } });
  if (!sekolah) {
    return NextResponse.json({ error: "Data sekolah tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }
  const { distribusiId, catatan } = parsed.data;

  const existing = await prisma.distribusi.findFirst({
    where: { id: distribusiId, sekolahId: sekolah.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Distribusi tidak ditemukan" }, { status: 404 });
  }

  const distribusi = await prisma.distribusi.update({
    where: { id: distribusiId },
    data: {
      status: "bermasalah",
      catatan,
      waktuTerima: existing.waktuTerima ?? new Date(),
    },
    include: { menu: { include: { sppg: { select: SPPG_AMAN } } } },
  });

  await checkTriangulasi(distribusi.id);

  return NextResponse.json({ distribusi });
}
