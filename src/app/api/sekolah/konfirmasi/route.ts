import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma, SPPG_AMAN } from "@/lib/prisma";
import { checkTriangulasi } from "@/lib/triangulasi";
import { hitungHasilPenerimaan } from "@/lib/penerimaan";

const bodySchema = z.object({
  distribusiId: z.string(),
  waktuTerima: z.string(),
  porsiDiterimaUmum: z.number().int().min(0),
  porsiDiterimaKhusus: z.number().int().min(0),
  layakCount: z.number().int().min(0),
  tidakLayakCount: z.number().int().min(0),
  checklistBgn: z.record(z.string(), z.boolean()),
});

// Alur konfirmasi penerimaan (revisi rapat tim 14 Sep): waktu terima, pecahan porsi
// umum/khusus, hasil hitung layak/tidak layak, & checklist pra-penerimaan BGN penuh
// (src/lib/bgn-checklist.ts). Aturan status/catatan ada di src/lib/penerimaan.ts (dipakai
// bareng persetujuan koreksi Dinas).
//
// UT Des 2026: (1) rekonsiliasi porsi -- isian yg gak konsisten (diterima > dikirim, layak +
// tidak layak != diterima) DITOLAK 400 biar dibetulkan dulu; selisih yg valid (porsi kurang /
// tidak layak) bikin distribusi "bermasalah". (2) Keterlambatan dihitung sistem dari jadwal
// acuan sekolah (fallback kirim->terima kalau jadwal belum diatur). (3) Konfirmasi cuma
// sekali -- salah isi diperbaiki lewat pengajuan koreksi (/api/sekolah/koreksi).
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "sekolah") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sekolah = await prisma.sekolah.findUnique({ where: { userId: session.user.id } });
  if (!sekolah) {
    return NextResponse.json({ error: "Data sekolah tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }
  const { distribusiId, waktuTerima, ...isian } = parsed.data;

  const waktuTerimaDate = new Date(waktuTerima);
  if (Number.isNaN(waktuTerimaDate.getTime())) {
    return NextResponse.json({ error: "Waktu tiba wajib diisi dengan tanggal/jam yang valid" }, { status: 400 });
  }
  if (waktuTerimaDate.getTime() > Date.now() + 5 * 60_000) {
    return NextResponse.json({ error: "Waktu tiba tidak boleh di masa depan" }, { status: 400 });
  }

  const existing = await prisma.distribusi.findFirst({
    where: { id: distribusiId, sekolahId: sekolah.id },
    include: { menu: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Distribusi tidak ditemukan" }, { status: 404 });
  }
  if (existing.status !== "dikirim") {
    return NextResponse.json(
      { error: "Distribusi ini sudah dikonfirmasi sebelumnya. Jika ada yang salah, ajukan koreksi." },
      { status: 409 }
    );
  }

  const hasil = hitungHasilPenerimaan(
    { waktuTerima: waktuTerimaDate, ...isian },
    {
      waktuKirim: existing.waktuKirim,
      porsiUmum: existing.menu.porsiUmum,
      porsiKhusus: existing.menu.porsiKhusus,
      jumlahPorsi: existing.menu.jumlahPorsi,
      untukWaktu: existing.menu.untukWaktu,
      jadwalTerimaPagi: sekolah.jadwalTerimaPagi,
      jadwalTerimaSiang: sekolah.jadwalTerimaSiang,
      zonaWaktu: sekolah.zonaWaktu,
    }
  );
  if (hasil.galat.length > 0) {
    return NextResponse.json({ error: hasil.galat.join(" "), galat: hasil.galat }, { status: 400 });
  }

  // Guard balapan dobel-klik/2 tab: update cuma kalau statusnya MASIH "dikirim".
  const { count } = await prisma.distribusi.updateMany({
    where: { id: distribusiId, status: "dikirim" },
    data: {
      status: hasil.bermasalah ? "bermasalah" : "diterima",
      waktuTerima: waktuTerimaDate,
      porsiDiterima: isian.porsiDiterimaUmum + isian.porsiDiterimaKhusus,
      porsiDiterimaUmum: isian.porsiDiterimaUmum,
      porsiDiterimaKhusus: isian.porsiDiterimaKhusus,
      layakCount: isian.layakCount,
      tidakLayakCount: isian.tidakLayakCount,
      checklistBgn: isian.checklistBgn,
      ketepatanWaktu: hasil.ketepatan.ketepatanWaktu,
      jadwalTerima: hasil.ketepatan.jadwalTerima,
      terlambatMenit: hasil.ketepatan.terlambatMenit,
      catatan: hasil.catatan,
    },
  });
  if (count === 0) {
    return NextResponse.json({ error: "Distribusi ini sudah dikonfirmasi sebelumnya." }, { status: 409 });
  }

  if (hasil.bermasalah) {
    await checkTriangulasi(distribusiId);
  }

  const distribusi = await prisma.distribusi.findUnique({
    where: { id: distribusiId },
    include: { menu: { include: { sppg: { select: SPPG_AMAN } } } },
  });

  return NextResponse.json({
    distribusi,
    bermasalah: hasil.bermasalah,
    ringkasan: { ...hasil.rekon, ketepatan: hasil.ketepatan },
  });
}
