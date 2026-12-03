"use client";

import { useEffect, useState } from "react";
import {
  Badge,
  Body1,
  Button,
  Caption1,
  Field,
  Skeleton,
  SkeletonItem,
  Text,
  Textarea,
  type BadgeProps,
} from "@fluentui/react-components";
import { ChatWarningRegular, PersonRegular, SendRegular, WarningRegular } from "@fluentui/react-icons";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { useAppToast } from "@/components/ui/toast";
import { formatTanggalPendek } from "@/lib/format";
import {
  JENIS_PENGADUAN,
  KATEGORI_PENGADUAN,
  LABEL_PENANGGUNG_JAWAB,
  formatNomorTiket,
  labelJenis,
  labelKategori,
  type JenisPengaduan,
  type PenanggungJawab,
} from "@/lib/pengaduan";

type PengaduanItem = {
  id: string;
  nomor?: number;
  isi: string;
  status: string;
  createdAt: string;
  updatedAt?: string;
  jenis?: JenisPengaduan | null;
  kategori?: string | null;
  penanggungJawab?: PenanggungJawab | null;
  tanggapan?: string | null;
  sekolah?: { namaSekolah: string } | null;
  orangtua?: { nama: string } | null;
  siswa?: { nama: string } | null;
};

const STATUS: Record<string, { label: string; color: BadgeProps["color"] }> = {
  diterima: { label: "Diterima", color: "warning" },
  ditindaklanjuti: { label: "Ditindaklanjuti", color: "informative" },
  selesai: { label: "Selesai", color: "success" },
};

