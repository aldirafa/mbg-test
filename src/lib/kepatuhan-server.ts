import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { kirimKeKontak, kirimNotifikasi } from "@/lib/notifikasi";
import { getMingguIni, formatPeriode } from "@/lib/refleksi-mingguan";
import {
  ESKALASI,
  batasKonfirmasi,
  batasRefleksi,
  estimasiTiba,
  levelJatuhTempo,
  statusKepatuhan,
  type LevelPengingat,
  type StatusKepatuhan,
} from "@/lib/kepatuhan";

// Hitung kepatuhan per sekolah & kirim pengingat berjenjang (Tema E). Dipanggil:
//  - GET /api/dinas/kepatuhan (panel Dinas) & /api/sekolah/kepatuhan (banner sekolah),
//  - /api/cron/kepatuhan (GitHub Actions tiap jam) -> jalankanPengingat().
// Konfirmasi yg dipantau: distribusi JENDELA_HARI terakhir (data lama gak dikejar lagi).

const JENDELA_HARI = 14;
const HARI = 24 * 3600_000;

const SEKOLAH_SELECT = {
  id: true,
  userId: true,
  namaSekolah: true,
  kabupatenKota: true,
  provinsi: true,
  zonaWaktu: true,
  jadwalTerimaPagi: true,
  jadwalTerimaSiang: true,
  kepalaSekolahNama: true,
  kepalaSekolahEmail: true,
  kepalaSekolahWa: true,
} as const;
type SekolahK = Prisma.SekolahGetPayload<{ select: typeof SEKOLAH_SELECT }>;

export type ItemKepatuhan = {
  jenis: "konfirmasi" | "refleksi";
  refKey: string;
  sekolahId: string;
  label: string;
  batas: string | null;
  status: StatusKepatuhan;
  levelJatuhTempo: 0 | LevelPengingat;
  levelTerkirim: number;
};

export type KepatuhanSekolah = {
  sekolah: { id: string; namaSekolah: string; kabupatenKota: string | null; provinsi: string | null; adaKontakKepsek: boolean };
  konfirmasi: { lengkap: number; belumDiisi: number; terlambat: number };
  refleksi: { periode: string; status: StatusKepatuhan; batas: string };
  status: StatusKepatuhan;
  items: ItemKepatuhan[];
};

export async function hitungKepatuhan(
  sekarang = new Date(),
  filter: { sekolahId?: string; provinsi?: string; kabupatenKota?: string } = {}
): Promise<KepatuhanSekolah[]> {
  const whereSekolah: Prisma.SekolahWhereInput = {
    ...(filter.sekolahId ? { id: filter.sekolahId } : {}),
    ...(filter.provinsi ? { provinsi: filter.provinsi } : {}),
    ...(filter.kabupatenKota ? { kabupatenKota: filter.kabupatenKota } : {}),
  };
  const sekolahList = await prisma.sekolah.findMany({ where: whereSekolah, select: SEKOLAH_SELECT, orderBy: { namaSekolah: "asc" } });
  const ids = sekolahList.map((s) => s.id);
  if (!ids.length) return [];

  const periodeLalu = new Date(getMingguIni(sekarang).getTime() - 7 * HARI);
  const [distribusi, refleksi, pengingat] = await Promise.all([
    prisma.distribusi.findMany({
      where: { sekolahId: { in: ids }, waktuKirim: { gte: new Date(sekarang.getTime() - JENDELA_HARI * HARI) } },
      select: {
        id: true,
        sekolahId: true,
        status: true,
        waktuKirim: true,
        berangkatAt: true,
        menu: { select: { untukWaktu: true } },
      },
    }),
    prisma.refleksiMingguan.findMany({
      where: { sekolahId: { in: ids }, periodeMulai: periodeLalu },
      select: { sekolahId: true },
    }),
    prisma.pengingatKepatuhan.findMany({
      where: { sekolahId: { in: ids }, terkirimAt: { gte: new Date(sekarang.getTime() - (JENDELA_HARI + 7) * HARI) } },
      select: { jenis: true, refKey: true, level: true },
    }),
  ]);
  const sudahRefleksi = new Set(refleksi.map((r) => r.sekolahId));
  const levelTerkirim = new Map<string, number>();
  for (const p of pengingat) {
    const k = `${p.jenis}|${p.refKey}`;
    levelTerkirim.set(k, Math.max(levelTerkirim.get(k) ?? 0, p.level));
  }

  return sekolahList.map((s) => {
    const items: ItemKepatuhan[] = [];
    const konf = { lengkap: 0, belumDiisi: 0, terlambat: 0 };
    for (const d of distribusi.filter((x) => x.sekolahId === s.id)) {
      if (d.status !== "dikirim") {
        konf.lengkap++;
        continue;
      }
      const est = estimasiTiba({ waktuKirim: d.waktuKirim, berangkatAt: d.berangkatAt, untukWaktu: d.menu.untukWaktu }, s);
      const batas = est ? batasKonfirmasi(est) : null;
      const st = statusKepatuhan(false, batas, sekarang);
      if (st === "terlambat") konf.terlambat++;
      else konf.belumDiisi++;
      items.push({
        jenis: "konfirmasi",
        refKey: d.id,
        sekolahId: s.id,
        label: `Konfirmasi penerimaan ${d.menu.untukWaktu === "pagi" ? "makan pagi" : "makan siang"} ${
          d.waktuKirim?.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" }) ?? ""
        }`,
        batas: batas?.toISOString() ?? null,
        status: st,
        levelJatuhTempo: batas ? levelJatuhTempo(batas, sekarang) : 0,
        levelTerkirim: levelTerkirim.get(`konfirmasi|${d.id}`) ?? 0,
      });
    }

    const batasR = batasRefleksi(periodeLalu, s.zonaWaktu);
    const stR = statusKepatuhan(sudahRefleksi.has(s.id), batasR, sekarang);
    const refKeyR = `${s.id}|${periodeLalu.toISOString().slice(0, 10)}`;
    if (stR !== "lengkap") {
      items.push({
        jenis: "refleksi",
        refKey: refKeyR,
        sekolahId: s.id,
        label: `Refleksi mingguan ${formatPeriode(periodeLalu)}`,
        batas: batasR.toISOString(),
        status: stR,
        levelJatuhTempo: levelJatuhTempo(batasR, sekarang),
        levelTerkirim: levelTerkirim.get(`refleksi|${refKeyR}`) ?? 0,
      });
    }

    const status: StatusKepatuhan = items.some((i) => i.status === "terlambat")
      ? "terlambat"
      : items.length
        ? "belum_diisi"
        : "lengkap";
    return {
      sekolah: {
        id: s.id,
        namaSekolah: s.namaSekolah,
        kabupatenKota: s.kabupatenKota,
        provinsi: s.provinsi,
        adaKontakKepsek: !!(s.kepalaSekolahEmail || s.kepalaSekolahWa),
      },
      konfirmasi: konf,
      refleksi: { periode: formatPeriode(periodeLalu), status: stR, batas: batasR.toISOString() },
      status,
      items,
    };
  });
}

