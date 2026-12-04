"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Caption1, CounterBadge, PresenceBadge, Skeleton, SkeletonItem, Tab, TabList } from "@fluentui/react-components";
import {
  CalendarWeekNumbersRegular,
  ChatWarningRegular,
  CheckmarkCircleRegular,
  ClipboardTaskListLtrRegular,
  ClockRegular,
  EmojiRegular,
  ErrorCircleRegular,
  FoodRegular,
  PersonCircleRegular,
  PeopleAddRegular,
  StarRegular,
} from "@fluentui/react-icons";
import { DashboardShell } from "@/components/dashboard-shell";
import { LokasiSekolahCard } from "@/components/lokasi-sekolah-card";
import { RatingWidget } from "@/components/rating-widget";
import { PengaduanPanel } from "@/components/pengaduan-panel";
import { SekolahKebutuhanKhususForm } from "@/components/sekolah-kebutuhan-khusus-form";
import { SekolahRefleksiMingguanForm } from "@/components/sekolah-refleksi-mingguan-form";
import { SectionCard } from "@/components/ui/section-card";
import { StatTile } from "@/components/ui/stat-tile";
import { EmptyState } from "@/components/ui/empty-state";
import { KamusStatus } from "@/components/ui/status-chip";
import { KartuDistribusi, type DistribusiSekolah, type JadwalSekolah } from "@/components/sekolah/kartu-distribusi";
import { SuaraAnakSekolah } from "@/components/sekolah/suara-anak-sekolah";
import { AnakTidakIkutCard, RegistrasiSekolahCard, type ProfilSekolahData } from "@/components/sekolah/profil-sekolah";
import { KontakKepsekCard } from "@/components/sekolah/kontak-kepsek";
import { BannerKepatuhan } from "@/components/sekolah/banner-kepatuhan";
import { ImporSiswa } from "@/components/impor-siswa";
import { infoStatus } from "@/lib/status";
import type { JenjangBgn } from "@/lib/bgn";

type TabValue = "harian" | "refleksi" | "suara" | "profil" | "pengaduan";
type Filter = "menunggu" | "bermasalah" | "diterima";

