import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { susunPapanKelas } from "@/lib/gamifikasi";
import { ringkasSuaraAnak, SELECT_AGREGAT } from "@/lib/suara-anak-agregat";
import { getMingguIni } from "@/lib/refleksi-mingguan";
import { partisipasiKelasMingguIni, targetPenilaian } from "@/lib/suara-anak-server";

// Suara Anak di portal Sekolah (UT Des 2026, Tema C: "kepala sekolah perlu membaca
// feedback"): ringkasan agregat sekolahnya sendiri (tanpa identitas, min. 5 jawaban),
// partisipasi per kelas, & daftar siswa yg BELUM mengisi periode ini (buat input luring
// anak tanpa HP -- cuma status sudah/belum, BUKAN isi jawaban).
export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "sekolah") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sekolah = await prisma.sekolah.findUnique({ where: { userId: session.user.id } });
  if (!sekolah) {
    return NextResponse.json({ error: "Data sekolah tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const sejak14Hari = new Date(Date.now() - 14 * 24 * 3600_000);
  const sejak30Hari = new Date(Date.now() - 30 * 24 * 3600_000);
  const [siswa, entri14, entri30, perKelas] = await Promise.all([
    prisma.siswa.findMany({
      where: { sekolahId: sekolah.id },
      orderBy: [{ kelas: "asc" }, { nama: "asc" }],
      select: { id: true, nama: true, kelas: true },
    }),
    prisma.feedbackAnak.findMany({
      where: { siswa: { sekolahId: sekolah.id }, createdAt: { gte: sejak14Hari } },
      select: SELECT_AGREGAT,
    }),
    prisma.feedbackAnak.findMany({
      where: { siswa: { sekolahId: sekolah.id }, createdAt: { gte: sejak30Hari } },
      select: { durasiDetik: true, caraMengisi: true },
    }),
    partisipasiKelasMingguIni(sekolah.id),
  ]);

  // Status sudah/belum mengisi periode berjalan per siswa.
  const target = await targetPenilaian({ id: "", sekolahId: sekolah.id, sekolah });
  const sudah = await prisma.feedbackAnak.findMany({
    where:
      target.mode === "mingguan"
        ? { periodeMulai: getMingguIni(), siswa: { sekolahId: sekolah.id } }
        : { distribusiId: target.distribusi?.id ?? "__tidak_ada__" },
    select: { siswaId: true },
  });
  const sudahSet = new Set(sudah.map((s) => s.siswaId));
  const durasi = entri30.map((e) => e.durasiDetik).filter((d): d is number => d != null).sort((a, b) => a - b);

  return NextResponse.json({
    mode: sekolah.modeSuaraAnak,
    adaYangDinilai: target.mode === "mingguan" || target.distribusi != null,
    ringkasan: ringkasSuaraAnak(entri14),
    papanKelas: susunPapanKelas(siswa, perKelas),
    siswa: siswa.map((s) => ({ ...s, sudahMengisi: sudahSet.has(s.id) })),
    // Target desain <= 5 menit (masukan anak) -- median lama pengisian 30 hari terakhir.
    medianDurasiDetik: durasi.length ? durasi[Math.floor(durasi.length / 2)] : null,
  });
}
