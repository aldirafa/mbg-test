import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { kebutuhanKhususSchema } from "@/lib/kebutuhan-khusus-schema";

// Ubah profil alergi/disabilitas 1 anak dari tab Profil Anak (UT Des 2026: "data alergi
// disimpan sebagai profil kebutuhan khusus dan hanya diperbarui ketika ada perubahan").
// Rekap sekolah/SPPG ikut berubah otomatis krn dihitung langsung dari tabel ini.
const bodySchema = kebutuhanKhususSchema.extend({ siswaId: z.string() });

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "orangtua") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orangtua = await prisma.orangtua.findUnique({ where: { userId: session.user.id } });
  if (!orangtua) {
    return NextResponse.json({ error: "Data orangtua tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const { siswaId, ...data } = parsed.data;

  const siswa = await prisma.siswa.findFirst({ where: { id: siswaId, orangtuaId: orangtua.id } });
  if (!siswa) {
    return NextResponse.json({ error: "Data siswa tidak ditemukan untuk akun ini" }, { status: 403 });
  }

  const kk = { ...data, diubahOlehUserId: session.user.id };
  const kebutuhanKhusus = await prisma.kebutuhanKhususSiswa.upsert({
    where: { siswaId },
    create: { siswaId, ...kk },
    update: kk,
  });

  return NextResponse.json({ kebutuhanKhusus });
}
