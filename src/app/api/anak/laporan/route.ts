import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { kirimNotifikasi } from "@/lib/notifikasi";
import { kirimAlertInsiden } from "@/lib/alert-insiden";
import { cariPengaduanDobel } from "@/lib/pengaduan-server";
import { formatNomorTiket, labelKategori, tentukanPenanggungJawab } from "@/lib/pengaduan";
import { KATEGORI_LAPORAN_ANAK } from "@/lib/suara-anak";

// Laporan masalah langsung dari anak (UT Des 2026, Tema C) -- jalur INSIDENTAL yg bisa
// dipakai kapan saja, terpisah dari penilaian rutin harian/mingguan (anak: "lebih
// terdorong mengisi ketika punya keluhan"; pakar: benda asing/kontaminasi jangan cuma
// jadi rating rasa). PUBLIK (NIS/NISN). Masuk ke sistem pengaduan yg sama: nomor tiket,
// penanggung jawab otomatis (insiden -> Dinas), notifikasi. Pelapor tampil sbg
// "Siswa (anonim)" -- identitas cuma utk role admin (lihat /api/dinas/pengaduan).
const bodySchema = z.object({
  nisNisn: z.string().trim().min(1),
  kategori: z.enum(KATEGORI_LAPORAN_ANAK.map((k) => k.value) as [string, ...string[]]),
  uraian: z.string().trim().min(3, "Ceritakan sedikit apa yang terjadi").max(1000),
});

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const { nisNisn, kategori, uraian } = parsed.data;
  const k = KATEGORI_LAPORAN_ANAK.find((x) => x.value === kategori)!;

  const siswa = await prisma.siswa.findUnique({
    where: { nisNisn },
    include: { sekolah: { select: { id: true, namaSekolah: true, sppgId: true } } },
  });
  if (!siswa) {
    return NextResponse.json(
      { error: "NIS/NISN gak ketemu. Coba cek lagi, atau tanya Bapak/Ibu guru." },
      { status: 404 }
    );
  }

  const isi = `${k.label}: ${uraian}`;
  const dobel = await cariPengaduanDobel({ siswaId: siswa.id, dariSiswa: true }, isi);
  if (dobel) {
    return NextResponse.json(
      { error: `Laporan yang sama sudah terkirim (${formatNomorTiket(dobel.nomor)}). Makasih ya!` },
      { status: 409 }
    );
  }

  // Distribusi terbaru sekolah sbg konteks (laporan biasanya soal makanan hari itu).
  const distribusi = await prisma.distribusi.findFirst({
    where: { sekolahId: siswa.sekolahId },
    orderBy: { waktuKirim: "desc" },
    select: { id: true },
  });

  const penanggungJawab = tentukanPenanggungJawab(k.jenis);
  const pengaduan = await prisma.pengaduan.create({
    data: {
      dariSiswa: true,
      siswaId: siswa.id,
      sppgId: siswa.sekolah.sppgId,
      distribusiId: distribusi?.id ?? null,
      isi,
      jenis: k.jenis,
      kategori: k.kategoriPengaduan,
      penanggungJawab,
    },
  });

  // Tema E: insiden -> alert "Laporan awal" ke Dinas, SPPG & kontak instansi (WA/email).
  if (k.jenis === "insiden") {
    await kirimAlertInsiden(pengaduan.id, "laporan_awal");
    return NextResponse.json({ ok: true, nomorTiket: formatNomorTiket(pengaduan.nomor), keDinas: true });
  }

  const penerima =
    penanggungJawab === "dinas"
      ? await prisma.user.findMany({ where: { role: { in: ["dinas", "admin"] } }, select: { id: true } })
      : await prisma.user.findMany({ where: { sppg: { id: siswa.sekolah.sppgId } }, select: { id: true } });
  await kirimNotifikasi(
    penerima.map((u) => u.id),
    {
      judul: `Laporan siswa ${formatNomorTiket(pengaduan.nomor)}`,
      isi: `${labelKategori(k.kategoriPengaduan)} · ${siswa.sekolah.namaSekolah}: ${uraian.slice(0, 200)}`,
      tautan: penanggungJawab === "dinas" ? "/dinas" : "/sppg",
    }
  );

  return NextResponse.json({ ok: true, nomorTiket: formatNomorTiket(pengaduan.nomor), keDinas: penanggungJawab === "dinas" });
}