// Fase 2, Bagian 6.5 -- kanal pengaduan trackable, beda dari komplain ringkas per-distribusi
// (MVP). Dipakai di dashboard Sekolah/Orangtua (submit + lihat riwayat sendiri) dan SPPG
// (baca-saja, riwayat yang terkait diri).
//
// UT Des 2026 (orang tua): `berkategori` nyalain pilihan jenis (masukan/keluhan/insiden) &
// kategori + pilih anak; daftar riwayat nampilin nomor tiket, penanggung jawab, & tanggapan
// tindak lanjut (kalau ada -- pengaduan lama/sekolah gak punya field ini).
export function PengaduanPanel({
  endpoint,
  extraBody,
  title,
  readOnly,
  showSubmitter,
  berkategori,
  anakOpsi,
  siswaIdAwal,
}: {
  endpoint: string;
  extraBody?: Record<string, unknown>;
  title?: string;
  readOnly?: boolean;
  showSubmitter?: boolean;
  berkategori?: boolean;
  anakOpsi?: { id: string; nama: string }[];
  siswaIdAwal?: string;
}) {
  const [list, setList] = useState<PengaduanItem[]>([]);
  const [isi, setIsi] = useState("");
  const [jenis, setJenis] = useState<JenisPengaduan | null>(null);
  const [kategori, setKategori] = useState<string | null>(null);
  const [siswaId, setSiswaId] = useState<string | null>(siswaIdAwal ?? anakOpsi?.[0]?.id ?? null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const toast = useAppToast();

  function load() {
    return fetch(endpoint)
      .then((r) => r.json())
      .then((d) => setList(d.pengaduan ?? []));
  }

  useEffect(() => {
    load().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- endpoint/extraBody stabil per-mount, sengaja cuma jalan sekali
  }, []);

  const bisaKirim = isi.trim().length > 0 && (!berkategori || (jenis !== null && kategori !== null));

  async function submit() {
    if (!bisaKirim) return;
    setBusy(true);
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        isi: isi.trim(),
        ...(berkategori ? { jenis, kategori, siswaId: siswaId ?? undefined } : {}),
        ...extraBody,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setIsi("");
      setJenis(null);
      setKategori(null);
      const tiket = data.pengaduan?.nomor ? formatNomorTiket(data.pengaduan.nomor) : null;
      toast(tiket ? `Pengaduan terkirim · ${tiket}` : "Pengaduan terkirim", {
        body: "Status & tanggapan bisa dipantau di daftar di bawah.",
      });
      await load();
    } else {
      toast("Gagal mengirim pengaduan", { intent: "error", body: data.error });
    }
    setBusy(false);
  }

  return (
    <SectionCard title={title ?? "Pengaduan"} icon={<ChatWarningRegular />}>
      {!readOnly && (
        <div className="flex flex-col gap-3">
          {berkategori && (
            <>
              <Field label="Jenis laporan" required>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {JENIS_PENGADUAN.map((j) => {
                    const aktif = jenis === j.value;
                    return (
                      <button
                        key={j.value}
                        type="button"
                        aria-pressed={aktif}
                        onClick={() => setJenis(j.value)}
                        className={
                          "flex cursor-pointer flex-col gap-0.5 rounded-fluent-m border p-3 text-left transition-colors " +
                          (aktif
                            ? j.value === "insiden"
                              ? "border-danger-stroke bg-danger-bg"
                              : "border-brand-stroke bg-brand-bg2"
                            : "border-stroke2 hover:bg-subtle-hover")
                        }
                      >
                        <Text weight="semibold" className={j.value === "insiden" ? "inline-flex items-center gap-1 text-danger" : ""}>
                          {j.value === "insiden" && <WarningRegular />}
                          {j.label}
                        </Text>
                        <Caption1 className="text-fg3">{j.deskripsi}</Caption1>
                      </button>
                    );
                  })}
                </div>
              </Field>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Kategori" required>
                  <Select
                    value={kategori}
                    onChange={setKategori}
                    options={KATEGORI_PENGADUAN}
                    placeholder="Pilih kategori..."
                    aria-label="Kategori pengaduan"
                  />
                </Field>
                {anakOpsi && anakOpsi.length > 1 && (
                  <Field label="Terkait anak">
                    <Select
                      value={siswaId}
                      onChange={setSiswaId}
                      options={anakOpsi.map((a) => ({ value: a.id, label: a.nama }))}
                      aria-label="Anak terkait"
                    />
                  </Field>
                )}
              </div>
            </>
          )}
          <Field label={berkategori ? "Uraian" : "Isi pengaduan"} required={berkategori}>
            <Textarea
              value={isi}
              onChange={(_, d) => setIsi(d.value)}
              placeholder={
                berkategori
                  ? "Ceritakan apa yang terjadi: menu apa, kapan, dan apa masalahnya..."
                  : "Ceritain masalahnya..."
              }
              resize="vertical"
              rows={3}
            />
          </Field>
          <div>
            <Button appearance="primary" icon={<SendRegular />} disabled={busy || !bisaKirim} onClick={submit}>
              {busy ? "Mengirim..." : "Kirim Pengaduan"}
            </Button>
          </div>
        </div>
      )}

      {loading && (
        <Skeleton aria-label="Memuat pengaduan" className="flex flex-col gap-2">
          <SkeletonItem size={16} />
          <SkeletonItem size={16} />
        </Skeleton>
      )}
      {!loading && list.length === 0 && <EmptyState icon={<ChatWarningRegular />} title="Belum ada pengaduan" />}
      {!loading && list.length > 0 && (
        <ul className="flex flex-col divide-y divide-stroke2 border-t border-stroke2">
          {list.map((p) => {
            const st = STATUS[p.status] ?? { label: p.status, color: "informative" as const };
            const meta = [
              p.nomor ? formatNomorTiket(p.nomor) : null,
              formatTanggalPendek(p.createdAt),
              labelJenis(p.jenis),
              labelKategori(p.kategori),
            ].filter(Boolean);
            return (
              <li key={p.id} className="flex flex-col gap-1.5 py-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 flex-col">
                    {showSubmitter && (
                      <Caption1 className="font-semibold text-fg2">
                        {p.sekolah?.namaSekolah ?? p.orangtua?.nama ?? "?"}
                      </Caption1>
                    )}
                    <Caption1 className="text-fg3">{meta.join(" · ")}</Caption1>
                    <Body1 className="break-words">{p.isi}</Body1>
                    {p.siswa && (
                      <Caption1 className="inline-flex items-center gap-1 text-fg3">
                        <PersonRegular /> {p.siswa.nama}
                      </Caption1>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {p.jenis === "insiden" && (
                      <Badge appearance="filled" color="danger" shape="rounded">
                        Insiden
                      </Badge>
                    )}
                    <Badge appearance="tint" color={st.color} shape="rounded">
                      {st.label}
                    </Badge>
                  </div>
                </div>
                {p.penanggungJawab && (
                  <Caption1 className="text-fg3">
                    Penanggung jawab: {LABEL_PENANGGUNG_JAWAB[p.penanggungJawab]}
                  </Caption1>
                )}
                {p.tanggapan ? (
                  <div className="rounded-fluent-m border-l-4 border-brand-stroke bg-bg2 px-3 py-2">
                    <Caption1 className="block! font-semibold text-fg2">Tanggapan tindak lanjut</Caption1>
                    <Body1 className="block! break-words">{p.tanggapan}</Body1>
                  </div>
                ) : (
                  p.penanggungJawab &&
                  p.status !== "selesai" && <Caption1 className="text-fg3 italic">Belum ada tanggapan.</Caption1>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}
