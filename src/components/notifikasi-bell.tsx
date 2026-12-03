"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Body1,
  Button,
  Caption1,
  CounterBadge,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Subtitle2,
  Tooltip,
} from "@fluentui/react-components";
import { AlertRegular, CheckmarkRegular } from "@fluentui/react-icons";
import { EmptyState } from "@/components/ui/empty-state";

type Notif = {
  id: string;
  judul: string;
  isi: string;
  tautan: string | null;
  dibacaAt: string | null;
  createdAt: string;
};

const INTERVAL_MS = 60_000;

function waktuRelatif(iso: string) {
  const menit = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (menit < 1) return "baru saja";
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.round(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

// Lonceng notifikasi in-app (UT Des 2026) -- dipasang di DashboardShell, jadi semua peran
// dapet. Polling ringan tiap menit; email/WA (kalau aktif) dikirim terpisah di server.
export function NotifikasiBell() {
  const router = useRouter();
  const [list, setList] = useState<Notif[]>([]);
  const [belumDibaca, setBelumDibaca] = useState(0);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    fetch("/api/notifikasi")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setList(d.notifikasi ?? []);
        setBelumDibaca(d.belumDibaca ?? 0);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, INTERVAL_MS);
    return () => clearInterval(t);
  }, [load]);

  async function tandai(body: { id: string } | { semua: true }) {
    await fetch("/api/notifikasi", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    load();
  }

  function buka(n: Notif) {
    if (!n.dibacaAt) tandai({ id: n.id });
    setOpen(false);
    if (n.tautan) router.push(n.tautan);
  }

  return (
    <Popover open={open} onOpenChange={(_, d) => setOpen(d.open)} positioning="below-end" withArrow>
      <PopoverTrigger disableButtonEnhancement>
        <Tooltip content="Notifikasi" relationship="label">
          <Button
            appearance="subtle"
            icon={
              <span className="relative inline-flex">
                <AlertRegular />
                {belumDibaca > 0 && (
                  <CounterBadge
                    count={belumDibaca}
                    size="small"
                    color="danger"
                    className="absolute! -top-2 -right-2.5"
                    aria-label={`${belumDibaca} notifikasi belum dibaca`}
                  />
                )}
              </span>
            }
          />
        </Tooltip>
      </PopoverTrigger>
      <PopoverSurface className="w-[min(92vw,380px)] p-0!">
        <div className="flex items-center justify-between gap-2 border-b border-stroke2 px-4 py-3">
          <Subtitle2>Notifikasi</Subtitle2>
          {belumDibaca > 0 && (
            <Button size="small" appearance="subtle" icon={<CheckmarkRegular />} onClick={() => tandai({ semua: true })}>
              Tandai semua dibaca
            </Button>
          )}
        </div>
        <div className="max-h-[60vh] overflow-y-auto">
          {list.length === 0 ? (
            <div className="p-4">
              <EmptyState icon={<AlertRegular />} title="Belum ada notifikasi" />
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-stroke2">
              {list.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => buka(n)}
                    className={
                      "flex w-full cursor-pointer flex-col gap-0.5 px-4 py-3 text-left hover:bg-subtle-hover " +
                      (n.dibacaAt ? "" : "bg-brand-bg2")
                    }
                  >
                    <Body1 className={n.dibacaAt ? "text-fg2" : "font-semibold"}>{n.judul}</Body1>
                    {n.isi && <Caption1 className="line-clamp-2 text-fg2">{n.isi}</Caption1>}
                    <Caption1 className="text-fg3">{waktuRelatif(n.createdAt)}</Caption1>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </PopoverSurface>
    </Popover>
  );
}
