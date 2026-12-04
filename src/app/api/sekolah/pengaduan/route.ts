import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { kirimNotifikasi } from "@/lib/notifikasi";
import { kirimAlertInsiden } from "@/lib/alert-insiden";
import { cariPengaduanDobel } from "@/lib/pengaduan-server";
import { KODE_KATEGORI_PENGADUAN, formatNomorTiket, labelKategori, tentukanPenanggungJawab } from "@/lib/pengaduan";

// Fase 2, Bagian 6.5 -- kanal pengaduan trackable penuh, beda dari komplain ringkas
// distribusi.catatan (MVP). distribusiId opsional -- gak harus terikat 1 pengiriman.
//
// UT Des 2026: sekolah juga pakai jenis/kategori + penanggung jawab otomatis (sama dgn
// orang tua, src/lib/pengaduan.ts), & kiriman dobel ditolak.
const bodySchema = z.object({
  isi: z.string().trim().min(1, "Isi pengaduan wajib diisi").max(2000),
  jenis: z.enum(["masukan", "keluhan", "insiden"]),
  kategori: z.string().refine((k) => KODE_KATEGORI_PENGADUAN.includes(k), "Kategori tidak dikenal"),
  distribusiId: z.string().optional(),
  // Tema E: jumlah anak terdampak (opsional, utk insiden).
  jumlahTerdampak: z.number().int().min(0).max(100000).nullable().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "sekolah") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sekolah = await prisma.sekolah.findUnique({ where: { userId: session.user.id } });
  if (!sekolah) {
    return NextResponse.json({ error: "Data sekolah tidak ditemukan untuk akun ini" }, { status: 404 });
  }
  const pengaduan = await prisma.pengaduan.findMany({
    where: { sekolahId: sekolah.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ pengaduan });
}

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
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const { isi, jenis, kategori, distribusiId, jumlahTerdampak } = parsed.data;

  const dobel = await cariPengaduanDobel({ sekolahId: sekolah.id }, isi);
  if (dobel) {
    return NextResponse.json(
      { error: `Pengaduan yang sama sudah terkirim (${formatNomorTiket(dobel.nomor)}).` },
      { status: 409 }
    );
  }
  if (distribusiId) {
    const d = await prisma.distribusi.findFirst({ where: { id: distribusiId, sekolahId: sekolah.id } });
    if (!d) return NextResponse.json({ error: "Distribusi tidak ditemukan" }, { status: 404 });
  }

  const penanggungJawab = tentukanPenanggungJawab(jenis);
  const pengaduan = await prisma.pengaduan.create({
    data: {
      sekolahId: sekolah.id,
      sppgId: sekolah.sppgId,
      distribusiId: distribusiId || null,
      isi,
      jenis,
      kategori,
      penanggungJawab,
      jumlahTerdampak: jenis === "insiden" ? (jumlahTerdampak ?? null) : null,
    },
  });

  // Tema E: insiden -> alert "Laporan awal" ke Dinas, SPPG & kontak instansi (WA/email).
  if (jenis === "insiden") {
    await kirimAlertInsiden(pengaduan.id, "laporan_awal");
    return NextResponse.json({ pengaduan });
  }

  const penerima =
    penanggungJawab === "dinas"
      ? await prisma.user.findMany({ where: { role: { in: ["dinas", "admin"] } }, select: { id: true } })
      : await prisma.user.findMany({ where: { sppg: { id: sekolah.sppgId } }, select: { id: true } });
  await kirimNotifikasi(
    penerima.map((u) => u.id),
    {
      judul: `Pengaduan baru ${formatNomorTiket(pengaduan.nomor)} dari ${sekolah.namaSekolah}`,
      isi: `${labelKategori(kategori)}: ${isi.slice(0, 200)}`,
      tautan: penanggungJawab === "dinas" ? "/dinas" : "/sppg",
    }
  );

  return NextResponse.json({ pengaduan });
}
