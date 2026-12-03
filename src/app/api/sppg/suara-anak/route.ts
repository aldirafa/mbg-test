import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ringkasSuaraAnak, SELECT_AGREGAT } from "@/lib/suara-anak-agregat";

// Suara Anak buat SPPG (UT Des 2026, Tema C: "pimpinan SPPG perlu membaca feedback karena
// memegang kendali produksi"). Agregat TANPA identitas anak (min. 5 jawaban per ringkasan):
// per sekolah (30 hari) & per menu yg dikirim (10 distribusi terakhir, mode harian).
export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "sppg") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sppg = await prisma.sppg.findUnique({
    where: { userId: session.user.id },
    include: { sekolahList: { select: { id: true, namaSekolah: true, modeSuaraAnak: true } } },
  });
  if (!sppg) return NextResponse.json({ error: "Data SPPG tidak ditemukan untuk akun ini" }, { status: 404 });

  const sejak30Hari = new Date(Date.now() - 30 * 24 * 3600_000);
  const perSekolah = await Promise.all(
    sppg.sekolahList.map(async (s) => ({
      sekolah: s,
      ringkasan: ringkasSuaraAnak(
        await prisma.feedbackAnak.findMany({
          where: { siswa: { sekolahId: s.id }, createdAt: { gte: sejak30Hari } },
          select: SELECT_AGREGAT,
        })
      ),
    }))
  );

  const distribusi = await prisma.distribusi.findMany({
    where: { menu: { sppgId: sppg.id } },
    orderBy: { waktuKirim: "desc" },
    take: 10,
    select: {
      id: true,
      waktuKirim: true,
      sekolah: { select: { namaSekolah: true } },
      menu: { select: { nomorMenu: true, untukWaktu: true, items: { select: { namaMenu: true } } } },
      feedbackAnak: { select: SELECT_AGREGAT },
    },
  });
  const perMenu = distribusi.map(({ feedbackAnak, ...d }) => ({ ...d, ringkasan: ringkasSuaraAnak(feedbackAnak) }));

  const pengumuman = await prisma.pengumumanTindakLanjut.findMany({
    where: { sppgId: sppg.id },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { sekolah: { select: { namaSekolah: true } } },
  });

  return NextResponse.json({ perSekolah, perMenu, pengumuman, sekolahList: sppg.sekolahList });
}
