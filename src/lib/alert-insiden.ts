import { prisma } from "@/lib/prisma";
import { kirimKeKontak, kirimNotifikasi, type KontakEksternal } from "@/lib/notifikasi";
import { formatNomorTiket, labelKategori } from "@/lib/pengaduan";
import { LABEL_KEPARAHAN, type TahapAlert } from "@/lib/insiden";

// Alert insiden keamanan pangan (UT Des 2026, Tema E). Jawaban tim:
//  - Penerima: SPPG, Puskesmas, Dinas Kesehatan, Dinas Pendidikan, BGN -- lewat WA & email.
//  - "Laporan awal" langsung memicu alert; "Terkonfirmasi" setelah diverifikasi pihak
//    berwenang (Dinas) -> alert kedua dgn tingkat keparahan.
// Isi alert: sekolah & lokasi, waktu, jenis insiden, jumlah terdampak, status verifikasi,
// dan siapa yg harus menindaklanjuti. Penerima instansi = KontakInstansi aktif yg
// wilayahnya kosong (semua) atau sama dgn kabupaten/kota sekolah.

export { LABEL_TAHAP_INSIDEN, LABEL_KEPARAHAN, LABEL_INSTANSI, tahapInsiden, type TahapAlert } from "@/lib/insiden";

function samaWilayah(a: string | null | undefined, b: string | null | undefined) {
  return !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
}

export async function kirimAlertInsiden(pengaduanId: string, tahap: TahapAlert) {
  const SEKOLAH = { select: { namaSekolah: true, alamat: true, kabupatenKota: true, provinsi: true } } as const;
  const raw = await prisma.pengaduan.findUnique({
    where: { id: pengaduanId },
    include: {
      sekolah: SEKOLAH,
      distribusi: { select: { sekolah: SEKOLAH } },
      siswa: { select: { sekolah: SEKOLAH } },
      orangtua: { select: { siswa: { select: { sekolah: SEKOLAH }, take: 1 } } },
      sppg: { select: { id: true, namaSppg: true, kontak: true, userId: true } },
    },
  });
  if (!raw || raw.jenis !== "insiden") return null;
  // Pengaduan ortu/anak gak menyimpan sekolahId -> turunkan dari distribusi/anak.
  const p = {
    ...raw,
    sekolah:
      raw.sekolah ?? raw.distribusi?.sekolah ?? raw.siswa?.sekolah ?? raw.orangtua?.siswa[0]?.sekolah ?? null,
  };

  const wilayah = p.sekolah?.kabupatenKota ?? null;
  const lokasi = p.sekolah
    ? [p.sekolah.namaSekolah, p.sekolah.alamat, p.sekolah.kabupatenKota, p.sekolah.provinsi].filter(Boolean).join(", ")
    : "Sekolah tidak tercatat";
  const waktu = p.createdAt.toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
  const status =
    tahap === "terkonfirmasi"
      ? `Terkonfirmasi${p.tingkatKeparahan ? ` (keparahan: ${LABEL_KEPARAHAN[p.tingkatKeparahan]})` : ""}`
      : "Laporan awal (belum diverifikasi)";
  const tindakLanjut =
    tahap === "terkonfirmasi"
      ? "SPPG menindaklanjuti dapur & menu; Puskesmas/Dinkes memantau kesehatan anak; Dinas memantau penyelesaian."
      : "Dinas memverifikasi laporan; SPPG menghentikan sementara menu terkait bila perlu; Puskesmas siaga.";

  const judul = `${tahap === "terkonfirmasi" ? "INSIDEN TERKONFIRMASI" : "ALERT INSIDEN"} ${formatNomorTiket(p.nomor)} · ${p.sekolah?.namaSekolah ?? "-"}`;
  const isi = [
    `Lokasi: ${lokasi}`,
    `Waktu laporan: ${waktu} WIB`,
    `Jenis: ${labelKategori(p.kategori) ?? "Insiden keamanan pangan"}`,
    `Jumlah terdampak: ${p.jumlahTerdampak ?? "belum diketahui"}`,
    `Status: ${status}`,
    `Tindak lanjut: ${tindakLanjut}`,
    `Uraian: ${p.isi.slice(0, 300)}`,
  ].join("\n");

  // 1) Akun aplikasi: Dinas/Admin + SPPG terkait (in-app + email bila aktif).
  const dinas = await prisma.user.findMany({ where: { role: { in: ["dinas", "admin"] } }, select: { id: true } });
  await kirimNotifikasi([...dinas.map((u) => u.id), ...(p.sppg ? [p.sppg.userId] : [])], {
    judul,
    isi,
    tautan: "/dinas",
  });

  // 2) Kontak eksternal: WA kontak SPPG + daftar kontak instansi wilayahnya.
  const instansi = await prisma.kontakInstansi.findMany({ where: { aktif: true }, orderBy: { instansi: "asc" } });
  const relevan = instansi.filter((k) => !k.kabupatenKota || samaWilayah(k.kabupatenKota, wilayah));
  const kontak: (KontakEksternal & { instansi: string })[] = [
    ...(p.sppg?.kontak ? [{ nama: p.sppg.namaSppg, noWa: p.sppg.kontak, instansi: "sppg" }] : []),
    ...relevan.map((k) => ({ nama: k.nama, email: k.email, noWa: k.noWa, instansi: k.instansi })),
  ];
  const hasil = kirimKeKontak(kontak, { judul, isi, tautan: "/dinas" });

  const penerima = [
    { nama: "Dinas (akun aplikasi)", instansi: "dinas", kanal: ["in-app"] },
    ...(p.sppg ? [{ nama: `${p.sppg.namaSppg} (akun aplikasi)`, instansi: "sppg", kanal: ["in-app"] }] : []),
    ...kontak.map((k, i) => ({
      nama: k.nama,
      instansi: k.instansi,
      email: k.email ?? null,
      noWa: k.noWa ?? null,
      kanal: hasil[i].kanal,
    })),
  ];
  return prisma.alertInsiden.create({ data: { pengaduanId: p.id, tahap, penerima } });
}
