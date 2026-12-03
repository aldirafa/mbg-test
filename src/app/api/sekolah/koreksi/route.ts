import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { kirimNotifikasi } from "@/lib/notifikasi";
import { hitungHasilPenerimaan, type DataKoreksi } from "@/lib/penerimaan";

// Sekolah mengajukan koreksi data penerimaan yg sudah dikonfirmasi (UT Des 2026: "jangan
// menimpa data awal tanpa riwayat"). Data distribusi BELUM berubah di sini -- baru berubah
// kalau Dinas menyetujui (/api/dinas/koreksi/[id]). Usulan divalidasi pakai aturan yg sama
// dgn konfirmasi biar Dinas gak dikirimi usulan yg mustahil.
const bodySchema = z.object({
  distribusiId: z.string(),
  alasan: z.string().trim().min(5, "Alasan koreksi wajib diisi (min. 5 karakter)").max(1000),
  waktuTerima: z.string(),
  porsiDiterimaUmum: z.number().int().min(0),
  porsiDiterimaKhusus: z.number().int().min(0),
  layakCount: z.number().int().min(0),
  tidakLayakCount: z.number().int().min(0),
});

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
  const { distribusiId, alasan, waktuTerima, ...porsi } = parsed.data;
  const waktuTerimaDate = new Date(waktuTerima);
  if (Number.isNaN(waktuTerimaDate.getTime())) {
    return NextResponse.json({ error: "Waktu tiba tidak valid" }, { status: 400 });
  }

  const d = await prisma.distribusi.findFirst({
    where: { id: distribusiId, sekolahId: sekolah.id },
    include: { menu: true, koreksi: { where: { status: "menunggu" } } },
  });
  if (!d) return NextResponse.json({ error: "Distribusi tidak ditemukan" }, { status: 404 });
  if (d.status === "dikirim" || !d.waktuTerima) {
    return NextResponse.json({ error: "Distribusi ini belum dikonfirmasi, tidak perlu koreksi." }, { status: 409 });
  }
  if (d.koreksi.length > 0) {
    return NextResponse.json(
      { error: "Masih ada koreksi yang menunggu verifikasi Dinas untuk distribusi ini." },
      { status: 409 }
    );
  }

  const dataLama: DataKoreksi = {
    waktuTerima: d.waktuTerima.toISOString(),
    porsiDiterimaUmum: d.porsiDiterimaUmum ?? 0,
    porsiDiterimaKhusus: d.porsiDiterimaKhusus ?? 0,
    layakCount: d.layakCount ?? 0,
    tidakLayakCount: d.tidakLayakCount ?? 0,
  };
  const dataUsulan: DataKoreksi = { waktuTerima: waktuTerimaDate.toISOString(), ...porsi };
  if (JSON.stringify(dataLama) === JSON.stringify(dataUsulan)) {
    return NextResponse.json({ error: "Tidak ada data yang berubah." }, { status: 400 });
  }

  const cek = hitungHasilPenerimaan(
    { waktuTerima: waktuTerimaDate, ...porsi, checklistBgn: (d.checklistBgn as Record<string, boolean>) ?? {} },
    {
      waktuKirim: d.waktuKirim,
      porsiUmum: d.menu.porsiUmum,
      porsiKhusus: d.menu.porsiKhusus,
      jumlahPorsi: d.menu.jumlahPorsi,
      untukWaktu: d.menu.untukWaktu,
      jadwalTerimaPagi: sekolah.jadwalTerimaPagi,
      jadwalTerimaSiang: sekolah.jadwalTerimaSiang,
      zonaWaktu: sekolah.zonaWaktu,
    }
  );
  if (cek.galat.length > 0) {
    return NextResponse.json({ error: cek.galat.join(" "), galat: cek.galat }, { status: 400 });
  }

  const koreksi = await prisma.koreksiDistribusi.create({
    data: { distribusiId, diajukanOlehUserId: session.user.id, alasan, dataLama, dataUsulan },
  });

  const dinas = await prisma.user.findMany({ where: { role: { in: ["dinas", "admin"] } }, select: { id: true } });
  await kirimNotifikasi(
    dinas.map((u) => u.id),
    {
      judul: `Pengajuan koreksi data dari ${sekolah.namaSekolah}`,
      isi: alasan.slice(0, 200),
      tautan: "/dinas",
    }
  );

  return NextResponse.json({ koreksi }, { status: 201 });
}
