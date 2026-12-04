-- Migrasi Tema E (Dashboard Dinas & tata kelola, hasil UT Des 2026). Jalankan SETELAH migrasi Tema D.
-- Aditif: enum/kolom/tabel/index baru (kontak kepala sekolah, insiden: jumlah terdampak,
-- keparahan, konfirmasi; kontak instansi; pengingat kepatuhan; jejak alert insiden).
-- Dihasilkan dari prisma migrate diff --from-schema-datamodel <skema Tema D> --to-schema-datamodel prisma/schema.prisma --script

-- CreateEnum
CREATE TYPE "TingkatKeparahan" AS ENUM ('ringan', 'sedang', 'berat');

-- CreateEnum
CREATE TYPE "InstansiKontak" AS ENUM ('sppg', 'puskesmas', 'dinkes', 'disdik', 'bgn', 'lainnya');

-- CreateEnum
CREATE TYPE "JenisPengingat" AS ENUM ('konfirmasi', 'refleksi');

-- AlterTable
ALTER TABLE "sekolah" ADD COLUMN     "kepala_sekolah_email" TEXT,
ADD COLUMN     "kepala_sekolah_nama" TEXT,
ADD COLUMN     "kepala_sekolah_wa" TEXT;

-- AlterTable
ALTER TABLE "pengaduan" ADD COLUMN     "jumlah_terdampak" INTEGER,
ADD COLUMN     "terkonfirmasi_at" TIMESTAMP(3),
ADD COLUMN     "tingkat_keparahan" "TingkatKeparahan";

-- CreateTable
CREATE TABLE "kontak_instansi" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "instansi" "InstansiKontak" NOT NULL,
    "email" TEXT,
    "no_wa" TEXT,
    "kabupaten_kota" TEXT,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "kontak_instansi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengingat_kepatuhan" (
    "id" TEXT NOT NULL,
    "jenis" "JenisPengingat" NOT NULL,
    "sekolah_id" TEXT NOT NULL,
    "ref_key" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "terkirim_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pengingat_kepatuhan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alert_insiden" (
    "id" TEXT NOT NULL,
    "pengaduan_id" TEXT NOT NULL,
    "tahap" TEXT NOT NULL,
    "penerima" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "alert_insiden_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pengingat_kepatuhan_sekolah_id_terkirim_at_idx" ON "pengingat_kepatuhan"("sekolah_id", "terkirim_at");

-- CreateIndex
CREATE UNIQUE INDEX "pengingat_kepatuhan_jenis_ref_key_level_key" ON "pengingat_kepatuhan"("jenis", "ref_key", "level");

-- CreateIndex
CREATE INDEX "alert_insiden_pengaduan_id_idx" ON "alert_insiden"("pengaduan_id");

-- AddForeignKey
ALTER TABLE "pengingat_kepatuhan" ADD CONSTRAINT "pengingat_kepatuhan_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "sekolah"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alert_insiden" ADD CONSTRAINT "alert_insiden_pengaduan_id_fkey" FOREIGN KEY ("pengaduan_id") REFERENCES "pengaduan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

