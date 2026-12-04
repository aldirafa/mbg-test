import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sppgSesi } from "@/lib/bank-menu-server";
import { SEMUA_JENJANG } from "@/lib/jenjang";

// Rencana menu bulanan SPPG (Tema D, UT Des 2026): per tanggal + waktu makan (+ jenjang
// opsional) memilih 1 bank menu yg DISETUJUI ahli gizi. Dibandingkan dgn realisasi di
// portal ortu & dipakai deteksi substitusi saat unggah menu harian.

function rentangBulan(url: URL) {
  const sekarang = new Date(Date.now() + 7 * 3600_000);
  const bulan = Number(url.searchParams.get("bulan")) || sekarang.getUTCMonth() + 1;
  const tahun = Number(url.searchParams.get("tahun")) || sekarang.getUTCFullYear();
  if (bulan < 1 || bulan > 12 || tahun < 2000 || tahun > 2100) return null;
  const awal = new Date(Date.UTC(tahun, bulan - 1, 1));
  const akhir = new Date(Date.UTC(tahun, bulan, 1));
  return { bulan, tahun, awal, akhir };
}

export async function GET(req: Request) {
  const sppg = await sppgSesi();
  if (!sppg) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const r = rentangBulan(new URL(req.url));
  if (!r) return NextResponse.json({ error: "Bulan/tahun tidak valid" }, { status: 400 });

  const [rencana, bankMenu, realisasi] = await Promise.all([
    prisma.rencanaMenu.findMany({
      where: { sppgId: sppg.id, tanggal: { gte: r.awal, lt: r.akhir } },
      orderBy: [{ tanggal: "asc" }, { untukWaktu: "asc" }],
      include: { bankMenu: { select: { id: true, nama: true, fotoUrl: true, status: true } } },
    }),
    prisma.bankMenu.findMany({
      where: { sppgId: sppg.id, status: "disetujui" },
      orderBy: { nama: "asc" },
      select: { id: true, nama: true, jenjang: true, untukWaktu: true, fotoUrl: true, versi: true },
    }),
    prisma.menuHarian.findMany({
      where: { sppgId: sppg.id, tanggal: { gte: r.awal, lt: r.akhir } },
      select: {
        id: true,
        tanggal: true,
        untukWaktu: true,
        jenjang: true,
        substitusi: true,
        alasanSubstitusi: true,
        items: { select: { namaMenu: true } },
        distribusi: { select: { sekolah: { select: { namaSekolah: true } } } },
      },
    }),
  ]);
  return NextResponse.json({ bulan: r.bulan, tahun: r.tahun, rencana, bankMenu, realisasi });
}

const putSchema = z.object({
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  untukWaktu: z.enum(["pagi", "siang"]),
  jenjang: z.enum(SEMUA_JENJANG as [string, ...string[]]).nullable().optional(),
  // null = hapus rencana utk slot ini
  bankMenuId: z.string().nullable(),
});

export async function PUT(req: Request) {
  const sppg = await sppgSesi();
  if (!sppg) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = putSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Data rencana tidak valid" }, { status: 400 });
  const { tanggal: tgl, untukWaktu, bankMenuId } = parsed.data;
  const jenjang = (parsed.data.jenjang ?? null) as "SD" | "SMP" | "SMA" | null;
  const tanggal = new Date(`${tgl}T00:00:00.000Z`);

  // Unique [sppg, tanggal, waktu, jenjang] gak melindungi jenjang NULL di Postgres -> cari manual.
  const ada = await prisma.rencanaMenu.findFirst({ where: { sppgId: sppg.id, tanggal, untukWaktu, jenjang } });

  if (!bankMenuId) {
    if (!ada) return NextResponse.json({ ok: true });
    const dipakai = await prisma.menuHarian.count({ where: { rencanaMenuId: ada.id } });
    if (dipakai > 0) {
      return NextResponse.json({ error: "Rencana ini sudah punya realisasi, jadi tidak bisa dihapus" }, { status: 409 });
    }
    await prisma.rencanaMenu.delete({ where: { id: ada.id } });
    return NextResponse.json({ ok: true });
  }

  const bank = await prisma.bankMenu.findFirst({ where: { id: bankMenuId, sppgId: sppg.id } });
  if (!bank) return NextResponse.json({ error: "Bank menu tidak ditemukan" }, { status: 404 });
  if (bank.status !== "disetujui") {
    return NextResponse.json({ error: "Rencana hanya boleh memakai menu yang sudah disetujui ahli gizi" }, { status: 400 });
  }
  if (ada) {
    const dipakai = await prisma.menuHarian.count({ where: { rencanaMenuId: ada.id } });
    if (dipakai > 0) {
      return NextResponse.json(
        { error: "Menu hari ini sudah dikirim berdasarkan rencana ini. Perubahan dicatat sebagai substitusi saat unggah, bukan dengan mengubah rencana." },
        { status: 409 }
      );
    }
  }
  const rencana = ada
    ? await prisma.rencanaMenu.update({ where: { id: ada.id }, data: { bankMenuId } })
    : await prisma.rencanaMenu.create({ data: { sppgId: sppg.id, tanggal, untukWaktu, jenjang, bankMenuId } });
  return NextResponse.json({ rencana });
}
