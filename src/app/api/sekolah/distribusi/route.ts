import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma, SPPG_AMAN } from "@/lib/prisma";
import { trackingDistribusi } from "@/lib/tracking-server";

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "sekolah") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sekolah = await prisma.sekolah.findUnique({ where: { userId: session.user.id } });
  if (!sekolah) {
    return NextResponse.json({ error: "Data sekolah tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const distribusi = await prisma.distribusi.findMany({
    where: { sekolahId: sekolah.id },
    orderBy: { waktuKirim: "desc" },
    include: {
      menu: {
        include: {
          sppg: { select: SPPG_AMAN },
          items: true,
          bankMenu: { select: { nama: true, fotoUrl: true } },
          rencanaMenu: { select: { bankMenu: { select: { nama: true } } } },
        },
      },
      // UT Des 2026: riwayat koreksi (jejak audit) ikut ditampilkan di rincian.
      koreksi: { orderBy: { createdAt: "desc" } },
    },
    take: 20,
  });

  return NextResponse.json({
    // Tema D: tracking tahapan + info perubahan menu ikut dikirim.
    distribusi: distribusi.map((d) => ({ ...d, tracking: trackingDistribusi(d, d.menu) })),
    // Konteks buat preview klasifikasi keterlambatan di form (dihitung ulang di server).
    jadwal: {
      pagi: sekolah.jadwalTerimaPagi,
      siang: sekolah.jadwalTerimaSiang,
      zonaWaktu: sekolah.zonaWaktu,
    },
  });
}
