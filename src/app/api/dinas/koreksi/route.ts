import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// Daftar pengajuan koreksi data penerimaan buat Dinas/Admin -- yg menunggu di atas.
export async function GET() {
  const session = await auth();
  if (!session?.user || !["dinas", "admin"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const koreksi = await prisma.koreksiDistribusi.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      distribusi: {
        select: {
          id: true,
          status: true,
          waktuKirim: true,
          sekolah: { select: { namaSekolah: true } },
          menu: { select: { porsiUmum: true, porsiKhusus: true, jumlahPorsi: true, untukWaktu: true, sppg: { select: { namaSppg: true } } } },
        },
      },
    },
  });
  const userIds = [...new Set(koreksi.flatMap((k) => [k.diajukanOlehUserId, k.diputuskanOlehUserId].filter(Boolean) as string[]))];
  const users = await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, nama: true } });
  const nama = Object.fromEntries(users.map((u) => [u.id, u.nama]));
  koreksi.sort((a, b) => Number(b.status === "menunggu") - Number(a.status === "menunggu"));
  return NextResponse.json({
    koreksi: koreksi.map((k) => ({
      ...k,
      diajukanOleh: nama[k.diajukanOlehUserId] ?? null,
      diputuskanOleh: k.diputuskanOlehUserId ? (nama[k.diputuskanOlehUserId] ?? null) : null,
    })),
  });
}
