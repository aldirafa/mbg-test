import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { BANK_MENU_INCLUDE, catatRiwayat, sppgSesi } from "@/lib/bank-menu-server";
import { verifikasiPinAhliGizi } from "@/lib/ahli-gizi-server";

const schema = z.object({
  bankMenuId: z.string().min(1),
  keputusan: z.enum(["disetujui", "revisi", "ditolak"]),
  catatan: z.string().trim().max(1000).optional(),
  namaAhliGizi: z.string().trim().min(3, "Nama ahli gizi minimal 3 huruf").max(100),
  pin: z.string(),
});

// Keputusan ahli gizi atas usulan bank menu. Revisi/Ditolak wajib catatan (jawaban tim:
// "kotak tambahan alasan ditolaknya kenapa"). Nama ahli gizi + waktu tercatat di riwayat.
export async function POST(req: Request) {
  const sppg = await sppgSesi();
  if (!sppg) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  const { bankMenuId, keputusan, catatan, namaAhliGizi, pin } = parsed.data;

  const cek = await verifikasiPinAhliGizi(sppg.id, pin);
  if (!cek.ok) return NextResponse.json({ error: cek.error }, { status: cek.status });

  if (keputusan !== "disetujui" && !catatan) {
    return NextResponse.json(
      { error: keputusan === "ditolak" ? "Alasan penolakan wajib diisi" : "Komponen yang perlu diperbaiki wajib diisi" },
      { status: 400 }
    );
  }
  const m = await prisma.bankMenu.findFirst({ where: { id: bankMenuId, sppgId: sppg.id } });
  if (!m) return NextResponse.json({ error: "Bank menu tidak ditemukan" }, { status: 404 });
  if (m.status !== "menunggu_verifikasi") {
    return NextResponse.json({ error: "Menu ini tidak sedang menunggu verifikasi" }, { status: 409 });
  }

  const bankMenu = await prisma.$transaction(async (tx) => {
    await tx.bankMenu.update({
      where: { id: bankMenuId },
      data: {
        status: keputusan,
        catatanAhliGizi: catatan || null,
        diputuskanOlehNama: namaAhliGizi,
        diputuskanAt: new Date(),
      },
    });
    // Menu harian yg memakai usulan ini ikut berstatus terverifikasi kalau disetujui.
    if (keputusan === "disetujui") {
      await tx.menuHarian.updateMany({ where: { bankMenuId }, data: { terverifikasiAhliGizi: true } });
    }
    await catatRiwayat(tx, bankMenuId, keputusan, `${namaAhliGizi} (ahli gizi)`, catatan || null);
    return tx.bankMenu.findUniqueOrThrow({ where: { id: bankMenuId }, include: BANK_MENU_INCLUDE });
  });
  return NextResponse.json({ bankMenu });
}
