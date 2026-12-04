"use client";

import { useEffect, useState } from "react";
import { Caption1, Skeleton, SkeletonItem } from "@fluentui/react-components";
import {
  BuildingFactoryRegular,
  ClipboardTaskListLtrRegular,
  HatGraduationRegular,
  HeartRegular,
  PeopleCommunityRegular,
  ShieldCheckmarkRegular,
  StarRegular,
  ChatWarningRegular,
  DataPieRegular,
} from "@fluentui/react-icons";
import { PublicShell } from "@/components/public-shell";
import { StatTile } from "@/components/ui/stat-tile";
import { SectionCard } from "@/components/ui/section-card";
import { DashboardIndikator } from "@/components/dinas/dashboard-indikator";

type Stats = {
  sppgAktif: number;
  totalSekolah: number;
  konsistensiPelaporanPersen: number | null;
  partisipasiOrangtuaPersen: number | null;
  kepuasanOrangtua: number | null;
  kepuasanKeseluruhan: number | null;
  tindakLanjut?: { diterima: number; diproses: number; selesai: number };
};

// Snapshot kondisi sekarang (belum ada data historis buat indikator naik/turun).
export function TransparansiDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    fetch("/api/publik/stats")
      .then((r) => r.json())
      .then(setStats);
  }, []);

  return (
    <PublicShell
      title="Transparansi MBG Digital"
      subtitle="Data agregat program Makan Bergizi Gratis, diperbarui otomatis, tanpa data pribadi."
    >
      {!stats && (
        <Skeleton aria-label="Memuat statistik" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <SkeletonItem key={i} size={96} shape="rectangle" />
          ))}
        </Skeleton>
      )}

      {stats && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatTile icon={<BuildingFactoryRegular />} label="SPPG Aktif" value={stats.sppgAktif} />
          <StatTile icon={<HatGraduationRegular />} label="Sekolah Terhubung" value={stats.totalSekolah} />
          <StatTile
            icon={<ClipboardTaskListLtrRegular />}
            label="Konsistensi Pelaporan Sekolah"
            value={stats.konsistensiPelaporanPersen != null ? `${stats.konsistensiPelaporanPersen}%` : "-"}
          />
          <StatTile
            icon={<PeopleCommunityRegular />}
            label="Partisipasi Orang Tua"
            value={stats.partisipasiOrangtuaPersen != null ? `${stats.partisipasiOrangtuaPersen}%` : "-"}
          />
          <StatTile
            icon={<HeartRegular />}
            tone="warning"
            label="Kepuasan Orang Tua"
            value={stats.kepuasanOrangtua != null ? `${stats.kepuasanOrangtua.toFixed(1)} / 5` : "-"}
          />
          <StatTile
            icon={<StarRegular />}
            tone="warning"
            label="Kepuasan Keseluruhan"
            value={stats.kepuasanKeseluruhan != null ? `${stats.kepuasanKeseluruhan.toFixed(1)} / 5` : "-"}
          />
        </div>
      )}
      {stats?.tindakLanjut && (
        <SectionCard title="Tindak lanjut pengaduan" icon={<ChatWarningRegular />}>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <StatTile label="Diterima" value={stats.tindakLanjut.diterima} />
            <StatTile label="Diproses" value={stats.tindakLanjut.diproses} tone="warning" />
            <StatTile label="Selesai" value={stats.tindakLanjut.selesai} tone="success" />
          </div>
          <Caption1 className="text-fg3">
            Jumlah laporan dari sekolah & orang tua menurut tahap penanganannya. Isi laporan tidak ditampilkan.
          </Caption1>
        </SectionCard>
      )}
      <SectionCard title="Indikator layanan" icon={<DataPieRegular />}>
        <DashboardIndikator publik />
      </SectionCard>
      <Caption1 className="inline-flex items-center gap-1.5 text-fg3">
        <ShieldCheckmarkRegular /> Hanya data agregat: ringkasan per sekolah & per wilayah, tanpa data pribadi siswa atau
        orang tua. Insiden yang ditampilkan hanya yang sudah terkonfirmasi.
      </Caption1>
    </PublicShell>
  );
}
