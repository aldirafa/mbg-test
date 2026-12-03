-- Migrasi Tema B+F (Portal Sekolah & lintas peran, hasil UT Des 2026). Jalankan SETELAH
-- 2026-12-tema-a-portal-orangtua.sql. Aditif saja: enum/kolom/tabel/index baru + 2 nilai enum baru
-- (StatusPengaduan: diverifikasi, tidak_terbukti; ADD VALUE butuh Postgres >= 12). Dihasilkan dari
--   prisma migrate diff --from-schema-datamodel <skema Tema A> --to-schema-datamodel prisma/schema.prisma --script
-- Diuji di Postgres lokal berisi data lama (tanpa drift).

-- CreateEnum
CREATE TYPE "StatusKoreksi" AS ENUM ('menunggu', 'disetujui', 'ditolak');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "StatusPengaduan" ADD VALUE 'diverifikasi';
ALTER TYPE "StatusPengaduan" ADD VALUE 'tidak_terbukti';

-- AlterTable
ALTER TABLE "sekolah" ADD COLUMN     "jadwal_terima_pagi" TEXT,
ADD COLUMN     "jadwal_terima_siang" TEXT,
ADD COLUMN     "jenjang_list" "Jenjang"[] DEFAULT ARRAY[]::"Jenjang"[],
ADD COLUMN     "zona_waktu" TEXT NOT NULL DEFAULT 'WIB';

-- AlterTable
ALTER TABLE "menu_harian" ADD COLUMN     "jenjang" "Jenjang";

-- AlterTable
ALTER TABLE "distribusi" ADD COLUMN     "jadwal_terima" TIMESTAMP(3),
ADD COLUMN     "terlambat_menit" INTEGER;

-- CreateTable
CREATE TABLE "koreksi_distribusi" (
    "id" TEXT NOT NULL,
    "distribusi_id" TEXT NOT NULL,
    "diajukan_oleh_user_id" TEXT NOT NULL,
    "alasan" TEXT NOT NULL,
    "data_lama" JSONB NOT NULL,
    "data_usulan" JSONB NOT NULL,
    "status" "StatusKoreksi" NOT NULL DEFAULT 'menunggu',
    "diputuskan_oleh_user_id" TEXT,
    "catatan_keputusan" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diputuskan_at" TIMESTAMP(3),

    CONSTRAINT "koreksi_distribusi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "koreksi_distribusi_distribusi_id_created_at_idx" ON "koreksi_distribusi"("distribusi_id", "created_at");

-- AddForeignKey
ALTER TABLE "koreksi_distribusi" ADD CONSTRAINT "koreksi_distribusi_distribusi_id_fkey" FOREIGN KEY ("distribusi_id") REFERENCES "distribusi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

