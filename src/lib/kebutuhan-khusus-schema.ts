import { z } from "zod";
import { KODE_ALERGI, KODE_DISABILITAS } from "@/lib/kebutuhan-khusus";

// Validasi profil kebutuhan khusus per anak yg diisi orang tua (KebutuhanKhususSiswa).
// Kode di luar daftar ditolak; duplikat dibuang.
export const kebutuhanKhususSchema = z.object({
  alergi: z
    .array(z.string())
    .refine((arr) => arr.every((k) => KODE_ALERGI.includes(k)), "Kategori alergi tidak dikenal")
    .transform((arr) => [...new Set(arr)]),
  disabilitas: z
    .array(z.string())
    .refine((arr) => arr.every((k) => KODE_DISABILITAS.includes(k)), "Kategori disabilitas tidak dikenal")
    .transform((arr) => [...new Set(arr)]),
  lainnya: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => v || null),
});

export type KebutuhanKhususInput = z.infer<typeof kebutuhanKhususSchema>;
