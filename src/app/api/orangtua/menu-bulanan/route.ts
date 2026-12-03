import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { TZ_OFFSET } from "@/lib/waktu";

// Kalender menu REALISASI per bulan buat orang tua (UT Des 2026: orang tua yg bekerja gak
// sempat cek tiap hari -> butuh tampilan bulanan). Ini menu yg benar-benar dikirim SPPG ke
// sekolah anak; menu RENCANA/siklus bulanan belum ada datanya -- dibangun bareng bank menu
// di Tema D (lihat README). Query: ?bulan=1-12&tahun=YYYY (default bulan berjalan, WIB).
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "orangtua") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orangtua = await prisma.orangtua.findUnique({
    where: { userId: session.user.id },
    include: { siswa: { select: { sekolahId: true, sekolah: { select: { namaSekolah: true, jenjang: true } } } } },
  });
  if (!orangtua) {
    return NextResponse.json({ error: "Data orangtua tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const url = new URL(req.url);
  const sekarang = new Date(Date.now() + 7 * 3600_000); // geser ke WIB utk ambil bulan/tahun
  const bulan = Number(url.searchParams.get("bulan")) || sekarang.getUTCMonth() + 1;
  const tahun = Number(url.searchParams.get("tahun")) || sekarang.getUTCFullYear();
  if (bulan < 1 || bulan > 12 || tahun < 2000 || tahun > 2100) {
    return NextResponse.json({ error: "Bulan/tahun tidak valid" }, { status: 400 });
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  const awal = new Date(`${tahun}-${pad(bulan)}-01T00:00:00${TZ_OFFSET.WIB}`);
  const akhir = new Date(
    `${bulan === 12 ? tahun + 1 : tahun}-${pad(bulan === 12 ? 1 : bulan + 1)}-01T00:00:00${TZ_OFFSET.WIB}`
  );

  const sekolahIds = [...new Set(orangtua.siswa.map((s) => s.sekolahId))];
  const distribusi = await prisma.distribusi.findMany({
    where: { sekolahId: { in: sekolahIds }, waktuKirim: { gte: awal, lt: akhir } },
    orderBy: { waktuKirim: "asc" },
    select: {
      id: true,
      sekolahId: true,
      status: true,
      waktuKirim: true,
      menu: {
        select: {
          untukWaktu: true,
          jenjang: true,
          nomorMenu: true,
          fotoUrl: true,
          deskripsi: true,
          items: {
            select: {
              id: true,
              namaMenu: true,
              siklus: true,
              energi: true,
              karbohidrat: true,
              lemak: true,
              proteinHewani: true,
              proteinNabati: true,
            },
          },
        },
      },
    },
  });

  const sekolah = Object.fromEntries(orangtua.siswa.map((s) => [s.sekolahId, s.sekolah]));

  return NextResponse.json({ bulan, tahun, sekolah, distribusi });
}
