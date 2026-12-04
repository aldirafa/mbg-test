import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { uploadPhoto } from "@/lib/storage";
import { BANK_MENU_INCLUDE, bacaFormBankMenu, catatRiwayat, sppgSesi } from "@/lib/bank-menu-server";

// Bank menu milik SPPG (Tema D, UT Des 2026). GET semua status; POST bikin Draft.
// ?salinDari=<id> di POST: bikin versi baru (Draft) dari menu yg sudah disetujui/ditolak.
export async function GET() {
  const sppg = await sppgSesi();
  if (!sppg) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const bankMenu = await prisma.bankMenu.findMany({
    where: { sppgId: sppg.id },
    orderBy: [{ updatedAt: "desc" }],
    include: BANK_MENU_INCLUDE,
  });
  return NextResponse.json({ bankMenu, pinDiatur: !!sppg.pinAhliGiziHash, namaAhliGizi: sppg.namaAhliGizi });
}

export async function POST(req: Request) {
  const sppg = await sppgSesi();
  if (!sppg) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const salinDari = url.searchParams.get("salinDari");
  if (salinDari) {
    const asal = await prisma.bankMenu.findFirst({ where: { id: salinDari, sppgId: sppg.id }, include: { items: true } });
    if (!asal) return NextResponse.json({ error: "Bank menu asal tidak ditemukan" }, { status: 404 });
    const baru = await prisma.$transaction(async (tx) => {
      const m = await tx.bankMenu.create({
        data: {
          sppgId: sppg.id,
          nama: asal.nama,
          jenjang: asal.jenjang,
          untukWaktu: asal.untukWaktu,
          deskripsi: asal.deskripsi,
          fotoUrl: asal.fotoUrl,
          versi: asal.versi + 1,
          status: "draft",
          items: {
            create: asal.items.map((it) => ({
              siklus: it.siklus,
              namaMenu: it.namaMenu,
              energi: it.energi,
              karbohidrat: it.karbohidrat,
              lemak: it.lemak,
              proteinHewani: it.proteinHewani,
              proteinNabati: it.proteinNabati,
              pakaiPanganLokal: it.pakaiPanganLokal,
              panganLokalRincian: it.panganLokalRincian,
              sumber: it.sumber,
            })),
          },
        },
      });
      await catatRiwayat(tx, m.id, "draft", sppg.namaSppg, `Versi baru dari "${asal.nama}" v${asal.versi}`);
      return tx.bankMenu.findUniqueOrThrow({ where: { id: m.id }, include: BANK_MENU_INCLUDE });
    });
    return NextResponse.json({ bankMenu: baru }, { status: 201 });
  }

  const form = bacaFormBankMenu(await req.formData());
  if (!form.ok) return NextResponse.json({ error: form.error }, { status: 400 });
  const { foto, items, ...isi } = form.data;

  let fotoUrl: string | null = null;
  if (foto) {
    try {
      fotoUrl = await uploadPhoto(foto, "bank-menu");
    } catch (err) {
      return NextResponse.json({ error: err instanceof Error ? err.message : "Upload foto gagal" }, { status: 400 });
    }
  }

  const bankMenu = await prisma.$transaction(async (tx) => {
    const m = await tx.bankMenu.create({
      data: { sppgId: sppg.id, ...isi, fotoUrl, status: "draft", items: { create: items } },
    });
    await catatRiwayat(tx, m.id, "draft", sppg.namaSppg, "Menu dibuat");
    return tx.bankMenu.findUniqueOrThrow({ where: { id: m.id }, include: BANK_MENU_INCLUDE });
  });
  return NextResponse.json({ bankMenu }, { status: 201 });
}
