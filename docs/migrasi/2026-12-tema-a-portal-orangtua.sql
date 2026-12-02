-- Migrasi Tema A (Portal Orang Tua, hasil UT Des 2026). Aditif saja: tabel/kolom/enum/index baru
-- + 1 DROP NOT NULL (persetujuan_orangtua.ada_alergi). Dihasilkan dari
--   prisma migrate diff --from-schema-datamodel <skema sebelum> --to-schema-datamodel prisma/schema.prisma --script
-- Setara dengan `prisma db push`; diuji di Postgres lokal berisi data lama (tanpa drift).

-- CreateEnum
CREATE TYPE "JenisPengaduan" AS ENUM ('masukan', 'keluhan', 'insiden');

-- CreateEnum
CREATE TYPE "PenanggungJawabPengaduan" AS ENUM ('sppg', 'dinas');

-- AlterTable
ALTER TABLE "sekolah" ADD COLUMN     "kebutuhan_khusus_diubah_oleh" TEXT;

-- AlterTable
ALTER TABLE "persetujuan_orangtua" ADD COLUMN     "sudah_membaca_info_data" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "ada_alergi" DROP NOT NULL;

-- AlterTable
ALTER TABLE "pengaduan" ADD COLUMN     "jenis" "JenisPengaduan",
ADD COLUMN     "kategori" TEXT,
ADD COLUMN     "nomor" SERIAL NOT NULL,
ADD COLUMN     "penanggung_jawab" "PenanggungJawabPengaduan",
ADD COLUMN     "siswa_id" TEXT,
ADD COLUMN     "tanggapan" TEXT,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "riwayat_persetujuan" (
    "id" TEXT NOT NULL,
    "siswa_id" TEXT NOT NULL,
    "bersedia" BOOLEAN NOT NULL,
    "alasan_tidak_bersedia" TEXT,
    "no_hp_orang_tua" TEXT NOT NULL,
    "nama_tanda_tangan" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "riwayat_persetujuan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kebutuhan_khusus_siswa" (
    "id" TEXT NOT NULL,
    "siswa_id" TEXT NOT NULL,
    "alergi" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "disabilitas" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "lainnya" TEXT,
    "diubah_oleh_user_id" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kebutuhan_khusus_siswa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "klarifikasi_feedback_anak" (
    "id" TEXT NOT NULL,
    "feedback_anak_id" TEXT NOT NULL,
    "orangtua_id" TEXT NOT NULL,
    "isi" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "klarifikasi_feedback_anak_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifikasi" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "isi" TEXT NOT NULL,
    "tautan" TEXT,
    "dibaca_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "riwayat_persetujuan_siswa_id_created_at_idx" ON "riwayat_persetujuan"("siswa_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "kebutuhan_khusus_siswa_siswa_id_key" ON "kebutuhan_khusus_siswa"("siswa_id");

-- CreateIndex
CREATE INDEX "notifikasi_user_id_created_at_idx" ON "notifikasi"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "pengaduan_nomor_key" ON "pengaduan"("nomor");

-- AddForeignKey
ALTER TABLE "riwayat_persetujuan" ADD CONSTRAINT "riwayat_persetujuan_siswa_id_fkey" FOREIGN KEY ("siswa_id") REFERENCES "siswa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kebutuhan_khusus_siswa" ADD CONSTRAINT "kebutuhan_khusus_siswa_siswa_id_fkey" FOREIGN KEY ("siswa_id") REFERENCES "siswa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengaduan" ADD CONSTRAINT "pengaduan_siswa_id_fkey" FOREIGN KEY ("siswa_id") REFERENCES "siswa"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "klarifikasi_feedback_anak" ADD CONSTRAINT "klarifikasi_feedback_anak_feedback_anak_id_fkey" FOREIGN KEY ("feedback_anak_id") REFERENCES "feedback_anak"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "klarifikasi_feedback_anak" ADD CONSTRAINT "klarifikasi_feedback_anak_orangtua_id_fkey" FOREIGN KEY ("orangtua_id") REFERENCES "orangtua"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifikasi" ADD CONSTRAINT "notifikasi_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

