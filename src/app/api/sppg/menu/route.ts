import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { kirimNotifikasi } from "@/lib/notifikasi";
import { bacaFormMenuHarian, buatUsulanBankMenu, MENU_INCLUDE, unggahFotoMenu } from "@/lib/menu-harian-server";


export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "sppg") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sppg = await prisma.sppg.findUnique({ where: { userId: session.user.id } });
  if (!sppg) {
    return NextResponse.json({ error: "Data SPPG tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const menu = await prisma.menuHarian.findMany({
    where: { sppgId: sppg.id },
    orderBy: [{ tanggal: "desc" }, { id: "desc" }],
    include: MENU_INCLUDE,
    take: 20,
  });

  return NextResponse.json({ menu, zonaWaktu: sppg.zonaWaktu });
}

// Menu ditarget ke SATU sekolah + SATU waktu makan per upload. Tema D (UT Des 2026):
// dipilih dari bank menu yg disetujui ahli gizi & dibandingkan dgn rencana bulanan
// (lihat src/lib/menu-harian-server.ts).
export async function POST(req: Request) {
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

  const hasil = await bacaFormMenuHarian(await req.formData(), sppg);
  if (!hasil.ok) {
    return NextResponse.json({ error: hasil.error, kode: hasil.kode }, { status: hasil.status });
  }
  const d = hasil.data;

  let fotoUrl: string | null;
  try {
    fotoUrl = await unggahFotoMenu(d, null);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Upload foto gagal" }, { status: 400 });
  }

  const menu = await prisma.$transaction(async (tx) => {
    const bankMenuId = d.usulanBaru ? await buatUsulanBankMenu(tx, sppg, d, fotoUrl) : d.bankMenuId;
    return tx.menuHarian.create({
      data: {
        sppgId: sppg.id,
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
        items: { create: d.items },
        distribusi: {
          create: {
            sekolahId: d.sekolah.id,
            status: "dikirim",
            waktuKirim: d.waktuKirim,
          },
        },
      },
      include: MENU_INCLUDE,
    });
  });

  // UT Des 2026: kabari orang tua di sekolah tujuan kalau menu baru sudah dikirim.
  const ortu = await prisma.user.findMany({
    where: { orangtua: { siswa: { some: { sekolahId: d.sekolah.id } } } },
    select: { id: true },
  });
  const tgl = d.tanggal.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
  await kirimNotifikasi(
    ortu.map((u) => u.id),
    {
      judul: `Menu ${d.untukWaktu} ${tgl} sudah dikirim${d.substitusi ? " (ada perubahan dari rencana)" : ""}`,
      isi: `${d.items.map((it) => it.namaMenu).join(", ")} · ${d.sekolah.namaSekolah}`,
      tautan: "/orangtua",
    }
  );

  return NextResponse.json({ menu }, { status: 201 });
}
