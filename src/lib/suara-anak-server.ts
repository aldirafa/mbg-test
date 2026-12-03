import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { jarakMeter, RADIUS_GEOFENCE_METER } from "@/lib/geo";
import { checkTriangulasi } from "@/lib/triangulasi";
import { getMingguIni } from "@/lib/refleksi-mingguan";
import { MAKS_TEKS_LAINNYA, type CaraMengisi } from "@/lib/suara-anak";

// Logika simpan Suara Anak yg dipakai BERSAMA 3 jalur (UT Des 2026, Tema C):
//   - publik /api/anak/feedback (anak isi sendiri / dibantu guru / dibantu ortu di HP anak),
//   - portal ortu /api/orangtua/suara-anak (dilaporkan ortu setelah bertanya di rumah),
//   - portal sekolah /api/sekolah/suara-anak/luring (jawaban kertas/wawancara dicatat sekolah).
// Mode harian: 1x per anak per distribusi (menu terbaru sekolah). Mode mingguan: 1x per anak
// per minggu (Senin WIB). `suka`/`habis` legacy tetap dihitung otomatis buat triangulasi.

const teksLainnya = z.string().trim().max(MAKS_TEKS_LAINNYA).optional();

export const jawabanSchema = z.object({
  penilaian: z.enum(["suka", "biasa", "tidak_suka"]),
  alasanSuka: z.array(z.string()).default([]),
  alasanKurangSuka: z.array(z.string()).default([]),
  alasanKurangSukaLainnya: teksLainnya,
  kondisiHabis: z.enum(["habis", "sisa_sedikit", "sisa_banyak"]),
  alasanTidakHabis: z.array(z.string()).default([]),
  alasanTidakHabisLainnya: teksLainnya,
  kondisiKemasan: z.enum(["bersih_rapi", "cukup_bersih", "kurang_bersih"]),
  perbaikanDiinginkan: z.array(z.string()).default([]),
  catatanPerbaikan: teksLainnya, // teks "Lainnya" pelengkap perbaikanDiinginkan
  durasiDetik: z.number().int().min(0).max(24 * 3600).optional(),
});

export type JawabanSuaraAnak = z.infer<typeof jawabanSchema>;

type SiswaDgnSekolah = {
  id: string;
  sekolahId: string;
  sekolah: { lat: number | null; lng: number | null; modeSuaraAnak: "harian" | "mingguan" };
};

const PESAN_SUDAH_ISI = {
  harian: "Kamu udah ngisi feedback buat menu hari ini. Makasih ya!",
  mingguan: "Kamu udah ngisi feedback buat minggu ini. Makasih ya!",
};

// Target yg dinilai: menu (distribusi) terbaru sekolah utk mode harian, atau minggu ini.
export async function targetPenilaian(siswa: SiswaDgnSekolah) {
  if (siswa.sekolah.modeSuaraAnak === "mingguan") {
    return { mode: "mingguan" as const, periodeMulai: getMingguIni(), distribusi: null };
  }
  const distribusi = await prisma.distribusi.findFirst({
    where: { sekolahId: siswa.sekolahId },
    orderBy: { waktuKirim: "desc" },
    select: { id: true },
  });
  return { mode: "harian" as const, periodeMulai: null, distribusi };
}

export async function sudahMengisi(siswaId: string, target: Awaited<ReturnType<typeof targetPenilaian>>) {
  if (target.mode === "mingguan") {
    return (
      (await prisma.feedbackAnak.findFirst({
        where: { siswaId, periodeMulai: target.periodeMulai },
        select: { id: true },
      })) != null
    );
  }
  if (!target.distribusi) return false;
  return (
    (await prisma.feedbackAnak.findFirst({
      where: { siswaId, distribusiId: target.distribusi.id },
      select: { id: true },
    })) != null
  );
}

