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
import { labelAlasanSubstitusi } from "@/lib/bank-menu";

type DistribusiBulan = {
  id: string;
  sekolahId: string;
  status: string;
  waktuKirim: string | null;
  menu: MenuOrtu & {
    substitusi?: boolean;
    alasanSubstitusi?: string | null;
    catatanSubstitusi?: string | null;
    rencanaMenu?: { bankMenu: { nama: string } } | null;
  };
};

type RencanaBulan = {
  sekolahId: string;
  tanggal: string;
  untukWaktu: "pagi" | "siang";
  jenjang: JenjangBgn | null;
  nama: string;
  fotoUrl: string | null;
  items: string[];
};

type Data = {
  bulan: number;
  tahun: number;
  sekolah: Record<string, { namaSekolah: string; jenjang: JenjangBgn }>;
  distribusi: DistribusiBulan[];
  rencana?: RencanaBulan[];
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

function tanggalWibIso(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function labelTanggal(ymd: string) {
  return new Date(`${ymd}T00:00:00Z`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

// Tab "Menu" portal orang tua (UT Des 2026): per tanggal, menu RENCANA (rencana bulanan
// SPPG, Tema D) berdampingan dgn menu REALISASI (yg benar-benar dikirim) -- termasuk
// substitusi & alasannya. Buat orang tua yg gak sempat cek tiap hari.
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

  const perTanggal = new Map<string, { real: DistribusiBulan[]; rencana: RencanaBulan[] }>();
  const ambil = (k: string) => perTanggal.get(k) ?? { real: [], rencana: [] };
  for (const d of data?.distribusi ?? []) {
    const k = d.waktuKirim ? tanggalWibIso(d.waktuKirim) : "0000-00-00";
    const v = ambil(k);
    perTanggal.set(k, { ...v, real: [...v.real, d] });
  }
  for (const r of data?.rencana ?? []) {
    const v = ambil(r.tanggal);
    perTanggal.set(r.tanggal, { ...v, rencana: [...v.rencana, r] });
  }
  const tanggalUrut = [...perTanggal.keys()].sort();
  const banyakSekolah = Object.keys(data?.sekolah ?? {}).length > 1;

  return (
    <SectionCard
      title="Menu Bulanan"
      description="Rencana menu dari SPPG dan menu yang benar-benar diterima sekolah anak, per tanggal."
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
          <b>Rencana</b> = menu yang direncanakan SPPG (disetujui ahli gizi). <b>Realisasi</b> = menu yang benar-benar
          dikirim. Kalau berbeda, alasannya ditampilkan.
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
        <EmptyState icon={<CalendarLtrRegular />} title="Belum ada rencana atau menu yang dikirim di bulan ini" />
      )}
      {!loading && perTanggal.size > 0 && (
        <ul className="flex flex-col divide-y divide-stroke2">
          {tanggalUrut.map((tgl) => {
            const { real, rencana } = perTanggal.get(tgl)!;
            const waktuList = [...new Set([...rencana.map((r) => r.untukWaktu), ...real.map((d) => d.menu.untukWaktu)])];
            return (
              <li key={tgl} className="flex flex-col gap-1.5 py-2.5">
                <Text weight="semibold">{tgl === "0000-00-00" ? "Tanpa tanggal" : labelTanggal(tgl)}</Text>
                {waktuList.map((w) => {
                  const rList = rencana.filter((r) => r.untukWaktu === w);
                  const dList = real.filter((d) => d.menu.untukWaktu === w);
                  return (
                    <div key={w ?? "x"} className="flex flex-col gap-1 rounded-fluent-m border border-stroke2 p-2">
                      {labelWaktuMakan(w) && (
                        <Caption1 className="font-semibold text-fg2">{labelWaktuMakan(w)}</Caption1>
                      )}
                      {rList.map((r, i) => (
                        <Caption1 key={`r${i}`} className="text-fg2">
                          <Badge appearance="outline" shape="rounded" size="small" className="mr-1">
                            Rencana
                          </Badge>
                          {r.items.join(", ") || r.nama}
                          {banyakSekolah && data?.sekolah[r.sekolahId] && ` · ${data.sekolah[r.sekolahId].namaSekolah}`}
                        </Caption1>
                      ))}
                      {dList.length === 0 && rList.length > 0 && (
                        <Caption1 className="text-fg3">Realisasi: belum dikirim</Caption1>
                      )}
                      {dList.map((d) => {
                        const sekolah = data?.sekolah[d.sekolahId];
                        const komponen = namaKomponenMenu(d.menu);
                        return (
                          <Expandable
                            key={d.id}
                            summary={
                              <span className="flex flex-wrap items-center gap-1.5">
                                <Badge appearance="tint" shape="rounded" size="small" color="brand">
                                  Realisasi
                                </Badge>
                                <span>{komponen.join(", ") || "Menu"}</span>
                                {d.menu.substitusi && (
                                  <Badge appearance="tint" shape="rounded" size="small" color="warning">
                                    Berbeda dari rencana
                                  </Badge>
                                )}
                                {banyakSekolah && sekolah && <Caption1 className="text-fg3">· {sekolah.namaSekolah}</Caption1>}
                              </span>
                            }
                          >
                            <div className="flex flex-col gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge status={d.status} />
                                {d.menu.nomorMenu != null && <Caption1 className="text-fg3">Menu {d.menu.nomorMenu}</Caption1>}
                              </div>
                              {d.menu.substitusi && (
                                <Caption1 className="text-warning">
                                  Rencana: {d.menu.rencanaMenu?.bankMenu.nama ?? "-"}. Alasan perubahan:{" "}
                                  {labelAlasanSubstitusi(d.menu.alasanSubstitusi)}
                                  {d.menu.catatanSubstitusi && ` (${d.menu.catatanSubstitusi})`}
                                </Caption1>
                              )}
                              <MenuDetail menu={d.menu} jenjang={sekolah?.jenjang ?? null} />
                            </div>
                          </Expandable>
                        );
                      })}
                    </div>
                  );
                })}
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}
