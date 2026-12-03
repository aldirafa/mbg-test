import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { kebutuhanKhususSchema } from "@/lib/kebutuhan-khusus-schema";

// Gate onboarding formulir persetujuan orang tua (feedback tim Prof Elly, 20 Sep) --
// SEBELUM orang tua bisa pakai fitur harian aplikasi (konfirmasi terima, rating,
// pengaduan), tiap anak yang terhubung ke akun ini wajib punya 1 record
// PersetujuanOrangtua (keputusan: per ANAK, bukan per akun -- bersedia & info alergi
// bisa beda per anak, lihat komentar di schema.prisma). GET dipakai buat cek status
// & render identitas siswa read-only; POST buat submit/ubah 1 formulir per anak.
//
// UT Des 2026: keputusan bisa diubah kapan aja (tab Profil Anak), tiap submit dicatat ke
// RiwayatPersetujuan (append-only). Alergi/disabilitas pindah ke KebutuhanKhususSiswa
// (terstruktur) -- dikirim bareng submit PERTAMA; perubahan berikutnya lewat
// /api/orangtua/kebutuhan-khusus biar gak diminta ulang tiap ubah keputusan.

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "orangtua") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orangtua = await prisma.orangtua.findUnique({
    where: { userId: session.user.id },
    include: {
      siswa: {
        include: {
          sekolah: { select: { namaSekolah: true } },
          persetujuanOrangtua: true,
          kebutuhanKhusus: true,
          riwayatPersetujuan: { orderBy: { createdAt: "desc" }, take: 20 },
        },
      },
    },
  });
  if (!orangtua) {
    return NextResponse.json({ error: "Data orangtua tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const children = orangtua.siswa.map((siswa) => ({
    siswa: {
      id: siswa.id,
      nama: siswa.nama,
      kelas: siswa.kelas,
      nisNisn: siswa.nisNisn,
      namaSekolah: siswa.sekolah.namaSekolah,
    },
    orangtua: { nama: orangtua.nama, noWa: orangtua.noWa },
    persetujuan: siswa.persetujuanOrangtua,
    kebutuhanKhusus: siswa.kebutuhanKhusus,
    riwayat: siswa.riwayatPersetujuan,
  }));

  const semuaSudahMengisi = children.every((c) => c.persetujuan != null);

  return NextResponse.json({ children, semuaSudahMengisi });
}

const bodySchema = z.object({
  siswaId: z.string(),
  noHpOrangTua: z.string().trim().min(1, "Nomor HP wajib diisi"),
  bersedia: z.boolean(),
  alasanTidakBersedia: z.string().trim().optional(),
  sudahMembacaInfoData: z.literal(true, { error: "Mohon baca penjelasan penggunaan data anak terlebih dahulu" }),
  namaTandaTangan: z.string().trim().min(1, "Nama untuk tanda tangan wajib diisi"),
  // Wajib di submit pertama (dicek di bawah), opsional saat cuma ubah keputusan.
  kebutuhanKhusus: kebutuhanKhususSchema.optional(),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "orangtua") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orangtua = await prisma.orangtua.findUnique({ where: { userId: session.user.id } });
  if (!orangtua) {
    return NextResponse.json({ error: "Data orangtua tidak ditemukan untuk akun ini" }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const { siswaId, noHpOrangTua, bersedia, alasanTidakBersedia, namaTandaTangan, kebutuhanKhusus } = parsed.data;

  if (!bersedia && !alasanTidakBersedia) {
    return NextResponse.json({ error: "Alasan tidak bersedia wajib diisi" }, { status: 400 });
  }

  // Pastikan siswa ini beneran anaknya akun yang login.
  const siswa = await prisma.siswa.findFirst({
    where: { id: siswaId, orangtuaId: orangtua.id },
    include: { persetujuanOrangtua: true, kebutuhanKhusus: true },
  });
  if (!siswa) {
    return NextResponse.json({ error: "Data siswa tidak ditemukan untuk akun ini" }, { status: 403 });
  }
  // Wajib cuma di pengisian PERTAMA. Persetujuan lama (sebelum UT Des 2026) yg belum punya
  // profil terstruktur tetap boleh ubah keputusan; profilnya dilengkapi di Profil Anak.
  if (!siswa.persetujuanOrangtua && !siswa.kebutuhanKhusus && !kebutuhanKhusus) {
    return NextResponse.json({ error: "Data alergi & kebutuhan khusus anak wajib diisi" }, { status: 400 });
  }

  const data = {
    noHpOrangTua,
    bersedia,
    alasanTidakBersedia: bersedia ? null : alasanTidakBersedia || null,
    namaTandaTangan,
    sudahMembacaInfoData: true,
  };

  const persetujuan = await prisma.$transaction(async (tx) => {
    const p = await tx.persetujuanOrangtua.upsert({
      where: { siswaId },
      create: { siswaId, ...data },
      update: data,
    });
    await tx.riwayatPersetujuan.create({
      data: {
        siswaId,
        bersedia,
        alasanTidakBersedia: data.alasanTidakBersedia,
        noHpOrangTua,
        namaTandaTangan,
      },
    });
    // No. HP di formulir = kontak program -> dipakai juga buat notifikasi WA.
    if (orangtua.noWa !== noHpOrangTua) {
      await tx.orangtua.update({ where: { id: orangtua.id }, data: { noWa: noHpOrangTua } });
    }
    if (kebutuhanKhusus) {
      const kk = { ...kebutuhanKhusus, diubahOlehUserId: session.user.id };
      await tx.kebutuhanKhususSiswa.upsert({ where: { siswaId }, create: { siswaId, ...kk }, update: kk });
    }
    return p;
  });

  return NextResponse.json({ persetujuan });
}
