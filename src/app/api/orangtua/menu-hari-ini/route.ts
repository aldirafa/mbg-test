import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isoKeTanggalJam, TZ_TIMEZONE } from "@/lib/waktu";
import { sudahMengisi, targetPenilaian } from "@/lib/suara-anak-server";
import { DISTRIBUSI_TRACKING_SELECT, MENU_PERUBAHAN_SELECT, trackingDistribusi } from "@/lib/tracking-server";

// Beranda portal orang tua: per anak -> menu terbaru sekolahnya (item + gizi + foto),
// konfirmasi orang tua, & status persetujuan. UT Des 2026: menu harian jadi info utama &
// harus jelas tanggalnya -- `hariIni` false berarti yg ditampilkan "menu terakhir", bukan
// menu hari ini. Tanggal dibandingkan dlm WIB dari waktuKirim (MenuHarian.tanggal disimpan
// sbg tanggal UTC, bisa geser sehari utk kiriman sebelum jam 07.00 WIB).
export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "orangtua") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orangtua = await prisma.orangtua.findUnique({
    where: { userId: session.user.id },
    include: { siswa: { include: { sekolah: true, persetujuanOrangtua: true } } },
  });
  if (!orangtua) {
    return NextResponse.json({ error: "Data orangtua tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const hariIniWib = isoKeTanggalJam(new Date().toISOString(), TZ_TIMEZONE.WIB).tanggal;

  const children = await Promise.all(
    orangtua.siswa.map(async (siswa) => {
      const distribusi = await prisma.distribusi.findFirst({
        where: { sekolahId: siswa.sekolahId },
        orderBy: { waktuKirim: "desc" },
        select: {
          id: true,
          ...DISTRIBUSI_TRACKING_SELECT,
          menu: {
            select: {
              ...MENU_PERUBAHAN_SELECT,
              tanggal: true,
              untukWaktu: true,
              jenjang: true,
              nomorMenu: true,
              fotoUrl: true,
              deskripsi: true,
              items: {
                select: {
                  id: true,
                  namaMenu: true,
                  siklus: true,
                  energi: true,
                  karbohidrat: true,
                  lemak: true,
                  proteinHewani: true,
                  proteinNabati: true,
                },
              },
              sppg: { select: { id: true, namaSppg: true } },
            },
          },
        },
      });

      const konfirmasi = distribusi
        ? await prisma.konfirmasiOrangtua.findFirst({
            where: { distribusiId: distribusi.id, siswaId: siswa.id },
            orderBy: { createdAt: "desc" },
            select: { statusTerima: true, catatan: true, createdAt: true },
          })
        : null;

      const tanggalKirimWib = distribusi?.waktuKirim
        ? isoKeTanggalJam(distribusi.waktuKirim.toISOString(), TZ_TIMEZONE.WIB).tanggal
        : null;

      // UT Des 2026 (Tema C): status Suara Anak periode berjalan -> ortu bisa mengisi
      // bersama anak dari portal (ditandai "dibantu orang tua").
      const target = await targetPenilaian(siswa);
      const suaraAnak = {
        mode: target.mode,
        adaYangDinilai: target.mode === "mingguan" || target.distribusi != null,
        sudahMengisi: await sudahMengisi(siswa.id, target),
      };

      return {
        siswa: { id: siswa.id, nama: siswa.nama, kelas: siswa.kelas },
        suaraAnak,
        sekolah: { namaSekolah: siswa.sekolah.namaSekolah, jenjang: siswa.sekolah.jenjang },
        bersedia: siswa.persetujuanOrangtua?.bersedia ?? null,
        distribusi: distribusi
          ? {
              ...distribusi,
              hariIni: tanggalKirimWib === hariIniWib,
              // Tema D: lacak tahapan + info perubahan menu (rencana vs aktual).
              tracking: trackingDistribusi(distribusi, distribusi.menu),
            }
          : null,
        konfirmasi,
      };
    })
  );

  return NextResponse.json({ children });
}
