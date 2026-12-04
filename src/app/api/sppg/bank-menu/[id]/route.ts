import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { uploadPhoto } from "@/lib/storage";
import { BANK_MENU_INCLUDE, bacaFormBankMenu, catatRiwayat, sppgSesi } from "@/lib/bank-menu-server";

// Edit isi bank menu: cuma Draft/Revisi/Ditolak. Yg sudah Disetujui gak diubah di tempat
// (persetujuan ahli gizi melekat ke isi itu) -- pakai "Buat versi baru" (POST ?salinDari).
// Edit menu Revisi/Ditolak -> kembali ke Draft.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const sppg = await sppgSesi();
  if (!sppg) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const lama = await prisma.bankMenu.findFirst({ where: { id, sppgId: sppg.id } });
  if (!lama) return NextResponse.json({ error: "Bank menu tidak ditemukan" }, { status: 404 });
  if (lama.status === "disetujui") {
    return NextResponse.json(
      { error: "Menu yang sudah disetujui tidak bisa diubah langsung. Gunakan \"Buat versi baru\"." },
      { status: 409 }
    );
  }
  if (lama.status === "menunggu_verifikasi") {
    return NextResponse.json({ error: "Menu sedang diverifikasi ahli gizi, tunggu keputusannya dulu." }, { status: 409 });
  }

  const form = bacaFormBankMenu(await req.formData());
  if (!form.ok) return NextResponse.json({ error: form.error }, { status: 400 });
  const { foto, items, ...isi } = form.data;

  let fotoUrl = lama.fotoUrl;
  if (foto) {
    try {
      fotoUrl = await uploadPhoto(foto, "bank-menu");
    } catch (err) {
      return NextResponse.json({ error: err instanceof Error ? err.message : "Upload foto gagal" }, { status: 400 });
    }
  }

  const bankMenu = await prisma.$transaction(async (tx) => {
    await tx.bankMenu.update({
      where: { id },
      data: { ...isi, fotoUrl, status: "draft", items: { deleteMany: {}, create: items } },
    });
    await catatRiwayat(tx, id, "draft", sppg.namaSppg, lama.status === "draft" ? "Menu diubah" : "Diperbaiki setelah " + lama.status);
    return tx.bankMenu.findUniqueOrThrow({ where: { id }, include: BANK_MENU_INCLUDE });
  });
  return NextResponse.json({ bankMenu });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const sppg = await sppgSesi();
  if (!sppg) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const m = await prisma.bankMenu.findFirst({
    where: { id, sppgId: sppg.id },
    include: { _count: { select: { menuHarian: true, rencana: true } } },
  });
  if (!m) return NextResponse.json({ error: "Bank menu tidak ditemukan" }, { status: 404 });
  if (m.status !== "draft") {
    return NextResponse.json(
      { error: "Hanya menu berstatus Draft yang bisa dihapus. Menu lain disimpan sebagai riwayat." },
      { status: 409 }
    );
  }
  if (m._count.menuHarian > 0 || m._count.rencana > 0) {
    return NextResponse.json({ error: "Menu ini sudah dipakai di rencana/menu harian, jadi tidak bisa dihapus." }, { status: 409 });
  }
  await prisma.bankMenu.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
