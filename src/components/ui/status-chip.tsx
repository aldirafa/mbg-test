"use client";

import {
  Badge,
  Body1,
  Button,
  Caption1,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Text,
  type BadgeProps,
} from "@fluentui/react-components";
import { QuestionCircleRegular } from "@fluentui/react-icons";
import { Expandable } from "@/components/ui/expandable";
import { KAMUS_STATUS, infoStatus, type DefinisiStatus, type JenisStatus } from "@/lib/status";

const WARNA: Record<DefinisiStatus["warna"], BadgeProps["color"]> = {
  informative: "informative",
  success: "success",
  danger: "danger",
  warning: "warning",
  subtle: "subtle",
};

// Badge status yg label & warnanya dari kamus status lintas peran (src/lib/status.ts),
// dgn tombol "?" yg menjelaskan arti, pemicu, & siapa yg mengubah status itu (UT Des 2026:
// "perlu penjelasan tentang jumlah status dan arti tiap status").
export function StatusChip({ jenis, status, penjelasan = true }: { jenis: JenisStatus; status: string; penjelasan?: boolean }) {
  const info = infoStatus(jenis, status);
  const badge = (
    <Badge appearance="tint" color={WARNA[info.warna]} shape="rounded">
      {info.label}
    </Badge>
  );
  if (!penjelasan || !info.definisi) return badge;
  return (
    <span className="inline-flex items-center gap-0.5">
      {badge}
      <Popover withArrow positioning="below">
        <PopoverTrigger disableButtonEnhancement>
          <Button
            appearance="transparent"
            size="small"
            icon={<QuestionCircleRegular />}
            aria-label={`Arti status ${info.label}`}
            className="min-w-0! px-0.5!"
          />
        </PopoverTrigger>
        <PopoverSurface className="max-w-xs">
          <DefinisiStatusBlok info={info} />
        </PopoverSurface>
      </Popover>
    </span>
  );
}

function DefinisiStatusBlok({ info }: { info: DefinisiStatus }) {
  return (
    <div className="flex flex-col gap-1">
      <Text weight="semibold">
        {info.label} <Caption1 className="text-fg3">({info.tahap === "proses" ? "status proses" : "status hasil"})</Caption1>
      </Text>
      <Body1 className="block!">{info.definisi}</Body1>
      <Caption1 className="block! text-fg3">Pemicu: {info.pemicu}</Caption1>
      <Caption1 className="block! text-fg3">Diubah oleh: {info.oleh}</Caption1>
    </div>
  );
}

// Daftar lengkap status satu jenis (dipakai di atas daftar distribusi/pengaduan).
export function KamusStatus({ jenis }: { jenis: JenisStatus }) {
  const k = KAMUS_STATUS[jenis];
  return (
    <Expandable summary={`Apa arti tiap status? (${Object.keys(k.status).length} status)`}>
      <div className="flex flex-col gap-2">
        <Caption1 className="text-fg3">Satuan: {k.satuan}.</Caption1>
        <ul className="flex flex-col gap-2">
          {Object.entries(k.status).map(([kode, info]) => (
            <li key={kode} className="rounded-fluent-m border border-stroke2 p-2">
              <DefinisiStatusBlok info={info} />
            </li>
          ))}
        </ul>
      </div>
    </Expandable>
  );
}
