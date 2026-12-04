"use client";

import { type ReactNode } from "react";
import { Badge, Button, Caption1, Field, Input, Subtitle2, Tooltip } from "@fluentui/react-components";
import { AddRegular, DeleteRegular, LeafOneRegular } from "@fluentui/react-icons";
import { Select } from "@/components/ui/select";
import { CreatableCombobox } from "@/components/ui/combobox";
import { LabeledCheckbox } from "@/components/ui/checkbox";
import { OPSI_MENU_ITEM } from "@/lib/menu-item-opsi";
import { SUMBER_GIZI_OPSI, type SumberGizi } from "@/lib/sumber-gizi";

// Editor item menu (nama + nilai gizi per item) -- dipakai form unggah menu harian &
// form bank menu (Tema D). Dipindah dari sppg-dashboard.tsx.

export type MenuItemData = {
  id: string;
  siklus: number;
  namaMenu: string;
  sumber: SumberGizi | null;
  energi: number;
  karbohidrat: number;
  lemak: number;
  proteinHewani: number;
  proteinNabati: number;
  pakaiPanganLokal: boolean;
  panganLokalRincian: string | null;
};

// --- Form item menu (state lokal, semua nilai numerik disimpan sbg string) ---------

export type NutrisiKey = "energi" | "karbohidrat" | "lemak" | "proteinHewani" | "proteinNabati";

export type ItemForm = {
  key: string;
  siklus: string;
  namaMenu: string;
  sumber: SumberGizi | "";
  energi: string;
  karbohidrat: string;
  lemak: string;
  proteinHewani: string;
  proteinNabati: string;
  pakaiPanganLokal: boolean;
  panganLokalRincian: string;
};

function buatKey() {
  return Math.random().toString(36).slice(2);
}

export function itemKosong(siklus = "1"): ItemForm {
  return {
    key: buatKey(),
    siklus,
    namaMenu: "",
    sumber: "",
    energi: "",
    karbohidrat: "",
    lemak: "",
    proteinHewani: "",
    proteinNabati: "",
    pakaiPanganLokal: false,
    panganLokalRincian: "",
  };
}

export function itemFormDariData(items: MenuItemData[]): ItemForm[] {
  if (items.length === 0) return [itemKosong()];
  return items.map((it) => ({
    key: buatKey(),
    siklus: String(it.siklus),
    namaMenu: it.namaMenu,
    sumber: it.sumber ?? "",
    energi: String(it.energi),
    karbohidrat: String(it.karbohidrat),
    lemak: String(it.lemak),
    proteinHewani: String(it.proteinHewani),
    proteinNabati: String(it.proteinNabati),
    pakaiPanganLokal: it.pakaiPanganLokal,
    panganLokalRincian: it.panganLokalRincian ?? "",
  }));
}


export function itemsKeJson(items: ItemForm[]): string {
  return JSON.stringify(
    items.map((it) => ({
      siklus: Number(it.siklus),
      namaMenu: it.namaMenu.trim(),
      sumber: it.sumber,
      energi: Number(it.energi),
      karbohidrat: Number(it.karbohidrat),
      lemak: Number(it.lemak),
      proteinHewani: Number(it.proteinHewani),
      proteinNabati: Number(it.proteinNabati),
      pakaiPanganLokal: it.pakaiPanganLokal,
      panganLokalRincian: it.panganLokalRincian.trim() || null,
    }))
  );
}

// Judul kelompok field di dalam form.
export function GrupForm({ judul, deskripsi, children }: { judul: string; deskripsi?: ReactNode; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 flex flex-col">
        <Subtitle2>{judul}</Subtitle2>
        {deskripsi && <Caption1 className="text-fg3">{deskripsi}</Caption1>}
      </legend>
      {children}
    </fieldset>
  );
}

// --- Editor baris item menu ---------------------------------------------------------

export const NUTRISI: [NutrisiKey, string, string][] = [
  ["energi", "Energi", "kkal"],
  ["karbohidrat", "Karbohidrat", "g"],
  ["lemak", "Lemak", "g"],
  ["proteinHewani", "Protein hewani", "g"],
  ["proteinNabati", "Protein nabati", "g"],
];

export function ItemEditor({
  items,
  onChange,
}: {
  items: ItemForm[];
  onChange: (items: ItemForm[]) => void;
}) {
  function update(key: string, patch: Partial<ItemForm>) {
    onChange(items.map((it) => (it.key === key ? { ...it, ...patch } : it)));
  }
  function remove(key: string) {
    if (items.length <= 1) return;
    onChange(items.filter((it) => it.key !== key));
  }
  function tambah() {
    const siklusTerakhir = items[items.length - 1]?.siklus || "1";
    onChange([...items, itemKosong(siklusTerakhir)]);
  }

  return (
    <div className="flex flex-col gap-3">
      {items.map((item, idx) => (
        <div key={item.key} className="flex flex-col gap-3 rounded-fluent-l border border-stroke2 bg-bg2 p-3 mbg-rise">
          <div className="flex items-center justify-between">
            <Badge appearance="filled" color="brand" shape="rounded">
              Item #{idx + 1}
            </Badge>
            {items.length > 1 && (
              <Tooltip content="Hapus item" relationship="label">
                <Button appearance="subtle" size="small" icon={<DeleteRegular />} onClick={() => remove(item.key)} />
              </Tooltip>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[110px_1fr_1fr]">
            <Field label="Siklus" required>
              <Input
                type="number"
                min={1}
                required
                value={item.siklus}
                onChange={(_, d) => update(item.key, { siklus: d.value })}
              />
            </Field>
            <Field label="Nama menu" required>
              <CreatableCombobox
                value={item.namaMenu}
                onChange={(v) => update(item.key, { namaMenu: v })}
                options={OPSI_MENU_ITEM}
                placeholder="Ketik atau pilih..."
                aria-label="Nama menu"
              />
            </Field>
            <Field label="Sumber">
              <Select
                value={item.sumber || null}
                onChange={(v) => update(item.key, { sumber: v })}
                options={SUMBER_GIZI_OPSI}
                placeholder="Item ini sumber apa?"
                aria-label="Sumber"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {NUTRISI.map(([key, label, unit]) => (
              <Field key={key} label={label} required>
                <Input
                  type="number"
                  step="any"
                  min={0}
                  required
                  value={item[key]}
                  onChange={(_, d) => update(item.key, { [key]: d.value } as Partial<ItemForm>)}
                  contentAfter={<Caption1 className="text-fg3">{unit}</Caption1>}
                />
              </Field>
            ))}
          </div>

          <LabeledCheckbox
            checked={item.pakaiPanganLokal}
            onChange={(v) => update(item.key, { pakaiPanganLokal: v })}
            label="Pakai pangan lokal"
          />
          {item.pakaiPanganLokal && (
            <Input
              value={item.panganLokalRincian}
              onChange={(_, d) => update(item.key, { panganLokalRincian: d.value })}
              placeholder="Rincian pangan lokal (mis. beras dari petani setempat)"
              contentBefore={<LeafOneRegular />}
              aria-label="Rincian pangan lokal"
            />
          )}
        </div>
      ))}

      <Button appearance="outline" icon={<AddRegular />} onClick={tambah}>
        Tambah item menu
      </Button>
    </div>
  );
}

