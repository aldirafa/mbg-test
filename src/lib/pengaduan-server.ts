import { prisma } from "@/lib/prisma";

// Cegah pengaduan dobel (UT Des 2026, pakar: "cegah duplikasi ... sediakan pesan jika data
// sudah pernah dikirim"): isi yg sama persis dari pelapor yg sama dalam JEDA_MENIT terakhir
// dianggap kiriman ulang (dobel klik / kirim ulang krn sinyal).
const JEDA_MENIT = 10;

export async function cariPengaduanDobel(
  pelapor: { orangtuaId?: string; sekolahId?: string; siswaId?: string; dariSiswa?: boolean },
  isi: string
) {
  return prisma.pengaduan.findFirst({
    where: {
      ...pelapor,
      isi: isi.trim(),
      createdAt: { gte: new Date(Date.now() - JEDA_MENIT * 60_000) },
    },
    select: { nomor: true },
  });
}
