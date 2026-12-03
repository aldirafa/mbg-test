-- Migrasi Tema C (Suara Anak, hasil UT Des 2026). Jalankan SETELAH migrasi Tema A & B+F.
-- Aditif: enum/kolom/tabel/index baru + feedback_anak.distribusi_id jadi nullable (mode mingguan).
-- FK feedback_anak -> distribusi TETAP RESTRICT (gak disentuh). Dihasilkan dari
--   prisma migrate diff --from-schema-datamodel <skema Tema B+F> --to-schema-datamodel prisma/schema.prisma --script
-- Diuji di Postgres lokal berisi data lama (tanpa drift).

-- CreateEnum
CREATE TYPE "ModeSuaraAnak" AS ENUM ('harian', 'mingguan');

-- CreateEnum
CREATE TYPE "CaraMengisi" AS ENUM ('sendiri', 'dibantu_guru', 'dibantu_ortu', 'luring_sekolah');

-- CreateEnum
CREATE TYPE "StatusPengumuman" AS ENUM ('menunggu', 'disetujui', 'ditolak');

-- AlterTable
ALTER TABLE "sekolah" ADD COLUMN     "mode_suara_anak" "ModeSuaraAnak" NOT NULL DEFAULT 'harian';

-- AlterTable
ALTER TABLE "feedback_anak" ADD COLUMN     "cara_mengisi" "CaraMengisi" NOT NULL DEFAULT 'sendiri',
ADD COLUMN     "dicatat_oleh_user_id" TEXT,
ADD COLUMN     "durasi_detik" INTEGER,
ADD COLUMN     "mode" "ModeSuaraAnak" NOT NULL DEFAULT 'harian',
ADD COLUMN     "periode_mulai" DATE,
ALTER COLUMN "distribusi_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "pengaduan" ADD COLUMN     "dari_siswa" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "pengumuman_tindak_lanjut" (
    "id" TEXT NOT NULL,
    "sppg_id" TEXT NOT NULL,
    "sekolah_id" TEXT,
    "judul" TEXT NOT NULL,
    "isi" TEXT NOT NULL,
    "status" "StatusPengumuman" NOT NULL DEFAULT 'menunggu',
    "catatan_dinas" TEXT,
    "diputuskan_oleh_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diputuskan_at" TIMESTAMP(3),

    CONSTRAINT "pengumuman_tindak_lanjut_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pengumuman_tindak_lanjut_sppg_id_created_at_idx" ON "pengumuman_tindak_lanjut"("sppg_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "feedback_anak_siswa_id_periode_mulai_key" ON "feedback_anak"("siswa_id", "periode_mulai");

-- AddForeignKey
ALTER TABLE "pengumuman_tindak_lanjut" ADD CONSTRAINT "pengumuman_tindak_lanjut_sppg_id_fkey" FOREIGN KEY ("sppg_id") REFERENCES "sppg"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengumuman_tindak_lanjut" ADD CONSTRAINT "pengumuman_tindak_lanjut_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "sekolah"("id") ON DELETE SET NULL ON UPDATE CASCADE;

