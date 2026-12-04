"use client";

import { Badge, Caption1, Text } from "@fluentui/react-components";
import { InfoRegular, ShieldCheckmarkRegular } from "@fluentui/react-icons";
import { RingkasanGiziSiklus } from "@/components/gizi-siklus-summary";
import type { JenjangBgn } from "@/lib/bgn";

export type MenuItemOrtu = {
  id: string;
  namaMenu: string;
  siklus: number;
  energi: number;
  karbohidrat: number;
  lemak: number;
  proteinHewani: number;
  proteinNabati: number;
};

export type MenuOrtu = {
  untukWaktu: "pagi" | "siang" | null;
  // Jenjang sasaran menu (sekolah multi-jenjang); null = jenjang utama sekolah.
  jenjang?: JenjangBgn | null;
  nomorMenu: number | null;
  fotoUrl: string | null;
  deskripsi: string | null;
  items: MenuItemOrtu[];
  // Tema D: verifikasi ahli gizi & foto referensi bank menu
  terverifikasiAhliGizi?: boolean;
  bankMenu?: { nama: string; fotoUrl: string | null } | null;
};

// Nama komponen menu: dari item (model baru) atau dipecah dari deskripsi (menu lama).
export function namaKomponenMenu(menu: MenuOrtu): string[] {
  if (menu.items.length > 0) return menu.items.map((i) => i.namaMenu);
  return (menu.deskripsi ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function labelWaktuMakan(w: MenuOrtu["untukWaktu"]) {
  return w === "pagi" ? "Makan pagi" : w === "siang" ? "Makan siang" : null;
}

// Rincian menu buat orang tua: komponen, foto, & ringkasan gizi per siklus (UT Des 2026:
// "tampilkan komposisi dan informasi gizi per menu/hari ... jika informasi belum tersedia,
// tampilkan status belum diverifikasi"). Tema D: menu dari bank menu yg disetujui ahli gizi
// ditandai "terverifikasi"; foto aktual & foto referensi dibedakan.
export function MenuDetail({ menu, jenjang }: { menu: MenuOrtu; jenjang: JenjangBgn | null }) {
  const komponen = namaKomponenMenu(menu);
  return (
    <div className="flex flex-col gap-3">
      {komponen.length > 0 && (
        <ol className="flex list-decimal flex-col gap-0.5 pl-5">
          {komponen.map((k, i) => (
            <li key={`${k}-${i}`}>
              <Text>{k}</Text>
            </li>
          ))}
        </ol>
      )}
      {(menu.fotoUrl || menu.bankMenu?.fotoUrl) && (
        <figure className="flex flex-col gap-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={menu.fotoUrl ?? menu.bankMenu?.fotoUrl ?? ""}
            alt={`Foto menu: ${komponen.join(", ")}`}
            className="max-h-80 w-full rounded-fluent-m border border-stroke2 bg-bg3 object-contain"
          />
          <Caption1 className="text-fg3">
            {menu.fotoUrl ? "Foto makanan hari ini" : "Foto contoh dari bank menu (bukan foto hari ini)"}
          </Caption1>
        </figure>
      )}
      {menu.items.length > 0 ? (
        <>
          <RingkasanGiziSiklus items={menu.items} jenjang={menu.jenjang ?? jenjang} untukWaktu={menu.untukWaktu ?? ""} />
          {menu.terverifikasiAhliGizi ? (
            <Caption1 className="inline-flex items-start gap-1 text-success">
              <ShieldCheckmarkRegular className="mt-0.5 shrink-0" />
              Menu & nilai gizi sudah diverifikasi ahli gizi SPPG.
            </Caption1>
          ) : (
            <Caption1 className="inline-flex items-start gap-1 text-fg3">
              <InfoRegular className="mt-0.5 shrink-0" />
              Nilai gizi diisi oleh SPPG dan belum diverifikasi ahli gizi.
            </Caption1>
          )}
        </>
      ) : (
        <Badge appearance="tint" color="warning" shape="rounded" className="self-start">
          Informasi gizi belum tersedia
        </Badge>
      )}
    </div>
  );
}
