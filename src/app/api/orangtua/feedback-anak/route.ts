import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// Ringkasan Suara Anak buat orang tua (UT Des 2026: "umpan balik anak perlu diketahui
// orang tua" + keputusan user: jawaban anak SENDIRI + ringkasan agregat sekolah).
// - Jawaban individual cuma jawaban anak dari akun ini, 14 hari terakhir.
// - Agregat sekolah cuma ditampilkan kalau minimal AGREGAT_MIN jawaban, biar gak bisa
//   ditebak jawaban anak lain dari angka yg terlalu kecil.
// - POST = klarifikasi orang tua, disimpan TERPISAH (KlarifikasiFeedbackAnak); jawaban asli
//   anak gak pernah diubah.
const RENTANG_HARI = 14;
const AGREGAT_MIN = 5;

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "orangtua") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const orangtua = await prisma.orangtua.findUnique({
    where: { userId: session.user.id },
    include: { siswa: { select: { id: true, nama: true, sekolahId: true } } },
  });
  if (!orangtua) {
    return NextResponse.json({ error: "Data orangtua tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const sejak = new Date(Date.now() - RENTANG_HARI * 24 * 3600_000);

  const children = await Promise.all(
    orangtua.siswa.map(async (siswa) => {
      const jawaban = await prisma.feedbackAnak.findMany({
        where: { siswaId: siswa.id, createdAt: { gte: sejak } },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          createdAt: true,
          suka: true,
          habis: true,
          penilaian: true,
          alasanSuka: true,
          alasanKurangSuka: true,
          alasanKurangSukaLainnya: true,
          kondisiHabis: true,
          alasanTidakHabis: true,
          alasanTidakHabisLainnya: true,
          kondisiKemasan: true,
          perbaikanDiinginkan: true,
          catatanPerbaikan: true,
          caraMengisi: true,
          mode: true,
          periodeMulai: true,
          distribusi: { select: { waktuKirim: true, menu: { select: { items: { select: { namaMenu: true } } } } } },
          klarifikasi: {
            where: { orangtuaId: orangtua.id },
            orderBy: { createdAt: "asc" },
            select: { id: true, isi: true, createdAt: true },
          },
        },
      });

      const semua = await prisma.feedbackAnak.findMany({
        where: { distribusi: { sekolahId: siswa.sekolahId }, createdAt: { gte: sejak } },
        select: { penilaian: true, suka: true, kondisiHabis: true, habis: true },
      });
      // Data lama (sebelum redesign 20 Sep) cuma punya boolean suka/habis -> fallback.
      const agregat =
        semua.length >= AGREGAT_MIN
          ? {
              total: semua.length,
              penilaian: {
                suka: semua.filter((f) => (f.penilaian ?? (f.suka ? "suka" : "tidak_suka")) === "suka").length,
                biasa: semua.filter((f) => f.penilaian === "biasa").length,
                tidak_suka: semua.filter((f) => (f.penilaian ?? (f.suka ? "suka" : "tidak_suka")) === "tidak_suka")
                  .length,
              },
              habis: semua.filter((f) => (f.kondisiHabis ? f.kondisiHabis === "habis" : f.habis)).length,
            }
          : null;

      return { siswa: { id: siswa.id, nama: siswa.nama }, jawaban, agregat };
    })
  );

  return NextResponse.json({ rentangHari: RENTANG_HARI, agregatMin: AGREGAT_MIN, children });
}

const bodySchema = z.object({
  feedbackAnakId: z.string(),
  isi: z.string().trim().min(1, "Isi klarifikasi wajib diisi").max(1000),
});

export async function POST(req: Request) {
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

  // Cuma boleh klarifikasi jawaban anaknya sendiri.
  const feedback = await prisma.feedbackAnak.findFirst({
    where: { id: parsed.data.feedbackAnakId, siswa: { orangtuaId: orangtua.id } },
    select: { id: true },
  });
  if (!feedback) {
    return NextResponse.json({ error: "Jawaban tidak ditemukan untuk anak di akun ini" }, { status: 403 });
  }

  const klarifikasi = await prisma.klarifikasiFeedbackAnak.create({
    data: { feedbackAnakId: feedback.id, orangtuaId: orangtua.id, isi: parsed.data.isi },
  });
  return NextResponse.json({ klarifikasi });
}
