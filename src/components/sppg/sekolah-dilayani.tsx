"use client";

import { useEffect, useState } from "react";
import { Badge, Caption1, Skeleton, SkeletonItem, Text } from "@fluentui/react-components";
import { BuildingMultipleRegular, ClockRegular, LocationRegular, PeopleRegular } from "@fluentui/react-icons";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyState } from "@/components/ui/empty-state";

type Sekolah = {
  id: string;
  namaSekolah: string;
  jenjangTerdaftar: string[];
  jumlahSiswa: number | null;
  jumlahTidakIkut: number;
  jadwalTerimaPagi: string | null;
  jadwalTerimaSiang: string | null;
  zonaWaktu: string;
  kabupatenKota: string | null;
  provinsi: string | null;
};

// Daftar sekolah tujuan distribusi (UT Des 2026, pakar: "relasi SPPG dgn sekolah yg
// dilayani terlihat"). Jawaban tim: 1 sekolah dilayani 1 SPPG; daftar resmi dari Dinas
// Pendidikan masih ditunda -- relasi diatur Dinas di sistem ini.
export function SekolahDilayani() {
  const [list, setList] = useState<Sekolah[] | null>(null);
  useEffect(() => {
    fetch("/api/sppg/sekolah")
      .then((r) => r.json())
      .then((d) => setList(d.sekolahList ?? []));
  }, []);

  return (
    <SectionCard
      title="Sekolah yang dilayani"
      description="Relasi SPPG ↔ sekolah diatur Dinas. Satu sekolah dilayani satu SPPG."
      icon={<BuildingMultipleRegular />}
    >
      {!list && (
        <Skeleton aria-label="Memuat sekolah">
          <SkeletonItem size={64} />
        </Skeleton>
      )}
      {list && list.length === 0 && (
        <EmptyState icon={<BuildingMultipleRegular />} title="Belum ada sekolah yang terhubung" description="Hubungi Dinas." />
      )}
      {list && list.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {list.map((s) => (
            <li key={s.id} className="flex flex-col gap-2 rounded-fluent-m border border-stroke2 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Text weight="semibold">{s.namaSekolah}</Text>
                <div className="flex gap-1">
                  {s.jenjangTerdaftar.map((j) => (
                    <Badge key={j} appearance="tint" color="brand" shape="rounded">
                      {j}
                    </Badge>
                  ))}
                </div>
              </div>
              {(s.kabupatenKota || s.provinsi) && (
                <Caption1 className="inline-flex items-center gap-1 text-fg2">
                  <LocationRegular /> {[s.kabupatenKota, s.provinsi].filter(Boolean).join(", ")}
                </Caption1>
              )}
              <Caption1 className="inline-flex items-center gap-1 text-fg2">
                <ClockRegular /> Jadwal tiba: pagi {s.jadwalTerimaPagi ?? "-"} · siang {s.jadwalTerimaSiang ?? "-"} (
                {s.zonaWaktu})
              </Caption1>
              <Caption1 className="inline-flex items-center gap-1 text-fg2">
                <PeopleRegular /> {s.jumlahSiswa ?? "-"} siswa
                {s.jumlahTidakIkut > 0 && ` · ${s.jumlahTidakIkut} tidak ikut program`}
              </Caption1>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
