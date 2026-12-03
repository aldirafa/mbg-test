import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { jawabanSchema, simpanFeedbackAnak } from "@/lib/suara-anak-server";

// Orang tua mengisi Suara Anak anaknya dari portal ortu setelah bertanya di rumah (UT Des
// 2026, Tema C: "kanal bantuan orang tua utk anak yg belum dapat mengisi mandiri"). Ditandai
// caraMengisi = dibantu_ortu & dihitung terpisah dari jawaban yg diisi anak sendiri.
const bodySchema = jawabanSchema.extend({
  siswaId: z.string(),
  pernyataanPendamping: z.literal(true, { error: "Mohon centang pernyataan pendamping" }),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "orangtua") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  // pernyataanPendamping cuma divalidasi; field lain di luar jawaban diabaikan saat simpan.
  const { siswaId } = parsed.data;
  const jawaban = parsed.data;

  const siswa = await prisma.siswa.findFirst({
    where: { id: siswaId, orangtua: { userId: session.user.id } },
    include: { sekolah: { select: { lat: true, lng: true, modeSuaraAnak: true } } },
  });
  if (!siswa) {
    return NextResponse.json({ error: "Data anak tidak ditemukan untuk akun ini" }, { status: 403 });
  }

  const hasil = await simpanFeedbackAnak({
    siswa,
    jawaban,
    caraMengisi: "dibantu_ortu",
    dicatatOlehUserId: session.user.id,
  });
  if (!hasil.ok) return NextResponse.json({ error: hasil.error }, { status: hasil.status });
  return NextResponse.json({ ok: true, mode: hasil.mode });
}
