import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { jawabanSchema, simpanFeedbackAnak } from "@/lib/suara-anak-server";

// Input LURING oleh sekolah (UT Des 2026, Tema C: "sediakan alternatif luring/pendampingan
// yang kemudian dapat dicatat ke sistem" -- mis. anak SD tanpa HP, atau HP dikumpulkan).
// Guru/operator memindahkan jawaban dari kertas/wawancara; ditandai luring_sekolah.
const bodySchema = jawabanSchema.extend({
  siswaId: z.string(),
  pernyataanPendamping: z.literal(true, { error: "Mohon centang pernyataan pendamping" }),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "sekolah") {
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
    where: { id: siswaId, sekolah: { userId: session.user.id } },
    include: { sekolah: { select: { lat: true, lng: true, modeSuaraAnak: true } } },
  });
  if (!siswa) return NextResponse.json({ error: "Siswa tidak ditemukan di sekolah ini" }, { status: 404 });

  const hasil = await simpanFeedbackAnak({
    siswa,
    jawaban,
    caraMengisi: "luring_sekolah",
    dicatatOlehUserId: session.user.id,
  });
  if (!hasil.ok) return NextResponse.json({ error: hasil.error }, { status: hasil.status });
  return NextResponse.json({ ok: true, mode: hasil.mode });
}
