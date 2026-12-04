"use client";

import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Caption1,
  Divider,
  Skeleton,
  SkeletonItem,
  Subtitle2,
  Text,
} from "@fluentui/react-components";
import { BuildingFactoryRegular, KeyResetRegular } from "@fluentui/react-icons";
import { Select } from "@/components/ui/select";
import { useAppToast } from "@/components/ui/toast";
import { TZ_OPSI } from "@/lib/waktu";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import {
  EditableRows,
  type EditableColumn,
} from "@/components/ui/editable-rows";

type SppgRow = {
  id: string;
  namaSppg: string;
  provinsi: string | null;
  kabupatenKota: string | null;
  zonaWaktu: string;
  namaAhliGizi: string | null;
  pinDiatur: boolean;
};
type Key = "provinsi" | "kabupatenKota";

const COLUMNS: EditableColumn<Key>[] = [
  { key: "provinsi", label: "Provinsi" },
  { key: "kabupatenKota", label: "Kabupaten/Kota" },
];

// Mount = panel dibuka -> lazy-fetch.
function SppgProfilContent() {
  const [list, setList] = useState<SppgRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Record<string, Record<Key, string>>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const toast = useAppToast();

  useEffect(() => {
    fetch("/api/dinas/sppg")
      .then((r) => r.json())
      .then((d) => {
        setList(d.sppgList ?? []);
        const nextDraft: Record<string, Record<Key, string>> = {};
        for (const s of d.sppgList ?? []) {
          nextDraft[s.id] = {
            provinsi: s.provinsi ?? "",
            kabupatenKota: s.kabupatenKota ?? "",
          };
        }
        setDraft(nextDraft);
      })
      .finally(() => setLoading(false));
  }, []);

  async function simpan(id: string) {
    setBusyId(id);
    setSavedId(null);
    const res = await fetch(`/api/dinas/sppg/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provinsi: draft[id]?.provinsi ?? "",
        kabupatenKota: draft[id]?.kabupatenKota ?? "",
      }),
    });
    if (res.ok) setSavedId(id);
    setBusyId(null);
  }

  // Tema D: zona waktu SPPG diatur Dinas (dikunci di form unggah menu SPPG).
  async function ubahZona(id: string, zonaWaktu: string) {
    setBusyId(id);
    const res = await fetch(`/api/dinas/sppg/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ zonaWaktu }),
    });
    setBusyId(null);
    if (!res.ok) {
      toast("Gagal mengubah zona waktu", { intent: "error" });
      return;
    }
    setList((l) => l.map((s) => (s.id === id ? { ...s, zonaWaktu } : s)));
    toast("Zona waktu tersimpan", { intent: "success" });
  }

  async function resetPin(s: SppgRow) {
    if (
      !window.confirm(
        `Reset PIN Mode Ahli Gizi ${s.namaSppg}? SPPG perlu mengatur PIN baru.`,
      )
    )
      return;
    setBusyId(s.id);
    const res = await fetch(`/api/dinas/sppg/${s.id}/reset-pin`, {
      method: "POST",
    });
    setBusyId(null);
    if (!res.ok) {
      toast("Gagal reset PIN", { intent: "error" });
      return;
    }
    setList((l) =>
      l.map((x) => (x.id === s.id ? { ...x, pinDiatur: false } : x)),
    );
    toast("PIN ahli gizi direset", { intent: "success" });
  }

  if (loading)
    return (
      <Skeleton aria-label="Memuat SPPG" className="flex flex-col gap-2">
        <SkeletonItem size={32} />
        <SkeletonItem size={32} />
      </Skeleton>
    );

  return (
    <div className="flex flex-col gap-3">
      <EditableRows
        rows={list.map((s) => ({ id: s.id, nama: s.namaSppg }))}
        columns={COLUMNS}
        draft={draft}
        onDraftChange={(id, key, value) =>
          setDraft((d) => ({ ...d, [id]: { ...d[id], [key]: value } }))
        }
        onSave={simpan}
        busyId={busyId}
        savedId={savedId}
      />
      <Divider />
      <Subtitle2>Zona waktu & Mode Ahli Gizi</Subtitle2>
      <ul className="flex flex-col divide-y divide-stroke2">
        {list.map((s) => (
          <li
            key={s.id}
            className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center"
          >
            <Text weight="semibold" className="block! truncate sm:w-48">
              {s.namaSppg}
            </Text>
            <div className="w-32">
              <Select
                value={s.zonaWaktu}
                onChange={(v) =>
                  v && v !== s.zonaWaktu && void ubahZona(s.id, v)
                }
                options={TZ_OPSI.map((o) => ({
                  value: o.value,
                  label: o.label,
                }))}
                disabled={busyId === s.id}
                aria-label={`Zona waktu ${s.namaSppg}`}
              />
            </div>
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <Badge
                appearance="tint"
                shape="rounded"
                color={s.pinDiatur ? "success" : "subtle"}
              >
                {s.pinDiatur ? "PIN ahli gizi aktif" : "PIN belum diatur"}
              </Badge>
              {s.namaAhliGizi && (
                <Caption1 className="text-fg3">{s.namaAhliGizi}</Caption1>
              )}
            </div>
            <Button
              size="small"
              icon={<KeyResetRegular />}
              disabled={!s.pinDiatur || busyId === s.id}
              onClick={() => void resetPin(s)}
            >
              Reset PIN Ahli Gizi
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Kelola profil provinsi/kabupaten-kota tiap SPPG (feedback tim 20 Sep) -- teks bebas
// (bukan dropdown resmi), dipakai sbg filter dashboard statistik Dinas. Polanya sama
// persis kayak SekolahLokasiManager.
export function SppgProfilManager() {
  return (
    <CollapsibleCard
      title="Profil Wilayah SPPG"
      description="Provinsi, kabupaten/kota, zona waktu & PIN ahli gizi tiap SPPG"
      icon={<BuildingFactoryRegular />}
    >
      <SppgProfilContent />
    </CollapsibleCard>
  );
}
