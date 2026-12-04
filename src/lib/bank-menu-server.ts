import type { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { parseMenuItemsField, type MenuItemInput } from "@/lib/menu-item-schema";
import { SEMUA_JENJANG, type Jenjang } from "@/lib/jenjang";
import { snapshotBankMenu, type StatusBankMenu } from "@/lib/bank-menu";

export const BANK_MENU_INCLUDE = {
  items: { orderBy: { siklus: "asc" } },
  riwayat: { orderBy: { createdAt: "desc" }, take: 20 },
  _count: { select: { menuHarian: true, rencana: true } },
} satisfies Prisma.BankMenuInclude;

export async function sppgSesi() {
  const session = await auth();
  if (!session?.user || session.user.role !== "sppg") return null;
  return prisma.sppg.findUnique({ where: { userId: session.user.id }, include: { sekolahList: true } });
}

export type FormBankMenu = {
  nama: string;
  jenjang: Jenjang | null;
  untukWaktu: "pagi" | "siang" | null;
  deskripsi: string | null;
  items: MenuItemInput[];
  foto: File | null;
};

export function bacaFormBankMenu(fd: FormData): { ok: true; data: FormBankMenu } | { ok: false; error: string } {
  const nama = String(fd.get("nama") || "").trim();
  const jenjangRaw = String(fd.get("jenjang") || "");
  const waktuRaw = String(fd.get("untukWaktu") || "");
  const deskripsi = String(fd.get("deskripsi") || "").trim();
  const items = parseMenuItemsField(fd.get("items"));
  const foto = fd.get("foto");
  if (nama.length < 3) return { ok: false, error: "Nama menu minimal 3 huruf" };
  if (nama.length > 120) return { ok: false, error: "Nama menu maksimal 120 huruf" };
  if (jenjangRaw && !SEMUA_JENJANG.includes(jenjangRaw as Jenjang)) return { ok: false, error: "Jenjang tidak valid" };
  if (waktuRaw && waktuRaw !== "pagi" && waktuRaw !== "siang") return { ok: false, error: "Waktu makan tidak valid" };
  if (!items) return { ok: false, error: "Minimal 1 item menu, dengan semua nilai gizi terisi angka valid" };
  return {
    ok: true,
    data: {
      nama,
      jenjang: (jenjangRaw || null) as Jenjang | null,
      untukWaktu: (waktuRaw || null) as "pagi" | "siang" | null,
      deskripsi: deskripsi ? deskripsi.slice(0, 500) : null,
      items,
      foto: foto instanceof File && foto.size > 0 ? foto : null,
    },
  };
}

export async function catatRiwayat(
  tx: Prisma.TransactionClient,
  bankMenuId: string,
  status: StatusBankMenu,
  olehNama: string,
  catatan: string | null = null
) {
  const m = await tx.bankMenu.findUniqueOrThrow({ where: { id: bankMenuId }, include: { items: true } });
  await tx.riwayatBankMenu.create({
    data: { bankMenuId, status, olehNama, catatan, snapshot: snapshotBankMenu(m) },
  });
}
