import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { kirimNotifikasi } from "@/lib/notifikasi";

// SPPG menulis pengumuman tindak lanjut utk anak (UT Des 2026, Tema C: "laporkan hasil
// secara agregat kepada siswa"). Status awal "menunggu" -- baru tampil di halaman Suara
// Anak setelah disetujui Dinas (keputusan user).
const bodySchema = z.object({
  sekolahId: z.string().optional(), // kosong = semua sekolah yg dilayani
  judul: z.string().trim().min(3).max(120),
  isi: z.string().trim().min(10).max(1000),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "sppg") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sppg = await prisma.sppg.findUnique({ where: { userId: session.user.id }, include: { sekolahList: true } });
  if (!sppg) return NextResponse.json({ error: "Data SPPG tidak ditemukan untuk akun ini" }, { status: 404 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const { sekolahId, judul, isi } = parsed.data;
  if (sekolahId && !sppg.sekolahList.some((s) => s.id === sekolahId)) {
    return NextResponse.json({ error: "Sekolah tidak dilayani SPPG ini" }, { status: 400 });
  }

  const pengumuman = await prisma.pengumumanTindakLanjut.create({
    data: { sppgId: sppg.id, sekolahId: sekolahId || null, judul, isi },
  });

  const dinas = await prisma.user.findMany({ where: { role: { in: ["dinas", "admin"] } }, select: { id: true } });
  await kirimNotifikasi(
    dinas.map((u) => u.id),
    { judul: `Pengumuman tindak lanjut dari ${sppg.namaSppg} menunggu persetujuan`, isi: judul, tautan: "/dinas" }
  );

  return NextResponse.json({ pengumuman }, { status: 201 });
}