function teksBatas(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
}

async function kirimLevel(level: LevelPengingat, s: SekolahK, item: ItemKepatuhan, dinasIds: string[]) {
  const tautan = "/sekolah";
  const batas = `${teksBatas(item.batas)} WIB`;
  if (level === 1) {
    await kirimNotifikasi([s.userId], {
      judul: `Pengingat: ${item.label} belum diisi`,
      isi: `Batas pengisian ${batas} sudah lewat. Mohon segera diisi di portal sekolah.`,
      tautan,
    });
    return;
  }
  if (level === 2) {
    const ada = s.kepalaSekolahEmail || s.kepalaSekolahWa;
    if (ada) {
      kirimKeKontak(
        [{ nama: s.kepalaSekolahNama ?? `Kepala ${s.namaSekolah}`, email: s.kepalaSekolahEmail, noWa: s.kepalaSekolahWa }],
        {
          judul: `${s.namaSekolah}: ${item.label} terlambat > 24 jam`,
          isi: `Operator sekolah sudah diingatkan, tapi ${item.label.toLowerCase()} belum diisi (batas ${batas}). Mohon dibantu tindak lanjut.`,
          tautan,
        }
      );
    }
    // Kontak kepsek belum ada -> operator tetap diingatkan ulang (jejak level 2 tetap dicatat).
    await kirimNotifikasi([s.userId], {
      judul: `Pengingat kedua: ${item.label} terlambat > 24 jam`,
      isi: ada
        ? "Kepala sekolah juga sudah dikabari. Mohon segera diisi."
        : "Kontak kepala sekolah belum diisi di Profil Sekolah, jadi eskalasi ke kepala sekolah belum bisa dikirim.",
      tautan: "/sekolah",
    });
    return;
  }
  await kirimNotifikasi(dinasIds, {
    judul: `Eskalasi: ${s.namaSekolah} terlambat > 48 jam`,
    isi: `${item.label} belum diisi (batas ${batas}). Wilayah: ${s.kabupatenKota ?? "-"}.`,
    tautan: "/dinas",
  });
}

// Kirim semua pengingat yg jatuh tempo & belum pernah terkirim. Idempoten: baris
// PengingatKepatuhan (unik jenis+refKey+level) dibuat DULU; kalau sudah ada (P2002),
// level itu dilewati -- aman dipanggil berulang/bersamaan.
export async function jalankanPengingat(sekarang = new Date()) {
  const data = await hitungKepatuhan(sekarang);
  const sekolahMap = new Map(
    (await prisma.sekolah.findMany({ where: { id: { in: data.map((d) => d.sekolah.id) } }, select: SEKOLAH_SELECT })).map((s) => [
      s.id,
      s,
    ])
  );
  const dinasIds = (await prisma.user.findMany({ where: { role: { in: ["dinas", "admin"] } }, select: { id: true } })).map(
    (u) => u.id
  );
  const terkirim: { sekolah: string; item: string; level: number }[] = [];
  for (const d of data) {
    const s = sekolahMap.get(d.sekolah.id);
    if (!s) continue;
    for (const item of d.items) {
      if (item.status !== "terlambat") continue;
      for (const e of ESKALASI) {
        if (e.level > item.levelJatuhTempo || e.level <= item.levelTerkirim) continue;
        try {
          await prisma.pengingatKepatuhan.create({
            data: { jenis: item.jenis, sekolahId: s.id, refKey: item.refKey, level: e.level },
          });
        } catch (err) {
          if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") continue;
          throw err;
        }
        await kirimLevel(e.level, s, item, dinasIds);
        terkirim.push({ sekolah: s.namaSekolah, item: item.label, level: e.level });
      }
    }
  }
  return { diperiksa: data.length, terkirim };
}
