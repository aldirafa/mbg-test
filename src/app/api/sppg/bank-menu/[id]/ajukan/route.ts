import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { BANK_MENU_INCLUDE, catatRiwayat, sppgSesi } from "@/lib/bank-menu-server";
import { BOLEH_DIAJUKAN, type StatusBankMenu } from "@/lib/bank-menu";

// Draft/Revisi -> Menunggu verifikasi. Syarat (jawaban tim): foto referensi WAJIB di bank
// menu, minimal 1 item dgn nilai gizi.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const sppg = await sppgSesi();
  if (!sppg) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const m = await prisma.bankMenu.findFirst({
    where: { id, sppgId: sppg.id },
    include: { _count: { select: { items: true } } },
  });
  if (!m) return NextResponse.json({ error: "Bank menu tidak ditemukan" }, { status: 404 });
  if (!BOLEH_DIAJUKAN.includes(m.status as StatusBankMenu)) {
    return NextResponse.json({ error: "Menu ini tidak dalam status Draft/Revisi" }, { status: 409 });
  }
  if (!m.fotoUrl) return NextResponse.json({ error: "Foto referensi wajib diunggah sebelum diajukan" }, { status: 400 });
  if (m._count.items === 0) return NextResponse.json({ error: "Minimal 1 item menu" }, { status: 400 });

  const bankMenu = await prisma.$transaction(async (tx) => {
    await tx.bankMenu.update({ where: { id }, data: { status: "menunggu_verifikasi", catatanAhliGizi: null } });
    await catatRiwayat(tx, id, "menunggu_verifikasi", sppg.namaSppg, "Diajukan ke ahli gizi");
    return tx.bankMenu.findUniqueOrThrow({ where: { id }, include: BANK_MENU_INCLUDE });
  });
  return NextResponse.json({ bankMenu });
}
