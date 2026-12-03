import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { kirimNotifikasi } from "@/lib/notifikasi";
import { formatNomorTiket } from "@/lib/pengaduan";

const NEXT_STATUS: Record<string, "ditindaklanjuti" | "selesai" | undefined> = {
  diterima: "ditindaklanjuti",
  ditindaklanjuti: "selesai",
};

const LABEL_STATUS: Record<string, string> = {
  diterima: "Diterima",
  ditindaklanjuti: "Ditindaklanjuti",
  selesai: "Selesai",
};

// Body opsional (kompatibel sama pemanggil lama yg PATCH tanpa body = majuin status):
//   { majuStatus?: boolean, tanggapan?: string }
// UT Des 2026: tanggapan = ringkasan tindak lanjut yg bisa dibaca pelapor; tiap perubahan
// dikabari ke pelapor lewat notifikasi.
const bodySchema = z
  .object({
    majuStatus: z.boolean().optional(),
    tanggapan: z.string().trim().max(2000).optional(),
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

  const next = majuStatus ? NEXT_STATUS[pengaduan.status] : undefined;
  if (majuStatus && !next) {
    return NextResponse.json({ error: "Pengaduan ini sudah selesai" }, { status: 409 });
  }
  const tanggapanBerubah = tanggapan !== undefined && tanggapan !== (pengaduan.tanggapan ?? "");
  if (!next && !tanggapanBerubah) {
    return NextResponse.json({ pengaduan });
  }

  const updated = await prisma.pengaduan.update({
    where: { id },
    data: {
      ...(next ? { status: next } : {}),
      ...(tanggapanBerubah ? { tanggapan: tanggapan || null } : {}),
    },
  });

  const pelapor = pengaduan.orangtua?.userId ?? pengaduan.sekolah?.userId;
  if (pelapor) {
    const bagian = [
      next ? `Status: ${LABEL_STATUS[next]}.` : null,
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