export async function simpanFeedbackAnak(opts: {
  siswa: SiswaDgnSekolah;
  jawaban: JawabanSuaraAnak;
  caraMengisi: CaraMengisi;
  dicatatOlehUserId?: string | null;
  lat?: number | null;
  lng?: number | null;
}): Promise<{ ok: true; mode: "harian" | "mingguan" } | { ok: false; status: number; error: string }> {
  const { siswa, jawaban: j, caraMengisi } = opts;
  const target = await targetPenilaian(siswa);
  if (target.mode === "harian" && !target.distribusi) {
    return { ok: false, status: 404, error: "Belum ada menu hari ini buat sekolahmu." };
  }
  if (await sudahMengisi(siswa.id, target)) {
    return { ok: false, status: 409, error: PESAN_SUDAH_ISI[target.mode] };
  }

  // Soft-flag lokasi (bukan gate): cuma relevan kalau diisi di lokasi sekolah lewat HP.
  let lokasiTerverifikasi = false;
  const { lat, lng } = opts;
  if (lat != null && lng != null && siswa.sekolah.lat != null && siswa.sekolah.lng != null) {
    lokasiTerverifikasi = jarakMeter(lat, lng, siswa.sekolah.lat, siswa.sekolah.lng) <= RADIUS_GEOFENCE_METER;
  }

  try {
    await prisma.feedbackAnak.create({
      data: {
        distribusiId: target.distribusi?.id ?? null,
        siswaId: siswa.id,
        mode: target.mode,
        periodeMulai: target.periodeMulai,
        caraMengisi,
        dicatatOlehUserId: opts.dicatatOlehUserId ?? null,
        durasiDetik: j.durasiDetik ?? null,
        // LEGACY, dihitung otomatis dari field baru -- lihat komentar di schema.prisma.
        suka: j.penilaian !== "tidak_suka",
        habis: j.kondisiHabis === "habis",
        penilaian: j.penilaian,
        alasanSuka: j.alasanSuka,
        alasanKurangSuka: j.alasanKurangSuka,
        alasanKurangSukaLainnya: j.alasanKurangSukaLainnya || null,
        kondisiHabis: j.kondisiHabis,
        alasanTidakHabis: j.alasanTidakHabis,
        alasanTidakHabisLainnya: j.alasanTidakHabisLainnya || null,
        kondisiKemasan: j.kondisiKemasan,
        perbaikanDiinginkan: j.perbaikanDiinginkan,
        catatanPerbaikan: j.catatanPerbaikan || null,
        geotagLat: lat ?? null,
        geotagLng: lng ?? null,
        lokasiTerverifikasi,
      },
    });
  } catch (e) {
    // Cek di atas bisa kalah balapan (kirim 2x / 2 perangkat bersamaan) -- constraint unik
    // DB jadi penjaga terakhir, dijawab 409 yg sama, bukan 500 (temuan uji beban).
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false, status: 409, error: PESAN_SUDAH_ISI[target.mode] };
    }
    throw e;
  }

  // Triangulasi per distribusi cuma berlaku utk mode harian.
  if (target.distribusi) await checkTriangulasi(target.distribusi.id);
  return { ok: true, mode: target.mode };
}

// Jumlah pengisian minggu ini per kelas (utk papan partisipasi antarkelas).
export async function partisipasiKelasMingguIni(sekolahId: string) {
  const senin = getMingguIni();
  const awal = new Date(senin.getTime() - 7 * 3600_000); // Senin 00:00 WIB
  const rows = await prisma.feedbackAnak.findMany({
    where: { siswa: { sekolahId }, createdAt: { gte: awal } },
    select: { siswaId: true, siswa: { select: { kelas: true } } },
    distinct: ["siswaId"],
  });
  const perKelas: Record<string, number> = {};
  for (const r of rows) {
    const k = r.siswa.kelas ?? "Tanpa kelas";
    perKelas[k] = (perKelas[k] ?? 0) + 1;
  }
  return perKelas;
}
