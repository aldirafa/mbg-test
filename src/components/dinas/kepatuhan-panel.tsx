"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge, Caption1, Skeleton, SkeletonItem, Tab, TabList, Text } from "@fluentui/react-components";
import { ClipboardTaskListLtrRegular } from "@fluentui/react-icons";
import { SectionCard } from "@/components/ui/section-card";
import { StatusChip, KamusStatus } from "@/components/ui/status-chip";
import { EmptyState } from "@/components/ui/empty-state";
import { Expandable } from "@/components/ui/expandable";
import type { KepatuhanSekolah } from "@/lib/kepatuhan-server";
import { BATAS_KONFIRMASI_JAM, JAM_BATAS_REFLEKSI } from "@/lib/kepatuhan";

type Filter = "semua" | "terlambat" | "belum_diisi" | "lengkap";
const LABEL_LEVEL = ["", "operator", "kepala sekolah", "Dinas"];

// Panel Kepatuhan (Tema E): status pengisian per sekolah -- Lengkap / Belum diisi /
// Terlambat -- supaya laporan kosong tidak terbaca "tidak ada masalah", plus jejak
// pengingat berjenjang yg sudah terkirim.
export function KepatuhanPanel() {
  const [data, setData] = useState<KepatuhanSekolah[] | null>(null);
  const [filter, setFilter] = useState<Filter>("terlambat");

  useEffect(() => {
    fetch("/api/dinas/kepatuhan")
      .then((r) => r.json())
      .then((d) => setData(d.sekolah ?? []))
      .catch(() => setData([]));
  }, []);

  const hitung = useMemo(() => {
    const c = { terlambat: 0, belum_diisi: 0, lengkap: 0 };
    for (const s of data ?? []) c[s.status]++;
    return c;
  }, [data]);
  const tampil = (data ?? []).filter((s) => filter === "semua" || s.status === filter);

  return (
    <SectionCard
      title="Kepatuhan Pengisian Sekolah"
      description={`Konfirmasi penerimaan ≤ ${BATAS_KONFIRMASI_JAM} jam setelah perkiraan tiba · refleksi mingguan ≤ Senin ${JAM_BATAS_REFLEKSI} · data 14 hari terakhir`}
      icon={<ClipboardTaskListLtrRegular />}
    >
      <div className="-mx-2 overflow-x-auto">
        <TabList size="small" appearance="subtle" selectedValue={filter} onTabSelect={(_, d) => setFilter(d.value as Filter)}>
          <Tab value="terlambat">Terlambat ({hitung.terlambat})</Tab>
          <Tab value="belum_diisi">Belum diisi ({hitung.belum_diisi})</Tab>
          <Tab value="lengkap">Lengkap ({hitung.lengkap})</Tab>
          <Tab value="semua">Semua</Tab>
        </TabList>
      </div>
      <KamusStatus jenis="kepatuhan" />
      {!data && (
        <Skeleton aria-label="Memuat kepatuhan" className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <SkeletonItem key={i} size={36} />
          ))}
        </Skeleton>
      )}
      {data && tampil.length === 0 && <EmptyState icon={<ClipboardTaskListLtrRegular />} title="Tidak ada sekolah di kelompok ini" />}
      {data && tampil.length > 0 && (
        <ul className="flex flex-col divide-y divide-stroke2">
          {tampil.map((s) => (
            <li key={s.sekolah.id} className="flex flex-col gap-1 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Text weight="semibold">
                  {s.sekolah.namaSekolah}
                  {s.sekolah.kabupatenKota && <Caption1 className="text-fg3"> · {s.sekolah.kabupatenKota}</Caption1>}
                </Text>
                <StatusChip jenis="kepatuhan" status={s.status} />
              </div>
              <Caption1 className="text-fg3">
                Konfirmasi: {s.konfirmasi.lengkap} lengkap · {s.konfirmasi.belumDiisi} belum diisi · {s.konfirmasi.terlambat}{" "}
                terlambat · Refleksi {s.refleksi.periode}: {s.refleksi.status === "lengkap" ? "lengkap" : s.refleksi.status === "terlambat" ? "terlambat" : "belum diisi"}
                {!s.sekolah.adaKontakKepsek && (
                  <Badge appearance="outline" color="warning" shape="rounded" size="small" className="ml-1">
                    Kontak kepsek kosong
                  </Badge>
                )}
              </Caption1>
              {s.items.length > 0 && (
                <Expandable summary={`Rincian (${s.items.length})`}>
                  <ul className="flex flex-col gap-1">
                    {s.items.map((i) => (
                      <li key={`${i.jenis}${i.refKey}`} className="flex flex-wrap items-center justify-between gap-2">
                        <Caption1>{i.label}</Caption1>
                        <Caption1 className="text-fg3">
                          {i.levelTerkirim > 0
                            ? `Pengingat terkirim s.d. ${LABEL_LEVEL[i.levelTerkirim]}`
                            : i.status === "terlambat"
                              ? "Pengingat dijadwalkan"
                              : "Belum jatuh tempo"}
                        </Caption1>
                      </li>
                    ))}
                  </ul>
                </Expandable>
              )}
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
