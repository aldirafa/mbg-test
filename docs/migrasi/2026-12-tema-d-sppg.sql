-- Migrasi Tema D (Portal SPPG, hasil UT Des 2026). Jalankan SETELAH migrasi Tema A, B+F, C.
-- Aditif: enum/kolom/tabel/index baru (bank menu, riwayat, rencana bulanan, substitusi,
-- tracking distribusi, zona waktu & PIN ahli gizi SPPG). Gak ada kolom/FK lama yg diubah. Dihasilkan dari
--   prisma migrate diff --from-schema-datamodel <skema Tema C> --to-schema-datamodel prisma/schema.prisma --script

-- CreateEnum
CREATE TYPE "StatusBankMenu" AS ENUM ('draft', 'menunggu_verifikasi', 'revisi', 'disetujui', 'ditolak');

-- AlterTable
ALTER TABLE "sppg" ADD COLUMN     "nama_ahli_gizi" TEXT,
ADD COLUMN     "pin_ahli_gizi_hash" TEXT,
ADD COLUMN     "pin_gagal" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "pin_terkunci_sampai" TIMESTAMP(3),
ADD COLUMN     "zona_waktu" TEXT NOT NULL DEFAULT 'WIB';

-- AlterTable
ALTER TABLE "menu_harian" ADD COLUMN     "alasan_substitusi" TEXT,
ADD COLUMN     "bank_menu_id" TEXT,
ADD COLUMN     "catatan_substitusi" TEXT,
ADD COLUMN     "rencana_menu_id" TEXT,
ADD COLUMN     "substitusi" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "terverifikasi_ahli_gizi" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "distribusi" ADD COLUMN     "berangkat_at" TIMESTAMP(3),
ADD COLUMN     "dibagikan_at" TIMESTAMP(3),
ADD COLUMN     "dikemas_at" TIMESTAMP(3),
ADD COLUMN     "disiapkan_at" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "bank_menu" (
    "id" TEXT NOT NULL,
    "sppg_id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "jenjang" "Jenjang",
    "untuk_waktu" "WaktuMakan",
    "deskripsi" TEXT,
    "foto_url" TEXT,
    "status" "StatusBankMenu" NOT NULL DEFAULT 'draft',
    "catatan_ahli_gizi" TEXT,
    "versi" INTEGER NOT NULL DEFAULT 1,
    "diputuskan_oleh_nama" TEXT,
    "diputuskan_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bank_menu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_menu_item" (
    "id" TEXT NOT NULL,
    "bank_menu_id" TEXT NOT NULL,
    "siklus" INTEGER NOT NULL,
    "nama_menu" TEXT NOT NULL,
    "energi" DOUBLE PRECISION NOT NULL,
    "karbohidrat" DOUBLE PRECISION NOT NULL,
    "lemak" DOUBLE PRECISION NOT NULL,
    "protein_hewani" DOUBLE PRECISION NOT NULL,
    "protein_nabati" DOUBLE PRECISION NOT NULL,
    "pakai_pangan_lokal" BOOLEAN NOT NULL DEFAULT false,
    "pangan_lokal_rincian" TEXT,
    "sumber" "SumberGizi",

    CONSTRAINT "bank_menu_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "riwayat_bank_menu" (
    "id" TEXT NOT NULL,
    "bank_menu_id" TEXT NOT NULL,
    "status" "StatusBankMenu" NOT NULL,
    "catatan" TEXT,
    "oleh_nama" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "riwayat_bank_menu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rencana_menu" (
    "id" TEXT NOT NULL,
    "sppg_id" TEXT NOT NULL,
    "tanggal" DATE NOT NULL,
    "untuk_waktu" "WaktuMakan" NOT NULL,
    "jenjang" "Jenjang",
    "bank_menu_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rencana_menu_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bank_menu_sppg_id_status_idx" ON "bank_menu"("sppg_id", "status");

-- CreateIndex
CREATE INDEX "riwayat_bank_menu_bank_menu_id_created_at_idx" ON "riwayat_bank_menu"("bank_menu_id", "created_at");

-- CreateIndex
CREATE INDEX "rencana_menu_sppg_id_tanggal_idx" ON "rencana_menu"("sppg_id", "tanggal");

-- CreateIndex
CREATE UNIQUE INDEX "rencana_menu_sppg_id_tanggal_untuk_waktu_jenjang_key" ON "rencana_menu"("sppg_id", "tanggal", "untuk_waktu", "jenjang");

-- AddForeignKey
ALTER TABLE "menu_harian" ADD CONSTRAINT "menu_harian_bank_menu_id_fkey" FOREIGN KEY ("bank_menu_id") REFERENCES "bank_menu"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_harian" ADD CONSTRAINT "menu_harian_rencana_menu_id_fkey" FOREIGN KEY ("rencana_menu_id") REFERENCES "rencana_menu"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_menu" ADD CONSTRAINT "bank_menu_sppg_id_fkey" FOREIGN KEY ("sppg_id") REFERENCES "sppg"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_menu_item" ADD CONSTRAINT "bank_menu_item_bank_menu_id_fkey" FOREIGN KEY ("bank_menu_id") REFERENCES "bank_menu"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "riwayat_bank_menu" ADD CONSTRAINT "riwayat_bank_menu_bank_menu_id_fkey" FOREIGN KEY ("bank_menu_id") REFERENCES "bank_menu"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rencana_menu" ADD CONSTRAINT "rencana_menu_sppg_id_fkey" FOREIGN KEY ("sppg_id") REFERENCES "sppg"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rencana_menu" ADD CONSTRAINT "rencana_menu_bank_menu_id_fkey" FOREIGN KEY ("bank_menu_id") REFERENCES "bank_menu"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

