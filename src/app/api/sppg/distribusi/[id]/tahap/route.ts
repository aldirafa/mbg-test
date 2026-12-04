import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sppgSesi } from "@/lib/bank-menu-server";
import { DISTRIBUSI_TRACKING_SELECT } from "@/lib/tracking-server";

const schema = z.object({ tahap: z.enum(["disiapkan", "dikemas", "berangkat"]) });

const KOLOM = { disiapkan: "disiapkanAt", dikemas: "dikemasAt", berangkat: "berangkatAt" } as const;
const SEBELUM = { disiapkan: null, dikemas: "disiapkanAt", berangkat: "dikemasAt" } as const;

// Tahapan tracking yg diisi SPPG, berurutan (Tema D, UT Des 2026). Waktu dicatat server
// (jam saat tombol ditekan), sekali isi gak bisa diubah. waktuKirim (jam kirim yg diisi
// saat unggah) dibiarkan apa adanya -- dipakai perhitungan ketepatan waktu yg sudah ada.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const sppg = await sppgSesi();
  if (!sppg) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Tahap tidak valid" }, { status: 400 });
  const { tahap } = parsed.data;
  const { id } = await params;

  const d = await prisma.distribusi.findFirst({
    where: { id, menu: { sppgId: sppg.id } },
    select: { id: true, ...DISTRIBUSI_TRACKING_SELECT },
  });
  if (!d) return NextResponse.json({ error: "Distribusi tidak ditemukan" }, { status: 404 });
  if (d.status !== "dikirim") {
    return NextResponse.json({ error: "Sekolah sudah mencatat penerimaan, tahapan SPPG tidak bisa diubah lagi" }, { status: 409 });
  }
  if (d[KOLOM[tahap]]) return NextResponse.json({ error: "Tahap ini sudah dicatat" }, { status: 409 });
  const sebelum = SEBELUM[tahap];
  if (sebelum && !d[sebelum]) {
    return NextResponse.json({ error: "Catat tahap sebelumnya dulu (berurutan)" }, { status: 409 });
  }

  const sekarang = new Date();
  const updated = await prisma.distribusi.update({
    where: { id },
    data: { [KOLOM[tahap]]: sekarang },
    select: { id: true, ...DISTRIBUSI_TRACKING_SELECT },
  });
  return NextResponse.json({ distribusi: updated });
}
