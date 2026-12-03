import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { POLA_JAM } from "@/lib/ketepatan-waktu";

// Data registrasi sekolah yg dikunci dari sisi sekolah & cuma diatur Dinas/Admin (UT Des
// 2026): jenjang terdaftar (bisa >1) + jenjang utama, dan jadwal acuan jam makanan tiba
// (dasar hitung keterlambatan). Semua field opsional -- kirim yg mau diubah aja.
const jenjangEnum = z.enum(["SD", "SMP", "SMA"]);
const jamSchema = z
  .string()
  .refine((v) => v === "" || POLA_JAM.test(v), "Format jam HH:MM (mis. 10:00)")
  .transform((v) => v || null);

const bodySchema = z
  .object({
    jenjangTerdaftar: z.array(jenjangEnum).min(1, "Minimal 1 jenjang terdaftar").optional(),
    jenjangUtama: jenjangEnum.optional(),
    jadwalTerimaPagi: jamSchema.optional(),
    jadwalTerimaSiang: jamSchema.optional(),
    zonaWaktu: z.enum(["WIB", "WITA", "WIT"]).optional(),
    // UT Des 2026 (Tema C): Suara Anak diisi harian atau mingguan per sekolah.
    modeSuaraAnak: z.enum(["harian", "mingguan"]).optional(),
  })
  .refine(
    (b) => !b.jenjangTerdaftar || !b.jenjangUtama || b.jenjangTerdaftar.includes(b.jenjangUtama),
    "Jenjang utama harus termasuk jenjang terdaftar"
  );

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || !["dinas", "admin"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const sekolah = await prisma.sekolah.findUnique({ where: { id } });
  if (!sekolah) return NextResponse.json({ error: "Sekolah tidak ditemukan" }, { status: 404 });

  const b = parsed.data;
  const daftar = b.jenjangTerdaftar ? [...new Set(b.jenjangTerdaftar)] : undefined;
  // Jenjang utama wajib termasuk daftar; kalau daftar diubah & utama gak ikut dikirim,
  // pakai utama lama kalau masih terdaftar, kalau gak ambil yg pertama.
  const utama = b.jenjangUtama ?? (daftar && !daftar.includes(sekolah.jenjang) ? daftar[0] : undefined);
  if (b.jenjangUtama && !daftar && !(sekolah.jenjangList.length ? sekolah.jenjangList : [sekolah.jenjang]).includes(b.jenjangUtama)) {
    return NextResponse.json({ error: "Jenjang utama harus termasuk jenjang terdaftar" }, { status: 400 });
  }

  const updated = await prisma.sekolah.update({
    where: { id },
    data: {
      ...(daftar ? { jenjangList: daftar } : {}),
      ...(utama ? { jenjang: utama } : {}),
      ...(b.jadwalTerimaPagi !== undefined ? { jadwalTerimaPagi: b.jadwalTerimaPagi } : {}),
      ...(b.jadwalTerimaSiang !== undefined ? { jadwalTerimaSiang: b.jadwalTerimaSiang } : {}),
      ...(b.zonaWaktu ? { zonaWaktu: b.zonaWaktu } : {}),
      ...(b.modeSuaraAnak ? { modeSuaraAnak: b.modeSuaraAnak } : {}),
    },
  });
  return NextResponse.json({ sekolah: updated });
}
