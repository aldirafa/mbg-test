import { PrismaClient } from "@prisma/client";

// Prisma Client singleton -- mencegah pembuatan koneksi baru di setiap hot-reload saat dev.
// Lihat: https://www.prisma.io/docs/orm/more/help-and-troubleshooting/nextjs-help

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

// Field Sppg yg aman dikirim ke klien. JANGAN `include: { sppg: true }` di route API --
// itu ikut mengirim pinAhliGiziHash (Tema D). Pakai `sppg: { select: SPPG_AMAN }`.
export const SPPG_AMAN = {
  id: true,
  userId: true,
  namaSppg: true,
  alamat: true,
  kontak: true,
  statusAktif: true,
  provinsi: true,
  kabupatenKota: true,
  zonaWaktu: true,
} as const;
