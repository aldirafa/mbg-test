"use client";

import type { ReactNode } from "react";
import { Badge, Caption1, Text } from "@fluentui/react-components";
import {
  CheckmarkCircleFilled,
  CircleRegular,
  ArrowSyncCircleRegular,
  ArrowSwapRegular,
} from "@fluentui/react-icons";
import type { TrackingDistribusi } from "@/lib/tracking";

// Lacak distribusi ala lacak paket (Tema D, UT Des 2026). Dipakai portal ortu, sekolah, SPPG.

function jam(iso: string | null, zona = "Asia/Jakarta") {
  if (!iso) return null;
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: zona,
  });
}

const LABEL_STATUS = { selesai: "Selesai", berlangsung: "Berlangsung", menunggu: "Menunggu" } as const;

export function TrackingDistribusiView({
  tracking,
  timeZone,
  aksi,
}: {
  tracking: TrackingDistribusi;
  timeZone?: string;
  // Tombol tahap berikutnya (SPPG/sekolah) -- dirender di bawah tahap yg sedang ditunggu.
  aksi?: ReactNode;
}) {
  const iAktif = tracking.tahap.findIndex((t) => t.status !== "selesai");
  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col" aria-label="Tahapan distribusi">
        {tracking.tahap.map((t, i) => {
          const terakhir = i === tracking.tahap.length - 1;
          const Ikon =
            t.status === "selesai" ? CheckmarkCircleFilled : t.status === "berlangsung" ? ArrowSyncCircleRegular : CircleRegular;
          const warna =
            t.status === "selesai" ? "text-success" : t.status === "berlangsung" ? "text-brand" : "text-fg3";
          return (
            <li key={t.kode} className="flex gap-3">
              <div className="flex flex-col items-center">
                <Ikon className={`${warna} shrink-0 text-xl`} aria-hidden />
                {!terakhir && (
                  <span
                    className={`my-0.5 w-0.5 flex-1 ${t.status === "selesai" ? "bg-success" : "bg-stroke2"}`}
                    aria-hidden
                  />
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col pb-3">
                <div className={`flex flex-col ${t.status === "menunggu" ? "opacity-70" : ""}`}>
                  <div className="flex flex-wrap items-center gap-x-2">
                    <Text weight={t.status === "menunggu" ? "regular" : "semibold"}>{t.judul}</Text>
                    <Caption1 className={warna}>{LABEL_STATUS[t.status]}</Caption1>
                  </div>
                  <Caption1 className="text-fg3">
                    {t.keterangan}
                    {t.waktu && ` · ${jam(t.waktu, timeZone)}`}
                  </Caption1>
                </div>
                {i === iAktif && aksi && <div className="mt-2">{aksi}</div>}
              </div>
            </li>
          );
        })}
      </ol>
      {tracking.perubahanMenu && <InfoPerubahanMenuView info={tracking.perubahanMenu} />}
    </div>
  );
}

export function InfoPerubahanMenuView({ info }: { info: NonNullable<TrackingDistribusi["perubahanMenu"]> }) {
  return (
    <div className="flex flex-col gap-1 rounded-fluent-m border border-warning-stroke bg-warning-bg p-3">
      <div className="flex items-center gap-2">
        <ArrowSwapRegular aria-hidden />
        <Text weight="semibold">Informasi perubahan menu</Text>
        <Badge appearance="tint" color="warning" shape="rounded">
          Substitusi
        </Badge>
      </div>
      <Caption1>
        <span className="text-fg3">Menu rencana:</span> {info.rencana}
      </Caption1>
      <Caption1>
        <span className="text-fg3">Menu aktual:</span> {info.aktual}
      </Caption1>
      <Caption1>
        <span className="text-fg3">Alasan:</span> {info.alasan}
        {info.catatan && ` (${info.catatan})`}
      </Caption1>
    </div>
  );
}
