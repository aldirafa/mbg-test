import type { Prisma, Sekolah } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { jenjangTerdaftar, type Jenjang } from "@/lib/jenjang";
import { uploadPhoto } from "@/lib/storage";
import { parseMenuItemsField, type MenuItemInput } from "@/lib/menu-item-schema";
import { normalisasiZona } from "@/lib/ketepatan-waktu";
import { isoKeTanggalJam, TZ_TIMEZONE } from "@/lib/waktu";
import { OPSI_ALASAN_SUBSTITUSI, sidikItem, snapshotBankMenu } from "@/lib/bank-menu";

// Validasi & pemetaan form unggah menu harian -- dipakai POST /api/sppg/menu & PATCH
// /api/sppg/menu/[id]. Tema D (UT Des 2026):
//  - Menu dipilih dari bank menu yg DISETUJUI ahli gizi (item & foto referensi diambil
//    dari bank, menu ditandai "terverifikasi ahli gizi").
//  - Menu di luar bank tetap boleh dikirim, tapi otomatis jadi usulan bank menu
//    (Menunggu verifikasi) & ditandai "belum diverifikasi" ke ortu/sekolah.
//  - Dibandingkan dgn rencana bulanan tgl & waktu makan yg sama: beda = substitusi,
//    WAJIB alasan.

type SppgForm = {
  id: string;
  namaSppg: string;
  zonaWaktu: string;
  sekolahList: Sekolah[];
};

export type GagalForm = { ok: false; status: number; error: string; kode?: string };

export type DataMenuHarian = {
  sekolah: Sekolah;
  untukWaktu: "pagi" | "siang";
  porsiUmum: number;
  porsiKhusus: number;
  nomorMenu: number;
  jenjang: Jenjang;
  waktuKirim: Date;
  tanggal: Date;
  items: MenuItemInput[];
  fotoBaru: File | null;
  fotoReferensi: string | null;
  bankMenuId: string | null;
  usulanBaru: boolean;
  terverifikasiAhliGizi: boolean;
  rencanaMenuId: string | null;
  substitusi: boolean;
  alasanSubstitusi: string | null;
  catatanSubstitusi: string | null;
};

const ALASAN_VALID = new Set<string>(OPSI_ALASAN_SUBSTITUSI.map((o) => o.value));

// Tanggal lokal (zona SPPG) dari waktu kirim -> disimpan sbg @db.Date (00:00 UTC).
export function tanggalLokal(waktu: Date, zona: string): Date {
  const { tanggal } = isoKeTanggalJam(waktu.toISOString(), TZ_TIMEZONE[normalisasiZona(zona)]);
  return new Date(`${tanggal}T00:00:00.000Z`);
}

export async function cariRencana(sppgId: string, tanggal: Date, untukWaktu: "pagi" | "siang", jenjang: Jenjang) {
  const kandidat = await prisma.rencanaMenu.findMany({
    where: { sppgId, tanggal, untukWaktu, OR: [{ jenjang }, { jenjang: null }] },
    include: { bankMenu: { include: { items: true } } },
  });
  // Rencana khusus jenjang menang atas rencana umum.
  return kandidat.find((r) => r.jenjang === jenjang) ?? kandidat.find((r) => r.jenjang === null) ?? null;
}

