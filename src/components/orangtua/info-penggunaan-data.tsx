"use client";

import { Body1, Caption1, Text } from "@fluentui/react-components";
import { ShieldCheckmarkRegular } from "@fluentui/react-icons";
import { BATAS_PENGGUNAAN_DATA, INFO_PENGGUNAAN_DATA } from "@/lib/info-data-anak";

// Penjelasan tujuan & batas penggunaan data anak (UT Des 2026, pakar). Teks di
// src/lib/info-data-anak.ts.
export function InfoPenggunaanData() {
  return (
    <div className="flex flex-col gap-3 rounded-fluent-l border border-stroke2 bg-bg2 p-3 sm:p-4">
      <Text weight="semibold" className="inline-flex items-center gap-1.5">
        <ShieldCheckmarkRegular className="text-[18px] text-brand" /> Tentang data anak Anda
      </Text>
      <div className="grid gap-3 sm:grid-cols-2">
        {INFO_PENGGUNAAN_DATA.map((b) => (
          <div key={b.judul} className="flex flex-col gap-1">
            <Caption1 className="font-semibold text-fg2">{b.judul}</Caption1>
            <ul className="flex list-disc flex-col gap-0.5 pl-5">
              {b.poin.map((p) => (
                <li key={p}>
                  <Caption1 className="text-fg2">{p}</Caption1>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <Body1 className="text-fg2">{BATAS_PENGGUNAAN_DATA}</Body1>
    </div>
  );
}
