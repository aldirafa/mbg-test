import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma, SPPG_AMAN } from "@/lib/prisma";
import { kirimNotifikasi } from "@/lib/notifikasi";

// Dinas/Admin menyetujui/menolak pengumuman tindak lanjut sebelum tampil ke anak. Pakar:
// "jangan tampilkan klaim ... sebelum terverifikasi" -- makanya lewat persetujuan.
const bodySchema = z.object({
  keputusan: z.enum(["setuju", "tolak"]),
  catatan: z.string().trim().max(500).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || !["dinas", "admin"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  const { keputusan, catatan } = parsed.data;
  if (keputusan === "tolak" && !catatan) {
    return NextResponse.json({ error: "Alasan penolakan wajib diisi" }, { status: 400 });
  }

  const p = await prisma.pengumumanTindakLanjut.findUnique({ where: { id }, include: { sppg: { select: SPPG_AMAN } } });
  if (!p) return NextResponse.json({ error: "Pengumuman tidak ditemukan" }, { status: 404 });
  if (p.status !== "menunggu") return NextResponse.json({ error: "Pengumuman ini sudah diputuskan" }, { status: 409 });

  const updated = await prisma.pengumumanTindakLanjut.update({
    where: { id },
    data: {
      status: keputusan === "setuju" ? "disetujui" : "ditolak",
      catatanDinas: catatan || null,
      diputuskanOlehUserId: session.user.id,
      diputuskanAt: new Date(),
    },
  });

  await kirimNotifikasi([p.sppg.userId], {
    judul: `Pengumuman "${p.judul}" ${keputusan === "setuju" ? "disetujui & tampil ke siswa" : "ditolak"}`,
    isi: catatan || "",
    tautan: "/sppg",
  });

  return NextResponse.json({ pengumuman: updated });
}
