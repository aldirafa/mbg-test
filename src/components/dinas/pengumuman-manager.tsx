"use client";

import { useEffect, useState } from "react";
import { Badge, Body1, Button, Caption1, Field, Skeleton, SkeletonItem, Spinner, Text, Textarea, type BadgeProps } from "@fluentui/react-components";
import { CheckmarkRegular, DismissRegular, MegaphoneRegular } from "@fluentui/react-icons";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import { EmptyState } from "@/components/ui/empty-state";
import { useAppToast } from "@/components/ui/toast";
import { formatTanggalPendek } from "@/lib/format";

type Pengumuman = {
  id: string;
  judul: string;
  isi: string;
  status: "menunggu" | "disetujui" | "ditolak";
  catatanDinas: string | null;
  createdAt: string;
  sppg: { namaSppg: string };
  sekolah: { namaSekolah: string } | null;
};

const STATUS: Record<string, { label: string; color: BadgeProps["color"] }> = {
  menunggu: { label: "Menunggu", color: "warning" },
  disetujui: { label: "Disetujui", color: "success" },
  ditolak: { label: "Ditolak", color: "danger" },
};

function SatuPengumuman({ p, onBerubah }: { p: Pengumuman; onBerubah: () => void }) {
  const [catatan, setCatatan] = useState("");
  const [busy, setBusy] = useState<"setuju" | "tolak" | null>(null);
  const toast = useAppToast();

  async function putuskan(keputusan: "setuju" | "tolak") {
    setBusy(keputusan);
    const res = await fetch(`/api/dinas/pengumuman/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keputusan, catatan: catatan.trim() || undefined }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (res.ok) {
      toast(keputusan === "setuju" ? "Pengumuman disetujui & tampil ke siswa" : "Pengumuman ditolak");
      onBerubah();
    } else {
      toast("Gagal memproses", { intent: "error", body: data.error });
    }
  }

  const st = STATUS[p.status];
  return (
    <li className="flex flex-col gap-1.5 py-3 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Text weight="semibold">{p.judul}</Text>
        <Badge appearance="tint" shape="rounded" color={st.color}>
          {st.label}
        </Badge>
      </div>
      <Caption1 className="text-fg3">
        {p.sppg.namaSppg} → {p.sekolah?.namaSekolah ?? "semua sekolah yang dilayani"} · {formatTanggalPendek(p.createdAt)}
      </Caption1>
      <Body1 className="block! rounded-fluent-m bg-bg2 px-3 py-2">{p.isi}</Body1>
      {p.status === "menunggu" ? (
        <div className="flex flex-col gap-2">
          <Field label="Catatan" hint="Wajib diisi jika menolak.">
            <Textarea resize="vertical" rows={2} value={catatan} onChange={(_, d) => setCatatan(d.value)} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              appearance="primary"
              size="small"
              icon={busy === "setuju" ? <Spinner size="extra-tiny" /> : <CheckmarkRegular />}
              disabled={busy != null}
              onClick={() => putuskan("setuju")}
            >
              Setujui & tampilkan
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
      ) : (
        p.catatanDinas && <Caption1 className="text-fg3">Catatan: {p.catatanDinas}</Caption1>
      )}
    </li>
  );
}

function Konten() {
  const [list, setList] = useState<Pengumuman[] | null>(null);
  const load = () =>
    fetch("/api/dinas/pengumuman")
      .then((r) => r.json())
      .then((d) => setList(d.pengumuman ?? []));
  useEffect(() => {
    load();
  }, []);
  if (!list)
    return (
      <Skeleton aria-label="Memuat pengumuman">
        <SkeletonItem size={32} />
      </Skeleton>
    );
  if (list.length === 0) return <EmptyState icon={<MegaphoneRegular />} title="Belum ada pengumuman dari SPPG" />;
  return (
    <ul className="flex flex-col divide-y divide-stroke2">
      {list.map((p) => (
        <SatuPengumuman key={p.id} p={p} onBerubah={load} />
      ))}
    </ul>
  );
}

// Persetujuan pengumuman tindak lanjut SPPG sebelum tampil di halaman Suara Anak (UT Des
// 2026, Tema C; pakar: jangan tampilkan klaim sebelum terverifikasi).
export function PengumumanManager() {
  return (
    <CollapsibleCard
      title="Pengumuman Tindak Lanjut untuk Siswa"
      description="Tulisan SPPG yang tampil di halaman Suara Anak setelah disetujui"
      icon={<MegaphoneRegular />}
    >
      <Konten />
    </CollapsibleCard>
  );
}