// Portal Sekolah -- UT Des 2026 (pakar): menu dipisah jadi MODUL sesuai frekuensi & tujuan
// (pencatatan harian / refleksi mingguan / profil-data dasar / pengaduan insidental),
// masing-masing dgn penanda kelengkapan; pengaduan bisa dijangkau cepat dari header &
// jelas BUKAN isian rutin harian.
export function SekolahDashboard() {
  const [list, setList] = useState<DistribusiSekolah[]>([]);
  const [jadwal, setJadwal] = useState<JadwalSekolah>({ pagi: null, siang: null, zonaWaktu: "WIB" });
  const [profil, setProfil] = useState<ProfilSekolahData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabValue>("harian");
  const [filter, setFilter] = useState<Filter>("menunggu");

  const loadDistribusi = useCallback(() => {
    return fetch("/api/sekolah/distribusi")
      .then((r) => r.json())
      .then((d) => {
        setList(d.distribusi ?? []);
        if (d.jadwal) setJadwal(d.jadwal);
      });
  }, []);

  const loadProfil = useCallback(() => {
    return fetch("/api/sekolah/profil")
      .then((r) => r.json())
      .then((d) => setProfil(d));
  }, []);

  useEffect(() => {
    Promise.all([loadDistribusi(), loadProfil()]).finally(() => setLoading(false));
  }, [loadDistribusi, loadProfil]);

  const muatUlang = () => Promise.all([loadDistribusi(), loadProfil()]);

  const menunggu = list.filter((d) => d.status === "dikirim");
  const diterima = list.filter((d) => d.status === "diterima");
  const bermasalah = list.filter((d) => d.status === "bermasalah");
  const tampil = filter === "menunggu" ? menunggu : filter === "bermasalah" ? bermasalah : diterima;
  const jenjang = (profil?.profil.jenjang ?? null) as JenjangBgn | null;
  const refleksiBelum = profil ? !profil.kelengkapan.refleksiMingguIni : false;
  const profilBelumLengkap = profil
    ? !profil.kelengkapan.lokasiDiatur || !profil.kelengkapan.kebutuhanKhususDiisi
    : false;

  return (
    <DashboardShell
      title="Portal Sekolah"
      subtitle="Catat penerimaan harian, refleksi mingguan, & laporkan masalah bila ada"
      actions={
        <Button appearance="secondary" icon={<ChatWarningRegular />} onClick={() => setTab("pengaduan")}>
          Laporkan masalah
        </Button>
      }
    >
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <StatTile label={infoStatus("distribusi", "dikirim").label} value={menunggu.length} icon={<ClockRegular />} tone="warning" />
        <StatTile label={infoStatus("distribusi", "bermasalah").label} value={bermasalah.length} icon={<ErrorCircleRegular />} tone="danger" />
        <StatTile label={infoStatus("distribusi", "diterima").label} value={diterima.length} icon={<CheckmarkCircleRegular />} tone="success" />
      </div>

      <BannerKepatuhan muatUlangKey={list} onBuka={(t) => setTab(t)} />

      <div className="overflow-x-auto rounded-fluent-l bg-bg1 px-1 shadow-sm">
        <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as TabValue)} size="large">
          <Tab value="harian" icon={<FoodRegular />}>
            <span className="inline-flex items-center gap-1.5">
              Penerimaan Harian
              {menunggu.length > 0 && <CounterBadge count={menunggu.length} size="small" color="danger" />}
            </span>
          </Tab>
          <Tab value="refleksi" icon={<CalendarWeekNumbersRegular />}>
            <span className="inline-flex items-center gap-1.5">
              Refleksi Mingguan
              {refleksiBelum && <PresenceBadge status="away" size="extra-small" aria-label="Belum diisi minggu ini" />}
            </span>
          </Tab>
          <Tab value="suara" icon={<EmojiRegular />}>
            Suara Anak
          </Tab>
          <Tab value="profil" icon={<PersonCircleRegular />}>
            <span className="inline-flex items-center gap-1.5">
              Profil Sekolah
              {profilBelumLengkap && <PresenceBadge status="away" size="extra-small" aria-label="Belum lengkap" />}
            </span>
          </Tab>
          <Tab value="pengaduan" icon={<ChatWarningRegular />}>
            Pengaduan &amp; Rating
          </Tab>
        </TabList>
      </div>

      {tab === "harian" && (
        <div className="flex flex-col gap-4">
          <SectionCard>
            <div className="-mx-2 overflow-x-auto">
              <TabList appearance="subtle" selectedValue={filter} onTabSelect={(_, d) => setFilter(d.value as Filter)}>
                <Tab value="menunggu">
                  <span className="inline-flex items-center gap-1.5">
                    {infoStatus("distribusi", "dikirim").label}
                    <CounterBadge count={menunggu.length} size="small" color="informative" showZero />
                  </span>
                </Tab>
                <Tab value="bermasalah">
                  <span className="inline-flex items-center gap-1.5">
                    {infoStatus("distribusi", "bermasalah").label}
                    <CounterBadge count={bermasalah.length} size="small" color="danger" />
                  </span>
                </Tab>
                <Tab value="diterima">{infoStatus("distribusi", "diterima").label}</Tab>
              </TabList>
            </div>
            <Caption1 className="text-fg3">
              Status proses: menunggu konfirmasi. Status hasil (setelah dicatat): diterima sesuai atau bermasalah.
            </Caption1>
            <KamusStatus jenis="distribusi" />
          </SectionCard>
          {loading && (
            <Skeleton aria-label="Memuat distribusi" className="grid gap-4 lg:grid-cols-2">
              <SkeletonItem size={128} shape="rectangle" />
              <SkeletonItem size={128} shape="rectangle" />
            </Skeleton>
          )}
          {!loading && tampil.length === 0 && (
            <EmptyState
              icon={<ClipboardTaskListLtrRegular />}
              title={list.length === 0 ? "Belum ada distribusi masuk" : "Tidak ada distribusi di kategori ini"}
            />
          )}
          {!loading && tampil.length > 0 && (
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
              {tampil.map((d) => (
                <KartuDistribusi key={d.id} d={d} jadwal={jadwal} jenjang={jenjang} onBerubah={muatUlang} />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "refleksi" && (
        <div className="mx-auto w-full max-w-3xl">
          <SekolahRefleksiMingguanForm />
        </div>
      )}

      {tab === "suara" && <SuaraAnakSekolah />}

      {tab === "profil" && (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            {profil && <RegistrasiSekolahCard data={profil} />}
            {profil && <AnakTidakIkutCard data={profil} />}
            {profil && <KontakKepsekCard key={JSON.stringify(profil.kepalaSekolah ?? null)} awal={profil.kepalaSekolah} onSimpan={loadProfil} />}
            <LokasiSekolahCard />
          </div>
          <div className="flex flex-col gap-4">
            <SekolahKebutuhanKhususForm />
            <SectionCard
              title="Impor Data Siswa"
              description="Dari file ekspor Dapodik (Excel/CSV). Siswa yang sudah ada diperbarui berdasarkan NISN."
              icon={<PeopleAddRegular />}
            >
              <ImporSiswa endpoint="/api/sekolah/siswa/impor" onTersimpan={loadProfil} />
            </SectionCard>
          </div>
        </div>
      )}

      {tab === "pengaduan" && (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <PengaduanPanel
            endpoint="/api/sekolah/pengaduan"
            title="Pengaduan"
            description="Isi hanya bila ada masalah. Tidak wajib diisi setiap hari. Masalah di satu pengiriman bisa juga dicatat langsung saat konfirmasi penerimaan."
            berkategori
          />
          <SectionCard title="Rating SPPG" icon={<StarRegular />}>
            <RatingWidget endpoint="/api/sekolah/rating" label="Kasih rating buat SPPG" />
          </SectionCard>
        </div>
      )}
    </DashboardShell>
  );
}
