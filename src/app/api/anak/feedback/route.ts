import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jawabanSchema, simpanFeedbackAnak } from "@/lib/suara-anak-server";
import { hitungLevel } from "@/lib/gamifikasi";

// Child Voice Interface (Fase 2, Bagian 6.7 Concept Note & Bagian 3.3 Dok Teknis).
// PUBLIK -- tanpa login, diakses lewat QR di lingkungan sekolah. NIS/NISN di sini CUMA
// dipakai buat resolve ke siswa & mastiin 1 anak gak ngisi 2x per menu/minggu -- BUKAN
// dibalikin ke client atau ditampilkan bebas ke role selain admin (lihat
// src/app/api/dinas/feedback-anak/route.ts).
//
// UT Des 2026 (Tema C): logika simpan dipindah ke src/lib/suara-anak-server.ts (dipakai
// bareng portal ortu & input luring sekolah); body nambah `caraMengisi` (isi sendiri /
// dibantu guru / dibantu ortu) & `durasiDetik`; response bawa progres gamifikasi.
const bodySchema = jawabanSchema.extend({
  nisNisn: z.string().trim().min(1),
  caraMengisi: z.enum(["sendiri", "dibantu_guru", "dibantu_ortu"]).default("sendiri"),
  lat: z.number().nullable().optional(),
  lng: z.number().nullable().optional(),
});

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }
  const { nisNisn, caraMengisi, lat, lng, ...jawaban } = parsed.data;

  const siswa = await prisma.siswa.findUnique({
    where: { nisNisn },
    include: { sekolah: { select: { lat: true, lng: true, modeSuaraAnak: true } } },
  });
  if (!siswa) {
    return NextResponse.json(
      { error: "NIS/NISN gak ketemu. Coba cek lagi, atau tanya Bapak/Ibu guru." },
      { status: 404 }
    );
  }

  const hasil = await simpanFeedbackAnak({ siswa, jawaban, caraMengisi, lat, lng });
  if (!hasil.ok) {
    return NextResponse.json({ error: hasil.error }, { status: hasil.status });
  }

  const jumlahIsi = await prisma.feedbackAnak.count({ where: { siswaId: siswa.id } });
  return NextResponse.json({ ok: true, mode: hasil.mode, gamifikasi: hitungLevel(jumlahIsi) });
}
