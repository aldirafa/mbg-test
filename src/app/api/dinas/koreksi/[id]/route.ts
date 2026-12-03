import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkTriangulasi } from "@/lib/triangulasi";
import { kirimNotifikasi } from "@/lib/notifikasi";
import { hitungHasilPenerimaan, type DataKoreksi } from "@/lib/penerimaan";

// Dinas/Admin memutuskan pengajuan koreksi. Disetujui -> data distribusi diganti dgn
// usulan & status/catatan/ketepatan dihitung ulang pakai aturan yg SAMA dgn konfirmasi
// (src/lib/penerimaan.ts). Data awal tetap utuh di KoreksiDistribusi.dataLama (jejak audit).
const bodySchema = z.object({
  keputusan: z.enum(["setuju", "tolak"]),
  catatan: z.string().trim().max(1000).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || !["dinas", "admin"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  const { keputusan, catatan } = parsed.data;
  if (keputusan === "tolak" && !catatan) {
    return NextResponse.json({ error: "Alasan penolakan wajib diisi" }, { status: 400 });
  }

  const k = await prisma.koreksiDistribusi.findUnique({
    where: { id },
    include: { distribusi: { include: { menu: true, sekolah: true } } },
  });
  if (!k) return NextResponse.json({ error: "Pengajuan koreksi tidak ditemukan" }, { status: 404 });
  if (k.status !== "menunggu") {
    return NextResponse.json({ error: "Pengajuan ini sudah diputuskan" }, { status: 409 });
  }

  const d = k.distribusi;
  const usulan = k.dataUsulan as DataKoreksi;
  const keputusanData = {
    status: keputusan === "setuju" ? ("disetujui" as const) : ("ditolak" as const),
    diputuskanOlehUserId: session.user.id,
    catatanKeputusan: catatan || null,
    diputuskanAt: new Date(),
  };

  let bermasalah = false;
  if (keputusan === "setuju") {
    const ctx = {
      waktuKirim: d.waktuKirim,
      porsiUmum: d.menu.porsiUmum,
      porsiKhusus: d.menu.porsiKhusus,
      jumlahPorsi: d.menu.jumlahPorsi,
      untukWaktu: d.menu.untukWaktu,
      jadwalTerimaPagi: d.sekolah.jadwalTerimaPagi,
      jadwalTerimaSiang: d.sekolah.jadwalTerimaSiang,
      zonaWaktu: d.sekolah.zonaWaktu,
    };
    const checklistBgn = (d.checklistBgn as Record<string, boolean>) ?? {};
    const keInput = (x: DataKoreksi) => ({
      waktuTerima: new Date(x.waktuTerima),
      porsiDiterimaUmum: x.porsiDiterimaUmum,
      porsiDiterimaKhusus: x.porsiDiterimaKhusus,
      layakCount: x.layakCount,
      tidakLayakCount: x.tidakLayakCount,
      checklistBgn,
    });
    const waktuTerima = new Date(usulan.waktuTerima);
    const hasil = hitungHasilPenerimaan(keInput(usulan), ctx);
    if (hasil.galat.length > 0) {
      return NextResponse.json({ error: hasil.galat.join(" ") }, { status: 400 });
    }
    // Catatan yg sekarang tersimpan tapi BUKAN hasil aturan dari data lama = komplain
    // manual sekolah (/api/sekolah/komplain) -- jangan ikut terhapus oleh koreksi angka.
    const hasilLama = hitungHasilPenerimaan(keInput(k.dataLama as DataKoreksi), ctx);
    const komplainManual = d.catatan && d.catatan !== hasilLama.catatan ? d.catatan : null;
    const catatanDistribusi = [komplainManual, hasil.catatan].filter(Boolean).join(" ") || null;
    bermasalah = hasil.bermasalah || komplainManual != null;
    await prisma.$transaction([
      prisma.distribusi.update({
        where: { id: d.id },
        data: {
          status: bermasalah ? "bermasalah" : "diterima",
          waktuTerima,
          porsiDiterima: usulan.porsiDiterimaUmum + usulan.porsiDiterimaKhusus,
          porsiDiterimaUmum: usulan.porsiDiterimaUmum,
          porsiDiterimaKhusus: usulan.porsiDiterimaKhusus,
          layakCount: usulan.layakCount,
          tidakLayakCount: usulan.tidakLayakCount,
          ketepatanWaktu: hasil.ketepatan.ketepatanWaktu,
          jadwalTerima: hasil.ketepatan.jadwalTerima,
          terlambatMenit: hasil.ketepatan.terlambatMenit,
          catatan: catatanDistribusi,
        },
      }),
      prisma.koreksiDistribusi.update({ where: { id }, data: keputusanData }),
    ]);
  } else {
    await prisma.koreksiDistribusi.update({ where: { id }, data: keputusanData });
  }

  if (bermasalah) await checkTriangulasi(d.id);

  await kirimNotifikasi([k.diajukanOlehUserId], {
    judul: `Koreksi data ${keputusan === "setuju" ? "disetujui" : "ditolak"} Dinas`,
    isi: catatan || (keputusan === "setuju" ? "Data penerimaan sudah diperbarui." : ""),
    tautan: "/sekolah",
  });

  return NextResponse.json({ ok: true });
}
