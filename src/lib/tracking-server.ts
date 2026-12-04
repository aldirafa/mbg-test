import type { Prisma } from "@prisma/client";
import { labelAlasanSubstitusi } from "@/lib/bank-menu";
import { susunTracking, type InfoPerubahanMenu, type TrackingDistribusi } from "@/lib/tracking";

// Field yg dibutuhkan buat menyusun tracking + info perubahan menu (Tema D).
export const DISTRIBUSI_TRACKING_SELECT = {
  status: true,
  waktuKirim: true,
  waktuTerima: true,
  disiapkanAt: true,
  dikemasAt: true,
  berangkatAt: true,
  dibagikanAt: true,
} satisfies Prisma.DistribusiSelect;

export const MENU_PERUBAHAN_SELECT = {
  substitusi: true,
  alasanSubstitusi: true,
  catatanSubstitusi: true,
  terverifikasiAhliGizi: true,
  bankMenu: { select: { nama: true, fotoUrl: true } },
  rencanaMenu: { select: { bankMenu: { select: { nama: true } } } },
} satisfies Prisma.MenuHarianSelect;

type MenuPerubahan = {
  substitusi: boolean;
  alasanSubstitusi: string | null;
  catatanSubstitusi: string | null;
  bankMenu: { nama: string } | null;
  rencanaMenu: { bankMenu: { nama: string } } | null;
  items?: { namaMenu: string }[];
};

export function infoPerubahanMenu(menu: MenuPerubahan): InfoPerubahanMenu | null {
  if (!menu.substitusi || !menu.rencanaMenu) return null;
  return {
    rencana: menu.rencanaMenu.bankMenu.nama,
    aktual: menu.items?.length ? menu.items.map((i) => i.namaMenu).join(", ") : (menu.bankMenu?.nama ?? "-"),
    alasan: labelAlasanSubstitusi(menu.alasanSubstitusi),
    catatan: menu.catatanSubstitusi,
  };
}

export function trackingDistribusi(
  d: Parameters<typeof susunTracking>[0],
  menu: MenuPerubahan
): TrackingDistribusi {
  return susunTracking(d, infoPerubahanMenu(menu));
}
