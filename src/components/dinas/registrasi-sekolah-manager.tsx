"use client";

import { useEffect, useState } from "react";
import { Button, Caption1, Field, Input, Skeleton, SkeletonItem, Spinner, Text } from "@fluentui/react-components";
import { BuildingRegular, CheckmarkRegular, SaveRegular } from "@fluentui/react-icons";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import { LabeledCheckbox } from "@/components/ui/checkbox";
import { SegmentedRadioGroup } from "@/components/ui/radio-group";
import { useAppToast } from "@/components/ui/toast";
import { SEMUA_JENJANG, type Jenjang } from "@/lib/jenjang";
import { TZ_OPSI, type Tz } from "@/lib/waktu";

type SekolahRow = {
  id: string;
  namaSekolah: string;
  jenjang: Jenjang;
  jenjangList: Jenjang[];
  jadwalTerimaPagi: string | null;
  jadwalTerimaSiang: string | null;
  zonaWaktu: string;
  modeSuaraAnak: ModeSuara;
};

type ModeSuara = "harian" | "mingguan";
type Draft = { terdaftar: Jenjang[]; utama: Jenjang; pagi: string; siang: string; zona: Tz; mode: ModeSuara };

function draftDari(s: SekolahRow): Draft {
  const terdaftar = SEMUA_JENJANG.filter((j) => j === s.jenjang || s.jenjangList.includes(j));
  return {
    terdaftar,
    utama: s.jenjang,
    pagi: s.jadwalTerimaPagi ?? "",
    siang: s.jadwalTerimaSiang ?? "",
    zona: (["WIB", "WITA", "WIT"].includes(s.zonaWaktu) ? s.zonaWaktu : "WIB") as Tz,
    mode: s.modeSuaraAnak,
  };
}

function BarisSekolah({ s }: { s: SekolahRow }) {
  const [draft, setDraft] = useState<Draft>(() => draftDari(s));
  const [busy, setBusy] = useState(false);
  const [tersimpan, setTersimpan] = useState(false);
  const toast = useAppToast();

  function toggleJenjang(j: Jenjang, on: boolean) {
    setTersimpan(false);
    setDraft((d) => {
      const terdaftar = SEMUA_JENJANG.filter((x) => (x === j ? on : d.terdaftar.includes(x)));
      return { ...d, terdaftar, utama: terdaftar.includes(d.utama) ? d.utama : (terdaftar[0] ?? d.utama) };
    });
  }

  async function simpan() {
    setBusy(true);
    const res = await fetch(`/api/dinas/sekolah/${s.id}/registrasi`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jenjangTerdaftar: draft.terdaftar,
        jenjangUtama: draft.utama,
        jadwalTerimaPagi: draft.pagi,
        jadwalTerimaSiang: draft.siang,
        zonaWaktu: draft.zona,
        modeSuaraAnak: draft.mode,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setTersimpan(true);
      toast(`Registrasi ${s.namaSekolah} tersimpan`);
    } else {
      toast("Gagal menyimpan registrasi", { intent: "error", body: data.error });
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-fluent-m border border-stroke2 p-3">
      <Text weight="semibold">{s.namaSekolah}</Text>
      <div className="flex flex-col gap-1">
        <Caption1 className="text-fg2">Jenjang terdaftar</Caption1>
        <div className="flex flex-wrap gap-x-4">
          {SEMUA_JENJANG.map((j) => (
            <LabeledCheckbox
              key={j}
              label={j}
              checked={draft.terdaftar.includes(j)}
              disabled={draft.terdaftar.length === 1 && draft.terdaftar.includes(j)}
              onChange={(on) => toggleJenjang(j, on)}
            />
          ))}
        </div>
        {draft.terdaftar.length > 1 && (
          <SegmentedRadioGroup<Jenjang>
            label="Jenjang utama (default evaluasi gizi)"
            value={draft.utama}
            onChange={(v) => {
              setTersimpan(false);
              setDraft((d) => ({ ...d, utama: v }));
            }}
            options={draft.terdaftar.map((j) => ({ value: j, label: j }))}
          />
        )}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label="Jadwal tiba makan pagi">
          <Input type="time" value={draft.pagi} onChange={(_, v) => setDraft((d) => ({ ...d, pagi: v.value }))} />
        </Field>
        <Field label="Jadwal tiba makan siang">
          <Input type="time" value={draft.siang} onChange={(_, v) => setDraft((d) => ({ ...d, siang: v.value }))} />
        </Field>
        <SegmentedRadioGroup<Tz>
          label="Zona waktu"
          value={draft.zona}
          onChange={(v) => setDraft((d) => ({ ...d, zona: v }))}
          options={[...TZ_OPSI]}
        />
      </div>
      <SegmentedRadioGroup<ModeSuara>
        label="Mode Suara Anak"
        value={draft.mode}
        onChange={(v) => setDraft((d) => ({ ...d, mode: v }))}
        options={[
          { value: "harian", label: "Harian (tiap menu)" },
          { value: "mingguan", label: "Mingguan (menu sepekan)" },
        ]}
      />
      <div className="flex items-center gap-2">
        <Button
          appearance="primary"
          size="small"
          icon={busy ? <Spinner size="extra-tiny" /> : <SaveRegular />}
          disabled={busy}
          onClick={simpan}
        >
          Simpan
        </Button>
        {tersimpan && (
          <Caption1 className="inline-flex items-center gap-1 text-success">
            <CheckmarkRegular /> Tersimpan
          </Caption1>
        )}
      </div>
    </li>
  );
}

function RegistrasiContent() {
  const [list, setList] = useState<SekolahRow[] | null>(null);
  useEffect(() => {
    fetch("/api/dinas/sekolah")
      .then((r) => r.json())
      .then((d) => setList(d.sekolahList ?? []));
  }, []);
  if (!list)
    return (
      <Skeleton aria-label="Memuat sekolah" className="flex flex-col gap-2">
        <SkeletonItem size={48} />
      </Skeleton>
    );
  return (
    <ul className="flex flex-col gap-2">
      {list.map((s) => (
        <BarisSekolah key={s.id} s={s} />
      ))}
    </ul>
  );
}

// Data registrasi sekolah yg dikunci dari sisi sekolah (UT Des 2026, pakar): jenjang
// terdaftar (bisa >1 utk yayasan) & jadwal acuan jam makanan tiba (dasar hitung
// keterlambatan otomatis).
export function RegistrasiSekolahManager() {
  return (
    <CollapsibleCard
      title="Registrasi Sekolah"
      description="Jenjang terdaftar, jadwal tiba makanan (dasar penilaian keterlambatan), & mode Suara Anak"
      icon={<BuildingRegular />}
    >
      <RegistrasiContent />
    </CollapsibleCard>
  );
}
