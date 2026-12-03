import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getMingguIni } from "@/lib/refleksi-mingguan";
import { hitungLevel, susunPapanKelas } from "@/lib/gamifikasi";
import { ringkasSuaraAnak, SELECT_AGREGAT } from "@/lib/suara-anak-agregat";
import { partisipasiKelasMingguIni, sudahMengisi, targetPenilaian } from "@/lib/suara-anak-server";

// "Beranda" anak di halaman Suara Anak, setelah NIS/NISN dimasukkan (UT Des 2026, Tema C).
// PUBLIK (tanpa login) -> sengaja minim data pribadi: nama disamarkan (huruf depan saja),
// tanpa NIS balik. Isi:
//   - mode (harian/mingguan) & apakah sudah mengisi periode ini,
//   - menu yg dinilai + foto + ringkas gizi (anak minta lihat foto & kontribusi gizi),
//   - progres gamifikasi (poin/level dari partisipasi) & papan partisipasi antarkelas,
//   - "Kata kalian & tindak lanjutnya": ringkasan agregat sekolah (min. 5 jawaban) +
//     pengumuman tindak lanjut SPPG yg sudah disetujui Dinas.
function samarkan(nama: string) {
  const depan = nama.trim().split(/\s+/)[0] ?? "";
  return depan ? `${depan[0]}${"•".repeat(Math.max(2, depan.length - 1))}` : "Kamu";
}

const SELECT_MENU = {
  untukWaktu: true,
  fotoUrl: true,
  deskripsi: true,
  items: { select: { namaMenu: true, energi: true, proteinHewani: true, proteinNabati: true } },
} as const;

export async function GET(req: Request) {
  const nis = new URL(req.url).searchParams.get("nis")?.trim();
  if (!nis) return NextResponse.json({ error: "NIS/NISN wajib diisi" }, { status: 400 });

  const siswa = await prisma.siswa.findUnique({
    where: { nisNisn: nis },
    include: {
      sekolah: { select: { id: true, namaSekolah: true, sppgId: true, lat: true, lng: true, modeSuaraAnak: true } },
    },
  });
  if (!siswa) {
    return NextResponse.json(
      { error: "NIS/NISN gak ketemu. Coba cek lagi, atau tanya Bapak/Ibu guru." },
      { status: 404 }
    );
  }

  const target = await targetPenilaian(siswa);
  const senin = getMingguIni();
  const awalMinggu = new Date(senin.getTime() - 7 * 3600_000);
  const sejak14Hari = new Date(Date.now() - 14 * 24 * 3600_000);

  const [sudah, jumlahIsi, menuHarian, menuMingguan, siswaSekolah, perKelas, entriSekolah, pengumuman] =
    await Promise.all([
      sudahMengisi(siswa.id, target),
      prisma.feedbackAnak.count({ where: { siswaId: siswa.id } }),
      target.distribusi
        ? prisma.distribusi.findUnique({
            where: { id: target.distribusi.id },
            select: { waktuKirim: true, menu: { select: SELECT_MENU } },
          })
        : null,
      target.mode === "mingguan"
        ? prisma.distribusi.findMany({
            where: { sekolahId: siswa.sekolahId, waktuKirim: { gte: awalMinggu } },
            orderBy: { waktuKirim: "asc" },
            select: { waktuKirim: true, menu: { select: SELECT_MENU } },
          })
        : [],
      prisma.siswa.findMany({ where: { sekolahId: siswa.sekolahId }, select: { kelas: true } }),
      partisipasiKelasMingguIni(siswa.sekolahId),
      prisma.feedbackAnak.findMany({
        where: { siswa: { sekolahId: siswa.sekolahId }, createdAt: { gte: sejak14Hari } },
        select: SELECT_AGREGAT,
      }),
      prisma.pengumumanTindakLanjut.findMany({
        where: {
          status: "disetujui",
          sppgId: siswa.sekolah.sppgId,
          OR: [{ sekolahId: null }, { sekolahId: siswa.sekolahId }],
        },
        orderBy: { diputuskanAt: "desc" },
        take: 5,
        select: { id: true, judul: true, isi: true, diputuskanAt: true },
      }),
    ]);

  const bentukMenu = (d: { waktuKirim: Date | null; menu: { untukWaktu: string | null; fotoUrl: string | null; deskripsi: string | null; items: { namaMenu: string; energi: number; proteinHewani: number; proteinNabati: number }[] } }) => ({
    tanggal: d.waktuKirim,
    untukWaktu: d.menu.untukWaktu,
    fotoUrl: d.menu.fotoUrl,
    komponen: d.menu.items.length ? d.menu.items.map((i) => i.namaMenu) : (d.menu.deskripsi ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    energi: Math.round(d.menu.items.reduce((n, i) => n + i.energi, 0)),
    protein: Math.round(d.menu.items.reduce((n, i) => n + i.proteinHewani + i.proteinNabati, 0)),
  });

  return NextResponse.json({
    siswa: { sapaan: samarkan(siswa.nama), kelas: siswa.kelas },
    sekolah: { namaSekolah: siswa.sekolah.namaSekolah },
    mode: target.mode,
    adaYangDinilai: target.mode === "mingguan" || target.distribusi != null,
    sudahMengisi: sudah,
    menu: menuHarian ? [bentukMenu(menuHarian)] : menuMingguan.map(bentukMenu),
    gamifikasi: hitungLevel(jumlahIsi),
    papanKelas: susunPapanKelas(siswaSekolah, perKelas),
    kelasKu: siswa.kelas ?? "Tanpa kelas",
    ringkasanSekolah: ringkasSuaraAnak(entriSekolah),
    pengumuman,
  });
}
