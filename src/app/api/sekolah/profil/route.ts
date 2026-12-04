import { NextResponse } from "next/server";
import { z } from "zod";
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
    // Tema E: kontak kepala sekolah = tujuan eskalasi pengingat > 24 jam. Diisi sekolah.
    kepalaSekolah: {
      nama: sekolah.kepalaSekolahNama,
      email: sekolah.kepalaSekolahEmail,
      noWa: sekolah.kepalaSekolahWa,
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

const kontakSchema = z.object({
  nama: z.string().trim().max(120).optional().default(""),
  email: z.union([z.literal(""), z.string().trim().email().max(200)]).optional().default(""),
  // Nomor WA bebas format (spasi/strip/+62); disimpan apa adanya, dinormalisasi saat kirim.
  noWa: z
    .string()
    .trim()
    .max(30)
    .regex(/^[+0-9 ()-]*$/, "Nomor WhatsApp hanya boleh angka")
    .optional()
    .default(""),
});

// Sekolah mengisi kontak kepala sekolah sendiri (Tema E, eskalasi pengingat kepatuhan).
export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "sekolah") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = kontakSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const { nama, email, noWa } = parsed.data;
  const sekolah = await prisma.sekolah.findUnique({ where: { userId: session.user.id }, select: { id: true } });
  if (!sekolah) {
    return NextResponse.json({ error: "Data sekolah tidak ditemukan untuk akun ini" }, { status: 404 });
  }
  const updated = await prisma.sekolah.update({
    where: { id: sekolah.id },
    data: { kepalaSekolahNama: nama || null, kepalaSekolahEmail: email || null, kepalaSekolahWa: noWa || null },
    select: { kepalaSekolahNama: true, kepalaSekolahEmail: true, kepalaSekolahWa: true },
  });
  return NextResponse.json({
    kepalaSekolah: { nama: updated.kepalaSekolahNama, email: updated.kepalaSekolahEmail, noWa: updated.kepalaSekolahWa },
  });
}
