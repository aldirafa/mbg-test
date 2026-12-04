"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Caption1, MessageBar, MessageBarBody, Skeleton, SkeletonItem, Spinner, Text } from "@fluentui/react-components";
import { CalendarMonthRegular, ChevronLeftRegular, ChevronRightRegular } from "@fluentui/react-icons";
import { SectionCard } from "@/components/ui/section-card";
import { Select } from "@/components/ui/select";
import { SegmentedRadioGroup } from "@/components/ui/radio-group";
import { useAppToast } from "@/components/ui/toast";
import { labelAlasanSubstitusi } from "@/lib/bank-menu";
import type { Jenjang } from "@/lib/jenjang";

type Waktu = "pagi" | "siang";
type Rencana = {
  id: string;
  tanggal: string;
  untukWaktu: Waktu;
  jenjang: Jenjang | null;
  bankMenu: { id: string; nama: string };
};
type BankMenuOpsi = { id: string; nama: string; jenjang: Jenjang | null; untukWaktu: Waktu | null; versi: number };
type Realisasi = {
  id: string;
  tanggal: string;
  untukWaktu: Waktu | null;
  jenjang: Jenjang | null;
  substitusi: boolean;
  alasanSubstitusi: string | null;
  items: { namaMenu: string }[];
  distribusi: { sekolah: { namaSekolah: string } }[];
};

const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function hariIniWib() {
  const d = new Date(Date.now() + 7 * 3600_000);
  return { bulan: d.getUTCMonth() + 1, tahun: d.getUTCFullYear() };
}

