"use client";

import { useEffect, useState } from "react";
import {
  Body1,
  Button,
  Caption1,
  Field,
  Skeleton,
  SkeletonItem,
  Spinner,
  Text,
  Textarea,
} from "@fluentui/react-components";
import { ArrowRightRegular, CheckmarkRegular, DismissRegular, DocumentEditRegular } from "@fluentui/react-icons";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusChip } from "@/components/ui/status-chip";
import { useAppToast } from "@/components/ui/toast";
import { FIELD_KOREKSI, LABEL_FIELD_KOREKSI, type DataKoreksi } from "@/lib/penerimaan";

type Koreksi = {
  id: string;
  status: string;
  alasan: string;
  dataLama: DataKoreksi;
  dataUsulan: DataKoreksi;
  catatanKeputusan: string | null;
  createdAt: string;
  diputuskanAt: string | null;
  diajukanOleh: string | null;
  diputuskanOleh: string | null;
  distribusi: {
    status: string;
    sekolah: { namaSekolah: string };
    menu: { porsiUmum: number | null; porsiKhusus: number | null; jumlahPorsi: number; sppg: { namaSppg: string } };
  };
};

const fmtWaktu = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

function nilai(f: (typeof FIELD_KOREKSI)[number], d: DataKoreksi) {
  return f === "waktuTerima" ? fmtWaktu(d.waktuTerima) : String(d[f]);
}

function SatuKoreksi({ k, onBerubah }: { k: Koreksi; onBerubah: () => void }) {
  const [catatan, setCatatan] = useState("");
  const [busy, setBusy] = useState<"setuju" | "tolak" | null>(null);
  const toast = useAppToast();
  const berubah = FIELD_KOREKSI.filter((f) => nilai(f, k.dataLama) !== nilai(f, k.dataUsulan));

  async function putuskan(keputusan: "setuju" | "tolak") {
    setBusy(keputusan);
    const res = await fetch(`/api/dinas/koreksi/${k.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keputusan, catatan: catatan.trim() || undefined }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (res.ok) {
      toast(keputusan === "setuju" ? "Koreksi disetujui" : "Koreksi ditolak", { body: "Sekolah mendapat notifikasi." });
      onBerubah();
    } else {
      toast("Gagal memproses koreksi", { intent: "error", body: data.error });
    }
  }

  return (
    <li className="flex flex-col gap-1.5 py-3 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Text weight="semibold">
          {k.distribusi.sekolah.namaSekolah} <Caption1 className="text-fg3">· dari {k.distribusi.menu.sppg.namaSppg}</Caption1>
        </Text>
        <StatusChip jenis="koreksi" status={k.status} />
      </div>
      <Caption1 className="text-fg3">
        Diajukan {fmtWaktu(k.createdAt)}
        {k.diajukanOleh ? ` oleh ${k.diajukanOleh}` : ""} · porsi dikirim {k.distribusi.menu.jumlahPorsi}
      </Caption1>
      <Body1 className="block!">Alasan: {k.alasan}</Body1>
      <ul className="flex flex-col rounded-fluent-m bg-bg2 px-3 py-2">
        {berubah.map((f) => (
          <li key={f}>
            <Caption1 className="inline-flex flex-wrap items-center gap-1 text-fg2">
              {LABEL_FIELD_KOREKSI[f]}: {nilai(f, k.dataLama)} <ArrowRightRegular /> <b>{nilai(f, k.dataUsulan)}</b>
            </Caption1>
          </li>
        ))}
      </ul>
      {k.status !== "menunggu" ? (
        <Caption1 className="text-fg3">
          Diputuskan {k.diputuskanAt ? fmtWaktu(k.diputuskanAt) : ""}
          {k.diputuskanOleh ? ` oleh ${k.diputuskanOleh}` : ""}
          {k.catatanKeputusan ? ` · ${k.catatanKeputusan}` : ""}
        </Caption1>
      ) : (
        <div className="flex flex-col gap-2">
          <Field label="Catatan keputusan" hint="Wajib diisi jika menolak.">
            <Textarea resize="vertical" rows={2} value={catatan} onChange={(_, v) => setCatatan(v.value)} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              appearance="primary"
              size="small"
              icon={busy === "setuju" ? <Spinner size="extra-tiny" /> : <CheckmarkRegular />}
              disabled={busy != null}
              onClick={() => putuskan("setuju")}
            >
              Setujui koreksi
            </Button>
            <Button
              size="small"
              icon={busy === "tolak" ? <Spinner size="extra-tiny" /> : <DismissRegular />}
              disabled={busy != null || !catatan.trim()}
              onClick={() => putuskan("tolak")}
            >
              Tolak
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

function KoreksiContent() {
  const [list, setList] = useState<Koreksi[] | null>(null);
  function load() {
    return fetch("/api/dinas/koreksi")
      .then((r) => r.json())
      .then((d) => setList(d.koreksi ?? []));
  }
  useEffect(() => {
    load();
  }, []);
  if (!list)
    return (
      <Skeleton aria-label="Memuat koreksi" className="flex flex-col gap-2">
        <SkeletonItem size={32} />
      </Skeleton>
    );
  if (list.length === 0) return <EmptyState icon={<DocumentEditRegular />} title="Belum ada pengajuan koreksi" />;
  return (
    <ul className="flex flex-col divide-y divide-stroke2">
      {list.map((k) => (
        <SatuKoreksi key={k.id} k={k} onBerubah={load} />
      ))}
    </ul>
  );
}

// Verifikasi koreksi data penerimaan dari sekolah (UT Des 2026: klarifikasi bila catatan
// digital beda dari kondisi aktual, dgn jejak audit -- data awal gak pernah ditimpa).
export function KoreksiManager() {
  return (
    <CollapsibleCard
      title="Verifikasi Koreksi Data"
      description="Pengajuan koreksi data penerimaan dari sekolah"
      icon={<DocumentEditRegular />}
    >
      <KoreksiContent />
    </CollapsibleCard>
  );
}
