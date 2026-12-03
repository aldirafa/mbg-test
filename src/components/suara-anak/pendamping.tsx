"use client";

import { Caption1, Text } from "@fluentui/react-components";
import { PeopleRegular } from "@fluentui/react-icons";
import { LabeledCheckbox } from "@/components/ui/checkbox";
import { PANDUAN_PENDAMPING, PERNYATAAN_PENDAMPING } from "@/lib/suara-anak";

// Panduan singkat utk guru/orang tua yg membantu anak mengisi (UT Des 2026, pakar: jangan
// mengarahkan pilihan; jawaban dibantu ditandai). Wajib dicentang sebelum lanjut.
export function PanduanPendamping({ setuju, onSetuju }: { setuju: boolean; onSetuju: (v: boolean) => void }) {
  return (
    <div className="flex flex-col gap-2 rounded-fluent-l border border-warning-stroke bg-warning-bg p-3">
      <Text weight="semibold" className="inline-flex items-center gap-1.5">
        <PeopleRegular /> Panduan untuk pendamping
      </Text>
      <ul className="flex list-disc flex-col gap-0.5 pl-5">
        {PANDUAN_PENDAMPING.map((p) => (
          <li key={p}>
            <Caption1 className="text-fg2">{p}</Caption1>
          </li>
        ))}
      </ul>
      <LabeledCheckbox checked={setuju} onChange={onSetuju} label={PERNYATAAN_PENDAMPING} />
    </div>
  );
}
