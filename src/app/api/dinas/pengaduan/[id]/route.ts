import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { kirimNotifikasi } from "@/lib/notifikasi";
import { kirimAlertInsiden } from "@/lib/alert-insiden";
import { formatNomorTiket } from "@/lib/pengaduan";
import { TRANSISI_PENGADUAN, infoStatus } from "@/lib/status";

// Body opsional (kompatibel sama pemanggil lama yg PATCH tanpa body = majuin status):
//   { status?: <tujuan>, majuStatus?: boolean, tanggapan?: string }
// UT Des 2026: status mengikuti kamus status lintas peran (src/lib/status.ts) --
// diterima -> diverifikasi -> ditindaklanjuti -> selesai, atau ditutup "tidak_terbukti"
// (wajib ada tanggapan/alasan). Tanggapan = ringkasan tindak lanjut yg dibaca pelapor; tiap
// perubahan dikabari ke pelapor lewat notifikasi.
const bodySchema = z
  .object({
    status: z.enum(["diverifikasi", "ditindaklanjuti", "selesai", "tidak_terbukti"]).optional(),
    majuStatus: z.boolean().optional(),
    tanggapan: z.string().trim().max(2000).optional(),
    // Tema E (insiden): tingkat keparahan wajib saat dikonfirmasi; jumlah terdampak boleh
    // dikoreksi Dinas.
    tingkatKeparahan: z.enum(["ringan", "sedang", "berat"]).optional(),
    jumlahTerdampak: z.number().int().min(0).max(100000).nullable().optional(),
  })
  .default({ majuStatus: true });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || !["dinas", "admin"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const pengaduan = await prisma.pengaduan.findUnique({
    where: { id },
    include: { orangtua: { select: { userId: true } }, sekolah: { select: { userId: true } } },
  });
  if (!pengaduan) {
    return NextResponse.json({ error: "Pengaduan tidak ditemukan" }, { status: 404 });
  }

  const raw = await req.text();
  let body: unknown;
  try {
    body = raw ? JSON.parse(raw) : undefined;
  } catch {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }
  const { majuStatus, tanggapan } = parsed.data;

  const bolehKe = TRANSISI_PENGADUAN[pengaduan.status] ?? [];
  // "majuStatus" = langkah normal berikutnya (bukan "tidak_terbukti").
  const tujuan = parsed.data.status ?? (majuStatus ? bolehKe.find((s) => s !== "tidak_terbukti") : undefined);
  if ((parsed.data.status || majuStatus) && (!tujuan || !bolehKe.includes(tujuan))) {
    return NextResponse.json(
      { error: `Status "${infoStatus("pengaduan", pengaduan.status).label}" tidak bisa diubah ke status itu.` },
      { status: 409 }
    );
  }
  const tanggapanBaru = tanggapan !== undefined ? tanggapan : (pengaduan.tanggapan ?? "");
  if (tujuan === "tidak_terbukti" && !tanggapanBaru) {
    return NextResponse.json({ error: "Isi tanggapan berisi alasan laporan tidak terbukti." }, { status: 400 });
  }
  const tanggapanBerubah = tanggapan !== undefined && tanggapan !== (pengaduan.tanggapan ?? "");
  // Tema E: insiden "Laporan awal" -> "Terkonfirmasi" saat Dinas memverifikasi (status
  // diverifikasi). Tingkat keparahan wajib ditetapkan, lalu alert kedua dikirim.
  const insiden = pengaduan.jenis === "insiden";
  const konfirmasiInsiden = insiden && tujuan === "diverifikasi" && !pengaduan.terkonfirmasiAt;
  const { tingkatKeparahan, jumlahTerdampak } = parsed.data;
  if (konfirmasiInsiden && !tingkatKeparahan && !pengaduan.tingkatKeparahan) {
    return NextResponse.json(
      { error: "Tetapkan tingkat keparahan insiden (ringan/sedang/berat) sebelum mengonfirmasi." },
      { status: 400 }
    );
  }
  const dataInsiden = insiden
    ? {
        ...(tingkatKeparahan ? { tingkatKeparahan } : {}),
        ...(jumlahTerdampak !== undefined ? { jumlahTerdampak } : {}),
        ...(konfirmasiInsiden ? { terkonfirmasiAt: new Date() } : {}),
      }
    : {};
  if (!tujuan && !tanggapanBerubah && Object.keys(dataInsiden).length === 0) {
    return NextResponse.json({ pengaduan });
  }

  const updated = await prisma.pengaduan.update({
    where: { id },
    data: {
      ...(tujuan ? { status: tujuan as "diverifikasi" | "ditindaklanjuti" | "selesai" | "tidak_terbukti" } : {}),
      ...(tanggapanBerubah ? { tanggapan: tanggapan || null } : {}),
      ...dataInsiden,
    },
  });
  if (konfirmasiInsiden) await kirimAlertInsiden(id, "terkonfirmasi");

  const pelapor = pengaduan.orangtua?.userId ?? pengaduan.sekolah?.userId;
  if (pelapor) {
    const bagian = [
      tujuan ? `Status: ${infoStatus("pengaduan", tujuan).label}.` : null,
      tanggapanBerubah && tanggapan ? `Tanggapan: ${tanggapan.slice(0, 300)}` : null,
    ].filter(Boolean);
    await kirimNotifikasi([pelapor], {
      judul: `Pengaduan ${formatNomorTiket(pengaduan.nomor)} diperbarui`,
      isi: bagian.join(" "),
      tautan: pengaduan.orangtua ? "/orangtua" : "/sekolah",
    });
  }

  return NextResponse.json({ pengaduan: updated });
}
