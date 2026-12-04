import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { MAKS_BARIS_IMPOR, type MasalahImpor } from "@/lib/impor-siswa";

// Simpan hasil impor siswa (Tema E). `simpan=false` = pratinjau: cek NISN/NIPD yg sudah ada
// di database. Siswa yg sudah terdaftar di sekolah ini diperbarui (nama/kelas); yg terdaftar
// di sekolah LAIN ditolak (perpindahan siswa diurus Dinas, bukan lewat impor).
export const imporSchema = z.object({
  simpan: z.boolean().default(false),
  siswa: z
    .array(
      z.object({
        baris: z.number().int().min(1),
        nama: z.string().trim().min(1).max(120),
        nisNisn: z.string().trim().min(1).max(30),
        kelas: z.string().trim().max(60).nullable(),
      })
    )
    .min(1)
    .max(MAKS_BARIS_IMPOR),
});

export async function prosesImporSiswa(sekolahId: string, input: z.infer<typeof imporSchema>) {
  const masalah: MasalahImpor[] = [];
  const unik = new Map<string, (typeof input.siswa)[number]>();
  for (const s of input.siswa) {
    if (unik.has(s.nisNisn)) masalah.push({ baris: s.baris, pesan: `NISN/NIPD ${s.nisNisn} ganda di file` });
    else unik.set(s.nisNisn, s);
  }
  const ada = await prisma.siswa.findMany({
    where: { nisNisn: { in: [...unik.keys()] } },
    select: { id: true, nisNisn: true, sekolahId: true, nama: true, kelas: true },
  });
  const adaMap = new Map(ada.map((a) => [a.nisNisn, a]));
  const baru: { nama: string; nisNisn: string; kelas: string | null }[] = [];
  const perbarui: { id: string; nama: string; kelas: string | null }[] = [];
  let sama = 0;
  for (const s of unik.values()) {
    const a = adaMap.get(s.nisNisn);
    if (!a) baru.push({ nama: s.nama, nisNisn: s.nisNisn, kelas: s.kelas });
    else if (a.sekolahId !== sekolahId)
      masalah.push({ baris: s.baris, pesan: `NISN/NIPD ${s.nisNisn} sudah terdaftar di sekolah lain` });
    else if (a.nama === s.nama && (a.kelas ?? null) === s.kelas) sama++;
    else perbarui.push({ id: a.id, nama: s.nama, kelas: s.kelas });
  }

  if (input.simpan && (baru.length || perbarui.length)) {
    await prisma.$transaction([
      prisma.siswa.createMany({ data: baru.map((b) => ({ ...b, sekolahId })), skipDuplicates: true }),
      ...perbarui.map((p) => prisma.siswa.update({ where: { id: p.id }, data: { nama: p.nama, kelas: p.kelas } })),
    ]);
  }
  return {
    disimpan: input.simpan,
    baru: baru.length,
    diperbarui: perbarui.length,
    tidakBerubah: sama,
    masalah: masalah.sort((a, b) => a.baris - b.baris),
  };
}