export async function bacaFormMenuHarian(
  formData: FormData,
  sppg: SppgForm
): Promise<{ ok: true; data: DataMenuHarian } | GagalForm> {
  const sekolahId = String(formData.get("sekolahId") || "");
  const untukWaktu = String(formData.get("untukWaktu") || "");
  const porsiUmum = Number(formData.get("porsiUmum"));
  const porsiKhusus = Number(formData.get("porsiKhusus"));
  const nomorMenu = Number(formData.get("nomorMenu"));
  const jenjangRaw = String(formData.get("jenjang") || "");
  const waktuKirimRaw = String(formData.get("waktuKirim") || "");
  const bankMenuIdRaw = String(formData.get("bankMenuId") || "");
  const alasanRaw = String(formData.get("alasanSubstitusi") || "");
  const catatanRaw = String(formData.get("catatanSubstitusi") || "").trim();
  const foto = formData.get("foto");

  const sekolah = sppg.sekolahList.find((s) => s.id === sekolahId);
  if (!sekolah) return { ok: false, status: 400, error: "Sekolah tujuan tidak valid / tidak dilayani SPPG ini" };
  if (untukWaktu !== "pagi" && untukWaktu !== "siang") {
    return { ok: false, status: 400, error: "Untuk waktu makan wajib diisi (Pagi/Siang)" };
  }
  if (
    !Number.isFinite(porsiUmum) ||
    porsiUmum < 0 ||
    !Number.isFinite(porsiKhusus) ||
    porsiKhusus < 0 ||
    porsiUmum + porsiKhusus <= 0
  ) {
    return { ok: false, status: 400, error: "Porsi umum & porsi khusus wajib diisi dengan angka valid (total > 0)" };
  }
  const terdaftar = jenjangTerdaftar(sekolah);
  const jenjang = jenjangRaw ? (jenjangRaw as Jenjang) : sekolah.jenjang;
  if (!terdaftar.includes(jenjang)) {
    return {
      ok: false,
      status: 400,
      error: `Jenjang ${jenjangRaw} tidak terdaftar di ${sekolah.namaSekolah} (terdaftar: ${terdaftar.join(", ")})`,
    };
  }
  if (!Number.isFinite(nomorMenu) || nomorMenu <= 0) return { ok: false, status: 400, error: "Nomor menu wajib diisi" };
  const waktuKirim = new Date(waktuKirimRaw);
  if (Number.isNaN(waktuKirim.getTime())) {
    return { ok: false, status: 400, error: "Waktu kirim wajib diisi dengan tanggal/jam yang valid" };
  }
  const tanggal = tanggalLokal(waktuKirim, sppg.zonaWaktu);

  // Item: dari bank menu (disetujui) atau dari form (usulan baru).
  let items: MenuItemInput[] | null;
  let bankMenuId: string | null = null;
  let fotoReferensi: string | null = null;
  let terverifikasiAhliGizi = false;
  if (bankMenuIdRaw) {
    const bank = await prisma.bankMenu.findFirst({
      where: { id: bankMenuIdRaw, sppgId: sppg.id },
      include: { items: { orderBy: { siklus: "asc" } } },
    });
    if (!bank) return { ok: false, status: 400, error: "Bank menu tidak ditemukan" };
    if (bank.status !== "disetujui") {
      return { ok: false, status: 400, error: "Bank menu ini belum disetujui ahli gizi, jadi belum bisa dipakai" };
    }
    items = bank.items.map((it) => ({
      siklus: it.siklus,
      namaMenu: it.namaMenu,
      sumber: (it.sumber ?? "energi") as MenuItemInput["sumber"],
      energi: it.energi,
      karbohidrat: it.karbohidrat,
      lemak: it.lemak,
      proteinHewani: it.proteinHewani,
      proteinNabati: it.proteinNabati,
      pakaiPanganLokal: it.pakaiPanganLokal,
      panganLokalRincian: it.panganLokalRincian,
    }));
    bankMenuId = bank.id;
    fotoReferensi = bank.fotoUrl;
    terverifikasiAhliGizi = true;
  } else {
    items = parseMenuItemsField(formData.get("items"));
    if (!items) {
      return { ok: false, status: 400, error: "Minimal 1 item menu, dengan semua nilai gizi terisi angka valid" };
    }
  }
  if (!items.length) return { ok: false, status: 400, error: "Bank menu ini belum punya item" };

  // Bandingkan dgn rencana.
  const rencana = await cariRencana(sppg.id, tanggal, untukWaktu, jenjang);
  const substitusi =
    !!rencana &&
    rencana.bankMenuId !== bankMenuId &&
    sidikItem(rencana.bankMenu.items) !== sidikItem(items);
  let alasanSubstitusi: string | null = null;
  let catatanSubstitusi: string | null = null;
  if (substitusi) {
    if (!ALASAN_VALID.has(alasanRaw)) {
      return {
        ok: false,
        status: 400,
        kode: "ALASAN_SUBSTITUSI_WAJIB",
        error: `Menu berbeda dari rencana (${rencana!.bankMenu.nama}). Pilih alasan substitusi.`,
      };
    }
    if (alasanRaw === "lainnya" && !catatanRaw) {
      return { ok: false, status: 400, error: "Alasan substitusi \"Lainnya\" wajib diberi keterangan" };
    }
    alasanSubstitusi = alasanRaw;
    catatanSubstitusi = catatanRaw ? catatanRaw.slice(0, 300) : null;
  }

  return {
    ok: true,
    data: {
      sekolah,
      untukWaktu,
      porsiUmum,
      porsiKhusus,
      nomorMenu,
      jenjang,
      waktuKirim,
      tanggal,
      items,
      fotoBaru: foto instanceof File && foto.size > 0 ? foto : null,
      fotoReferensi,
      bankMenuId,
      usulanBaru: !bankMenuId,
      terverifikasiAhliGizi,
      rencanaMenuId: rencana?.id ?? null,
      substitusi,
      alasanSubstitusi,
      catatanSubstitusi,
    },
  };
}

// Menu di luar bank -> dicatat sbg usulan bank menu (Menunggu verifikasi). Dipanggil
// setelah foto harian (kalau ada) terunggah, supaya bisa jadi foto referensinya.
export async function buatUsulanBankMenu(
  tx: Prisma.TransactionClient,
  sppg: SppgForm,
  data: DataMenuHarian,
  fotoUrl: string | null
): Promise<string> {
  const nama = data.items.map((i) => i.namaMenu).join(", ").slice(0, 120);
  const dibuat = await tx.bankMenu.create({
    data: {
      sppgId: sppg.id,
      nama,
      jenjang: data.jenjang,
      untukWaktu: data.untukWaktu,
      deskripsi: "Diusulkan otomatis dari unggah menu harian (di luar bank menu).",
      fotoUrl,
      status: "menunggu_verifikasi",
      items: { create: data.items.map((it) => ({ ...it, panganLokalRincian: it.panganLokalRincian ?? null })) },
    },
    include: { items: true },
  });
  await tx.riwayatBankMenu.create({
    data: {
      bankMenuId: dibuat.id,
      status: "menunggu_verifikasi",
      catatan: "Usulan otomatis dari unggah menu harian",
      olehNama: sppg.namaSppg,
      snapshot: snapshotBankMenu(dibuat),
    },
  });
  return dibuat.id;
}

// Foto AKTUAL harian bersifat opsional (jawaban tim). Foto referensi tetap di bank menu
// (ditampilkan terpisah, berlabel "foto referensi") -- jangan dicampur ke fotoUrl harian.
export async function unggahFotoMenu(data: DataMenuHarian, fotoLama: string | null) {
  if (data.fotoBaru) return uploadPhoto(data.fotoBaru, "menu-harian");
  return fotoLama;
}

// Include standar menu harian di respons SPPG (bank & rencana utk label substitusi).
export const MENU_INCLUDE = {
  distribusi: { include: { sekolah: true } },
  items: true,
  bankMenu: { select: { id: true, nama: true, fotoUrl: true, status: true } },
  rencanaMenu: { select: { id: true, bankMenu: { select: { id: true, nama: true } } } },
} as const;
