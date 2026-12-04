import { z } from "zod";

// Kontak instansi penerima alert insiden (Tema E). Minimal salah satu email / WA.
export const kontakInstansiSchema = z
  .object({
    nama: z.string().trim().min(1, "Nama wajib diisi").max(120),
    instansi: z.enum(["sppg", "puskesmas", "dinkes", "disdik", "bgn", "lainnya"]),
    email: z.union([z.literal(""), z.string().trim().email("Format email tidak valid").max(200)]).optional().default(""),
    noWa: z
      .string()
      .trim()
      .max(30)
      .regex(/^[+0-9 ()-]*$/, "Nomor WhatsApp hanya boleh angka")
      .optional()
      .default(""),
    // Kosong = berlaku utk semua wilayah.
    kabupatenKota: z.string().trim().max(120).optional().default(""),
    aktif: z.boolean().optional().default(true),
  })
  .refine((d) => d.email || d.noWa, { message: "Isi minimal email atau nomor WhatsApp", path: ["email"] });

export function keData(d: z.infer<typeof kontakInstansiSchema>) {
  return {
    nama: d.nama,
    instansi: d.instansi,
    email: d.email || null,
    noWa: d.noWa || null,
    kabupatenKota: d.kabupatenKota || null,
    aktif: d.aktif,
  };
}
