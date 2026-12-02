import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { jenjangTerdaftar } from "@/lib/jenjang";
import { getMingguIni } from "@/lib/refleksi-mingguan";

// Profil sekolah (read-only buat sekolah) + status kelengkapan tiap modul (UT Des 2026,
// pakar: "tampilkan status kelengkapan tiap modul" & "bedakan belum diisi dari tidak ada
// masalah"). Juga daftar anak yg orang tuanya memilih TIDAK ikut program (nama + kelas,
// keputusan user) biar porsi & pembagian di kelas bisa menyesuaikan.
export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "sekolah") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sekolah = await prisma.sekolah.findUnique({
    where: { userId: session.user.id },
    include: { sppg: { select: { namaSppg: true } } },
  });
  if (!sekolah) {
    return NextResponse.json({ error: "Data sekolah tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const [tidakIkut, totalSiswa, sudahPersetujuan, menunggu, refleksi] = await Promise.all([
    prisma.persetujuanOrangtua.findMany({
      where: { bersedia: false, siswa: { sekolahId: sekolah.id } },
      orderBy: { updatedAt: "desc" },
      select: {
        updatedAt: true,
        alasanTidakBersedia: true,
        siswa: { select: { id: true, nama: true, kelas: true } },
      },
    }),
    prisma.siswa.count({ where: { sekolahId: sekolah.id } }),
    prisma.persetujuanOrangtua.count({ where: { siswa: { sekolahId: sekolah.id } } }),
    prisma.distribusi.count({ where: { sekolahId: sekolah.id, status: "dikirim" } }),
    prisma.refleksiMingguan.findUnique({
      where: { sekolahId_periodeMulai: { sekolahId: sekolah.id, periodeMulai: getMingguIni() } },
      select: { id: true },
    }),
  ]);

  return NextResponse.json({
    profil: {
      namaSekolah: sekolah.namaSekolah,
      alamat: sekolah.alamat,
      namaSppg: sekolah.sppg.namaSppg,
      jenjang: sekolah.jenjang,
      jenjangTerdaftar: jenjangTerdaftar(sekolah),
      jadwalTerimaPagi: sekolah.jadwalTerimaPagi,
      jadwalTerimaSiang: sekolah.jadwalTerimaSiang,
      zonaWaktu: sekolah.zonaWaktu,
      provinsi: sekolah.provinsi,
      kabupatenKota: sekolah.kabupatenKota,
      jumlahSiswa: sekolah.jumlahSiswa,
    },
    kelengkapan: {
      distribusiMenunggu: menunggu,
      refleksiMingguIni: refleksi != null,
      jadwalDiatur: Boolean(sekolah.jadwalTerimaPagi || sekolah.jadwalTerimaSiang),
      lokasiDiatur: sekolah.lat != null && sekolah.lng != null,
      kebutuhanKhususDiisi: sekolah.disabilitasData != null || sekolah.alergiData != null,
    },
    persetujuan: {
      totalSiswaTerdaftar: totalSiswa,
      sudahMengisi: sudahPersetujuan,
      tidakIkut: tidakIkut.map((p) => ({
        siswaId: p.siswa.id,
        nama: p.siswa.nama,
        kelas: p.siswa.kelas,
        sejak: p.updatedAt,
        alasan: p.alasanTidakBersedia,
      })),
    },
  });
}