// Rencana menu bulanan (Tema D, UT Des 2026). Jawaban tim: rencana bulanan cukup memilih
// dari item bank menu yg sudah disetujui ahli gizi (tanpa persetujuan ulang tiap bulan).
export function RencanaBulananSppg() {
  const [periode, setPeriode] = useState(hariIniWib);
  const [jenjang, setJenjang] = useState<Jenjang | "semua">("semua");
  const [data, setData] = useState<{ rencana: Rencana[]; bankMenu: BankMenuOpsi[]; realisasi: Realisasi[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const toast = useAppToast();

  const muat = useCallback(() => {
    fetch(`/api/sppg/rencana?bulan=${periode.bulan}&tahun=${periode.tahun}`)
      .then((r) => r.json())
      .then((d) => setData({ rencana: d.rencana ?? [], bankMenu: d.bankMenu ?? [], realisasi: d.realisasi ?? [] }));
  }, [periode]);
  useEffect(() => {
    muat();
  }, [muat]);

  function geser(n: number) {
    setData(null);
    setPeriode((p) => {
      const m = p.bulan - 1 + n;
      return { bulan: ((m % 12) + 12) % 12 + 1, tahun: p.tahun + Math.floor(m / 12) };
    });
  }

  async function atur(tanggal: string, untukWaktu: Waktu, bankMenuId: string | null) {
    const kunci = `${tanggal}|${untukWaktu}`;
    setBusy(kunci);
    const res = await fetch("/api/sppg/rencana", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tanggal, untukWaktu, jenjang: jenjang === "semua" ? null : jenjang, bankMenuId }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) {
      toast("Gagal menyimpan rencana", { intent: "error", body: d.error });
      return;
    }
    muat();
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  const jumlahHari = new Date(Date.UTC(periode.tahun, periode.bulan, 0)).getUTCDate();
  const tanggalList = Array.from({ length: jumlahHari }, (_, i) => `${periode.tahun}-${pad(periode.bulan)}-${pad(i + 1)}`)
    // Hari sekolah: Senin–Sabtu (Minggu disembunyikan).
    .filter((t) => new Date(`${t}T00:00:00Z`).getUTCDay() !== 0);
  const jenjangFilter = jenjang === "semua" ? null : jenjang;

  return (
    <SectionCard
      title="Rencana Menu Bulanan"
      description="Pilih menu dari bank menu yang sudah disetujui ahli gizi untuk tiap hari. Rencana tampil ke orang tua dan dibandingkan dengan menu yang benar-benar dikirim."
      icon={<CalendarMonthRegular />}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Button appearance="subtle" icon={<ChevronLeftRegular />} aria-label="Bulan sebelumnya" onClick={() => geser(-1)} />
          <Text weight="semibold" className="min-w-36 text-center">
            {NAMA_BULAN[periode.bulan - 1]} {periode.tahun}
          </Text>
          <Button appearance="subtle" icon={<ChevronRightRegular />} aria-label="Bulan berikutnya" onClick={() => geser(1)} />
        </div>
        <SegmentedRadioGroup<Jenjang | "semua">
          label="Rencana untuk"
          value={jenjang}
          onChange={setJenjang}
          options={[
            { value: "semua", label: "Semua jenjang" },
            { value: "SD", label: "SD" },
            { value: "SMP", label: "SMP" },
            { value: "SMA", label: "SMA" },
          ]}
        />
      </div>

      {!data && (
        <Skeleton aria-label="Memuat rencana">
          <SkeletonItem size={64} />
        </Skeleton>
      )}
      {data && data.bankMenu.length === 0 && (
        <MessageBar intent="warning" layout="multiline">
          <MessageBarBody>
            Belum ada menu yang disetujui ahli gizi. Tambahkan menu di tab Bank Menu, ajukan, lalu minta ahli gizi
            memverifikasi.
          </MessageBarBody>
        </MessageBar>
      )}
      {data && (
        <ul className="flex flex-col divide-y divide-stroke2">
          {tanggalList.map((t) => {
            const d = new Date(`${t}T00:00:00Z`);
            return (
              <li key={t} className="grid grid-cols-1 gap-2 py-3 md:grid-cols-[110px_1fr_1fr]">
                <div className="flex items-baseline gap-2 md:flex-col md:gap-0">
                  <Text weight="semibold">
                    {HARI[d.getUTCDay()]}, {d.getUTCDate()}
                  </Text>
                  <Caption1 className="text-fg3">{NAMA_BULAN[periode.bulan - 1].slice(0, 3)}</Caption1>
                </div>
                {(["pagi", "siang"] as Waktu[]).map((w) => {
                  const r = data.rencana.find(
                    (x) => x.tanggal.slice(0, 10) === t && x.untukWaktu === w && x.jenjang === jenjangFilter
                  );
                  const real = data.realisasi.filter(
                    (x) =>
                      x.tanggal.slice(0, 10) === t &&
                      x.untukWaktu === w &&
                      (jenjangFilter === null || x.jenjang === jenjangFilter)
                  );
                  const opsi = data.bankMenu
                    .filter((b) => (!b.untukWaktu || b.untukWaktu === w) && (!jenjangFilter || !b.jenjang || b.jenjang === jenjangFilter))
                    .map((b) => ({ value: b.id, label: b.nama, description: `v${b.versi}` }));
                  const kunci = `${t}|${w}`;
                  return (
                    <div key={w} className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <Caption1 className="w-12 shrink-0 text-fg3">{w === "pagi" ? "Pagi" : "Siang"}</Caption1>
                        <div className="min-w-0 flex-1">
                          <Select
                            value={r?.bankMenu.id ?? null}
                            onChange={(v) => atur(t, w, v)}
                            options={opsi}
                            placeholder="Belum direncanakan"
                            disabled={busy === kunci || data.bankMenu.length === 0}
                            aria-label={`Rencana ${w} ${t}`}
                          />
                        </div>
                        {busy === kunci && <Spinner size="extra-tiny" />}
                        {r && busy !== kunci && (
                          <Button size="small" appearance="subtle" onClick={() => atur(t, w, null)}>
                            Kosongkan
                          </Button>
                        )}
                      </div>
                      {real.map((x) => (
                        <Caption1 key={x.id} className={`pl-14 ${x.substitusi ? "text-warning" : "text-success"}`}>
                          Realisasi: {x.items.map((i) => i.namaMenu).join(", ")}
                          {x.distribusi[0] && ` (${x.distribusi[0].sekolah.namaSekolah})`}
                          {x.substitusi && (
                            <Badge appearance="tint" color="warning" size="small" shape="rounded" className="ml-1">
                              Substitusi: {labelAlasanSubstitusi(x.alasanSubstitusi)}
                            </Badge>
                          )}
                        </Caption1>
                      ))}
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
