"use client";

import { Caption1, Field, Text, Textarea } from "@fluentui/react-components";
import { LabeledCheckbox } from "@/components/ui/checkbox";
import {
  KATEGORI_ALERGI,
  KATEGORI_DISABILITAS,
  LABEL_JENIS_KONDISI,
  type JenisKondisiMakanan,
} from "@/lib/kebutuhan-khusus";

export type KebutuhanKhususDraft = { alergi: string[]; disabilitas: string[]; lainnya: string };

export const KEBUTUHAN_KHUSUS_KOSONG: KebutuhanKhususDraft = { alergi: [], disabilitas: [], lainnya: "" };

function toggle(arr: string[], kode: string, on: boolean) {
  return on ? [...new Set([...arr, kode])] : arr.filter((k) => k !== kode);
}

const URUTAN_JENIS: JenisKondisiMakanan[] = ["alergi", "intoleransi", "pantangan"];

// Checklist alergi/intoleransi/pantangan + disabilitas per anak, diisi orang tua (UT Des
// 2026: "daftar kategori alergi/pantangan yang cukup luas, pilihan lainnya dengan isian,
// serta pembedaan alergi, intoleransi, dan pantangan"). Dipakai di formulir persetujuan
// (sekali di awal) & tab Profil Anak (ubah bila ada perubahan).
export function KebutuhanKhususPicker({
  value,
  onChange,
  disabled,
}: {
  value: KebutuhanKhususDraft;
  onChange: (next: KebutuhanKhususDraft) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      {URUTAN_JENIS.map((jenis) => {
        const opsi = KATEGORI_ALERGI.filter((k) => k.jenis === jenis);
        if (opsi.length === 0) return null;
        return (
          <fieldset key={jenis} className="flex flex-col gap-1">
            <legend className="mb-1">
              <Text weight="semibold" className="block!">
                {LABEL_JENIS_KONDISI[jenis].label}
              </Text>
              <Caption1 className="block! text-fg3">{LABEL_JENIS_KONDISI[jenis].deskripsi}</Caption1>
            </legend>
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              {opsi.map((k) => (
                <LabeledCheckbox
                  key={k.kode}
                  label={k.label}
                  checked={value.alergi.includes(k.kode)}
                  disabled={disabled}
                  onChange={(on) => onChange({ ...value, alergi: toggle(value.alergi, k.kode, on) })}
                />
              ))}
            </div>
          </fieldset>
        );
      })}

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1">
          <Text weight="semibold" className="block!">
            Kebutuhan khusus / disabilitas
          </Text>
          <Caption1 className="block! text-fg3">
            Hanya terlihat sebagai jumlah oleh sekolah &amp; SPPG, untuk menyiapkan penyajian yang sesuai.
          </Caption1>
        </legend>
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          {KATEGORI_DISABILITAS.map((k) => (
            <LabeledCheckbox
              key={k.kode}
              label={k.label}
              description={k.deskripsi}
              checked={value.disabilitas.includes(k.kode)}
              disabled={disabled}
              onChange={(on) => onChange({ ...value, disabilitas: toggle(value.disabilitas, k.kode, on) })}
            />
          ))}
        </div>
      </fieldset>

      <Field label="Lainnya (alergi, pantangan, atau kondisi yang tidak ada di daftar)">
        <Textarea
          resize="vertical"
          rows={2}
          value={value.lainnya}
          disabled={disabled}
          onChange={(_, d) => onChange({ ...value, lainnya: d.value })}
          placeholder="Contoh: alergi udang rebon, tidak boleh makanan pedas"
        />
      </Field>
    </div>
  );
}

export function ringkasKebutuhanKhusus(kk: { alergi: string[]; disabilitas: string[]; lainnya: string | null } | null) {
  if (!kk) return [];
  return [
    ...kk.alergi.map((k) => KATEGORI_ALERGI.find((x) => x.kode === k)?.label ?? k),
    ...kk.disabilitas.map((k) => KATEGORI_DISABILITAS.find((x) => x.kode === k)?.label ?? k),
    ...(kk.lainnya ? [kk.lainnya] : []),
  ];
}
