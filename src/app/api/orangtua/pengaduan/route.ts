import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { kirimNotifikasi } from "@/lib/notifikasi";
import { kirimAlertInsiden } from "@/lib/alert-insiden";
import { cariPengaduanDobel } from "@/lib/pengaduan-server";
import {
  KODE_KATEGORI_PENGADUAN,
  formatNomorTiket,
  labelKategori,
  tentukanPenanggungJawab,
} from "@/lib/pengaduan";

// UT Des 2026: pengaduan ortu sekarang berjenis (masukan/keluhan/insiden) & berkategori,
// dapat nomor tiket, & penanggung jawab otomatis (lihat src/lib/pengaduan.ts). SPPG
// tujuan diturunkan dari sekolah anak di server (bukan dari client).
const bodySchema = z.object({
  isi: z.string().trim().min(1, "Isi pengaduan wajib diisi").max(2000),
  jenis: z.enum(["masukan", "keluhan", "insiden"]),
  kategori: z.string().refine((k) => KODE_KATEGORI_PENGADUAN.includes(k), "Kategori tidak dikenal"),
  siswaId: z.string().optional(),
  distribusiId: z.string().optional(),
  // Tema E: jumlah anak terdampak (opsional, utk insiden).
  jumlahTerdampak: z.number().int().min(0).max(100000).nullable().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "orangtua") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const orangtua = await prisma.orangtua.findUnique({ where: { userId: session.user.id } });
  if (!orangtua) {
    return NextResponse.json({ error: "Data orangtua tidak ditemukan untuk akun ini" }, { status: 404 });
  }
  const pengaduan = await prisma.pengaduan.findMany({
    where: { orangtuaId: orangtua.id },
    orderBy: { createdAt: "desc" },
    include: { siswa: { select: { nama: true } }, sppg: { select: { namaSppg: true } } },
  });
  return NextResponse.json({ pengaduan });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "orangtua") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const orangtua = await prisma.orangtua.findUnique({
    where: { userId: session.user.id },
    include: { siswa: { include: { sekolah: { select: { sppgId: true, namaSekolah: true } } } } },
  });
  if (!orangtua) {
    return NextResponse.json({ error: "Data orangtua tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const { isi, jenis, kategori, siswaId, distribusiId } = parsed.data;

  const dobel = await cariPengaduanDobel({ orangtuaId: orangtua.id }, isi);
  if (dobel) {
    return NextResponse.json(
      { error: `Pengaduan yang sama sudah terkirim (${formatNomorTiket(dobel.nomor)}).` },
      { status: 409 }
    );
  }

  const anak = siswaId ? orangtua.siswa.find((s) => s.id === siswaId) : orangtua.siswa[0];
  if (!anak) {
    return NextResponse.json({ error: "Data anak tidak ditemukan untuk akun ini" }, { status: 403 });
  }
  if (distribusiId) {
    const d = await prisma.distribusi.findFirst({ where: { id: distribusiId, sekolahId: anak.sekolahId } });
    if (!d) return NextResponse.json({ error: "Distribusi tidak terkait dengan sekolah anak" }, { status: 403 });
  }

  const penanggungJawab = tentukanPenanggungJawab(jenis);
  const pengaduan = await prisma.pengaduan.create({
    data: {
      orangtuaId: orangtua.id,
      sppgId: anak.sekolah.sppgId,
      siswaId: siswaId ? anak.id : null,
      distribusiId: distribusiId || null,
      isi,
      jenis,
      kategori,
      penanggungJawab,
      jumlahTerdampak: jenis === "insiden" ? (parsed.data.jumlahTerdampak ?? null) : null,
    },
  });

  // Tema E: insiden -> alert "Laporan awal" ke Dinas, SPPG & kontak instansi (WA/email).
  if (jenis === "insiden") {
    await kirimAlertInsiden(pengaduan.id, "laporan_awal");
    return NextResponse.json({ pengaduan });
  }

  // Pihak yg perlu tahu: insiden -> semua akun Dinas/Admin; lainnya -> akun SPPG terkait.
  const penerima =
    penanggungJawab === "dinas"
      ? await prisma.user.findMany({ where: { role: { in: ["dinas", "admin"] } }, select: { id: true } })
      : await prisma.user.findMany({ where: { sppg: { id: anak.sekolah.sppgId } }, select: { id: true } });
  await kirimNotifikasi(
    penerima.map((u) => u.id),
    {
      judul: `Pengaduan baru ${formatNomorTiket(pengaduan.nomor)}`,
      isi: `${labelKategori(kategori)} · ${anak.sekolah.namaSekolah}: ${isi.slice(0, 200)}`,
      tautan: penanggungJawab === "dinas" ? "/dinas" : "/sppg",
    }
  );

  return NextResponse.json({ pengaduan });
}
