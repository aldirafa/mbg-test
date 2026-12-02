"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Caption1, MessageBar, MessageBarBody, Skeleton, SkeletonItem, Text } from "@fluentui/react-components";
import { CalendarLtrRegular, ChevronLeftRegular, ChevronRightRegular, InfoRegular } from "@fluentui/react-icons";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Expandable } from "@/components/ui/expandable";
import { StatusBadge } from "@/components/ui/status-badge";
import { MenuDetail, labelWaktuMakan, namaKomponenMenu, type MenuOrtu } from "@/components/orangtua/menu-detail";
import type { JenjangBgn } from "@/lib/bgn";

type DistribusiBulan = {
  id: string;
  sekolahId: string;
  status: string;
  waktuKirim: string | null;
  menu: MenuOrtu;
};

type Data = {
  bulan: number;
  tahun: number;
  sekolah: Record<string, { namaSekolah: string; jenjang: JenjangBgn }>;
  distribusi: DistribusiBulan[];
};

const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function tanggalWib(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Jakarta",
  });
}

// Tab "Menu" portal orang tua (UT Des 2026): daftar menu yg BENAR-BENAR dikirim per bulan,
// dikelompokkan per tanggal -- buat orang tua yg gak sempat cek tiap hari. Menu RENCANA
// (siklus bulanan) belum ada datanya; nyusul di Tema D bareng bank menu & ahli gizi.
export function MenuKalender() {
  const sekarang = new Date();
  const [periode, setPeriode] = useState({ bulan: sekarang.getMonth() + 1, tahun: sekarang.getFullYear() });
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let batal = false;
    fetch(`/api/orangtua/menu-bulanan?bulan=${periode.bulan}&tahun=${periode.tahun}`)
      .then((r) => r.json())
      .then((d) => {
        if (!batal) setData(d);
      })
      .finally(() => {
        if (!batal) setLoading(false);
      });
    return () => {
      batal = true;
    };
  }, [periode]);

  function geser(delta: number) {
    setLoading(true);
    setPeriode(({ bulan, tahun }) => {
      const b = bulan + delta;
      return b < 1 ? { bulan: 12, tahun: tahun - 1 } : b > 12 ? { bulan: 1, tahun: tahun + 1 } : { bulan: b, tahun };
    });
  }

  const perTanggal = new Map<string, DistribusiBulan[]>();
  for (const d of data?.distribusi ?? []) {
    const k = d.waktuKirim ? tanggalWib(d.waktuKirim) : "Tanpa tanggal";
    perTanggal.set(k, [...(perTanggal.get(k) ?? []), d]);
  }
  const banyakSekolah = Object.keys(data?.sekolah ?? {}).length > 1;

  return (
    <SectionCard
      title="Menu Bulanan"
      description="Menu yang dikirim SPPG ke sekolah anak, per tanggal."
      icon={<CalendarLtrRegular />}
      action={
        <div className="flex items-center gap-1">
          <Button appearance="subtle" icon={<ChevronLeftRegular />} aria-label="Bulan sebelumnya" onClick={() => geser(-1)} />
          <Text weight="semibold" className="min-w-32 text-center">
            {NAMA_BULAN[periode.bulan - 1]} {periode.tahun}
          </Text>
          <Button appearance="subtle" icon={<ChevronRightRegular />} aria-label="Bulan berikutnya" onClick={() => geser(1)} />
        </div>
      }
    >
      <MessageBar layout="multiline" intent="info" icon={<InfoRegular />}>
        <MessageBarBody>
          Yang ditampilkan adalah menu yang <b>benar-benar dikirim</b>. Rencana menu bulanan dari SPPG belum tersedia.
        </MessageBarBody>
      </MessageBar>

      {loading && (
        <Skeleton aria-label="Memuat menu" className="flex flex-col gap-2">
          <SkeletonItem size={40} />
          <SkeletonItem size={40} />
          <SkeletonItem size={40} />
        </Skeleton>
      )}
      {!loading && perTanggal.size === 0 && (
        <EmptyState icon={<CalendarLtrRegular />} title="Belum ada menu yang dikirim di bulan ini" />
      )}
      {!loading && perTanggal.size > 0 && (
        <ul className="flex flex-col divide-y divide-stroke2">
          {[...perTanggal.entries()].map(([tgl, list]) => (
            <li key={tgl} className="flex flex-col gap-1 py-2.5">
              <Text weight="semibold">{tgl}</Text>
              {list.map((d) => {
                const sekolah = data?.sekolah[d.sekolahId];
                const komponen = namaKomponenMenu(d.menu);
                return (
                  <Expandable
                    key={d.id}
                    summary={
                      <span className="flex flex-wrap items-center gap-1.5">
                        {labelWaktuMakan(d.menu.untukWaktu) && (
                          <Badge appearance="outline" shape="rounded" color="informative">
                            {labelWaktuMakan(d.menu.untukWaktu)}
                          </Badge>
                        )}
                        <span>{komponen.join(", ") || "Menu"}</span>
                        {banyakSekolah && sekolah && <Caption1 className="text-fg3">· {sekolah.namaSekolah}</Caption1>}
                      </span>
                    }
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={d.status} />
                        {d.menu.nomorMenu != null && <Caption1 className="text-fg3">Menu {d.menu.nomorMenu}</Caption1>}
                      </div>
                      <MenuDetail menu={d.menu} jenjang={sekolah?.jenjang ?? null} />
                    </div>
                  </Expandable>
                );
              })}
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
