import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { bacaFormMenuHarian, buatUsulanBankMenu, MENU_INCLUDE, unggahFotoMenu } from "@/lib/menu-harian-server";

async function getOwnedMenu(sppgId: string, id: string) {
  return prisma.menuHarian.findFirst({
    where: { id, sppgId },
    include: { distribusi: true },
  });
}

const BELUM_BOLEH_UBAH =
  "Menu ini sudah dikonfirmasi atau dilaporkan sekolah, jadi tidak bisa diubah/dihapus lagi.";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "sppg") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sppg = await prisma.sppg.findUnique({
    where: { userId: session.user.id },
    include: { sekolahList: true },
  });
  if (!sppg) {
    return NextResponse.json({ error: "Data SPPG tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const { id } = await params;
  const menu = await getOwnedMenu(sppg.id, id);
  if (!menu) {
    return NextResponse.json({ error: "Menu tidak ditemukan" }, { status: 404 });
  }
  if (menu.distribusi.some((d) => d.status !== "dikirim")) {
    return NextResponse.json({ error: BELUM_BOLEH_UBAH }, { status: 409 });
  }

  const hasil = await bacaFormMenuHarian(await req.formData(), sppg);
  if (!hasil.ok) {
    return NextResponse.json({ error: hasil.error, kode: hasil.kode }, { status: hasil.status });
  }
  const d = hasil.data;

  let fotoUrl: string | null;
  try {
    fotoUrl = await unggahFotoMenu(d, menu.fotoUrl);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Upload foto gagal" }, { status: 400 });
  }

  const existingDistribusiId = menu.distribusi[0]?.id;

  const updated = await prisma.$transaction(async (tx) => {
    const bankMenuId = d.usulanBaru ? await buatUsulanBankMenu(tx, sppg, d, fotoUrl) : d.bankMenuId;
    return tx.menuHarian.update({
      where: { id: menu.id },
      data: {
        tanggal: d.tanggal,
        fotoUrl,
        jumlahPorsi: d.porsiUmum + d.porsiKhusus,
        porsiUmum: d.porsiUmum,
        porsiKhusus: d.porsiKhusus,
        untukWaktu: d.untukWaktu,
        jenjang: d.jenjang,
        nomorMenu: d.nomorMenu,
        bankMenuId,
        rencanaMenuId: d.rencanaMenuId,
        substitusi: d.substitusi,
        alasanSubstitusi: d.alasanSubstitusi,
        catatanSubstitusi: d.catatanSubstitusi,
        terverifikasiAhliGizi: d.terverifikasiAhliGizi,
        items: { deleteMany: {}, create: d.items },
        distribusi: existingDistribusiId
          ? {
              update: {
                where: { id: existingDistribusiId },
                data: { sekolahId: d.sekolah.id, waktuKirim: d.waktuKirim },
              },
            }
          : { create: { sekolahId: d.sekolah.id, status: "dikirim", waktuKirim: d.waktuKirim } },
      },
      include: MENU_INCLUDE,
    });
  });

  return NextResponse.json({ menu: updated });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "sppg") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sppg = await prisma.sppg.findUnique({ where: { userId: session.user.id } });
  if (!sppg) {
    return NextResponse.json({ error: "Data SPPG tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const { id } = await params;
  const menu = await getOwnedMenu(sppg.id, id);
  if (!menu) {
    return NextResponse.json({ error: "Menu tidak ditemukan" }, { status: 404 });
  }
  if (menu.distribusi.some((d) => d.status !== "dikirim")) {
    return NextResponse.json({ error: BELUM_BOLEH_UBAH }, { status: 409 });
  }

  const distribusiIds = menu.distribusi.map((d) => d.id);
  await prisma.$transaction([
    prisma.konfirmasiOrangtua.deleteMany({ where: { distribusiId: { in: distribusiIds } } }),
    prisma.menuItem.deleteMany({ where: { menuId: menu.id } }),
    prisma.distribusi.deleteMany({ where: { menuId: menu.id } }),
    prisma.menuHarian.delete({ where: { id: menu.id } }),
  ]);

  return NextResponse.json({ ok: true });
}
