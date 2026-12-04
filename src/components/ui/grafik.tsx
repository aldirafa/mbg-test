"use client";

import { useEffect, useId, useState } from "react";
import { Caption1 } from "@fluentui/react-components";
import { Expandable } from "@/components/ui/expandable";

// Grafik SVG ringan tanpa library (Tema E, Dashboard Dinas). Mengikuti panduan dataviz:
// satu seri = satu warna (--viz-series-1, divalidasi light/dark), garis 2px, ujung batang
// membulat 4px di sisi data, grid samar, hover = tooltip, dan selalu ada tampilan tabel.
// Judul grafik dari pemanggil sudah menamai serinya, jadi tanpa kotak legenda.

export type TitikGrafik = { label: string; nilai: number | null; keterangan?: string };

type Props = {
  data: TitikGrafik[];
  satuan?: string;
  // Batas atas sumbu Y (mis. 100 utk persen). Default: nilai maksimum dibulatkan.
  maks?: number;
  tinggi?: number;
  ariaLabel: string;
  judulTabel?: [string, string];
};

// Lebar grafik = lebar kontainer sebenarnya (px), supaya teks sumbu tetap 11px di layar HP
// (viewBox tetap 640 akan mengecilkan teks jadi ~5px di layar 320px).
function useLebar(awal = 640) {
  // Callback ref (bukan useRef) supaya ikut terpasang bila elemen baru muncul belakangan,
  // mis. data awalnya kosong lalu terisi.
  const [el, ref] = useState<HTMLDivElement | null>(null);
  const [w, setW] = useState(awal);
  useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const lebar = Math.round(e.contentRect.width);
      if (lebar > 0) setW(lebar);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [ref, w] as const;
}

const PAD = { atas: 12, kanan: 12, bawah: 28, kiri: 40 };

function format(n: number, satuan?: string) {
  const s = Number.isInteger(n) ? n.toLocaleString("id-ID") : n.toLocaleString("id-ID", { maximumFractionDigits: 1 });
  return satuan === "%" ? `${s}%` : satuan ? `${s} ${satuan}` : s;
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const m = v / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

function Tooltip({ x, W, judul, isi }: { x: number; W: number; judul: string; isi: string }) {
  // Posisi X dalam koordinat viewBox -> persen, supaya ikut skala responsif; dijaga
  // tetap di dalam area grafik.
  const persenX = Math.min(88, Math.max(12, (x / W) * 100));
  return (
    <div
      role="presentation"
      className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-fluent-m border border-stroke2 bg-bg1 px-2 py-1 text-xs shadow-md"
      style={{ left: `${persenX}%` }}
    >
      <div className="text-fg3">{judul}</div>
      <div className="font-semibold text-fg1">{isi}</div>
    </div>
  );
}

function Tabel({ data, satuan, judul }: { data: TitikGrafik[]; satuan?: string; judul: [string, string] }) {
  return (
    <Expandable summary="Lihat sebagai tabel">
      <div className="max-h-64 overflow-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-fg3">
              <th className="py-1 font-normal">{judul[0]}</th>
              <th className="py-1 text-right font-normal">{judul[1]}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-t border-stroke2">
                <td className="py-1">{d.label}</td>
                <td className="py-1 text-right tabular-nums">{d.nilai == null ? "–" : format(d.nilai, satuan)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Expandable>
  );
}

function Sumbu({ maks, satuan, tinggi, W }: { maks: number; satuan?: string; tinggi: number; W: number }) {
  const ticks = [0, 0.5, 1].map((f) => f * maks);
  const plotH = tinggi - PAD.atas - PAD.bawah;
  return (
    <g aria-hidden>
      {ticks.map((t) => {
        const y = PAD.atas + plotH - (t / maks) * plotH;
        return (
          <g key={t}>
            <line x1={PAD.kiri} x2={W - PAD.kanan} y1={y} y2={y} stroke="var(--color-stroke2)" strokeWidth={1} strokeDasharray={t === 0 ? undefined : "2 4"} />
            <text x={PAD.kiri - 6} y={y + 4} textAnchor="end" fontSize={11} fill="var(--color-fg3)">
              {format(Math.round(t * 10) / 10, satuan === "%" ? "%" : undefined)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

// Label sumbu X: tampilkan secukupnya supaya tidak bertabrakan (±1 label per 48px).
function labelX(i: number, n: number, W: number) {
  const muat = Math.max(2, Math.floor((W - PAD.kiri - PAD.kanan) / 48));
  const langkah = Math.ceil(n / Math.min(8, muat));
  return i % langkah === 0 || i === n - 1;
}

export function GrafikBatang({ data, satuan, maks, tinggi = 180, ariaLabel, judulTabel = ["Label", "Nilai"] }: Props) {
  const [aktif, setAktif] = useState<number | null>(null);
  const [ref, W] = useLebar();
  const nilaiMaks = maks ?? niceMax(Math.max(0, ...data.map((d) => d.nilai ?? 0)));
  const plotW = W - PAD.kiri - PAD.kanan;
  const plotH = tinggi - PAD.atas - PAD.bawah;
  const slot = plotW / Math.max(data.length, 1);
  const lebar = Math.max(2, Math.min(28, slot - 2));
  if (!data.length) return <Caption1 className="text-fg3">Belum ada data di periode ini.</Caption1>;
  const a = aktif != null ? data[aktif] : null;
  return (
    <div className="flex flex-col gap-1">
      <div className="relative" ref={ref}>
        <svg viewBox={`0 0 ${W} ${tinggi}`} className="h-auto w-full" role="img" aria-label={ariaLabel} onMouseLeave={() => setAktif(null)}>
          <Sumbu maks={nilaiMaks} satuan={satuan} tinggi={tinggi} W={W} />
          {data.map((d, i) => {
            const cx = PAD.kiri + slot * i + slot / 2;
            const h = d.nilai ? (Math.min(d.nilai, nilaiMaks) / nilaiMaks) * plotH : 0;
            const y = PAD.atas + plotH - h;
            const r = Math.min(4, lebar / 2, h);
            return (
              <g key={d.label}>
                {h > 0 && (
                  <path
                    d={`M${cx - lebar / 2},${PAD.atas + plotH} V${y + r} Q${cx - lebar / 2},${y} ${cx - lebar / 2 + r},${y} H${cx + lebar / 2 - r} Q${cx + lebar / 2},${y} ${cx + lebar / 2},${y + r} V${PAD.atas + plotH} Z`}
                    fill="var(--viz-series-1)"
                    opacity={aktif == null || aktif === i ? 1 : 0.45}
                  />
                )}
                {labelX(i, data.length, W) && (
                  <text x={cx} y={tinggi - 8} textAnchor="middle" fontSize={11} fill="var(--color-fg3)">
                    {d.label}
                  </text>
                )}
                {/* target hover lebih besar dari batangnya */}
                <rect x={cx - slot / 2} y={PAD.atas} width={slot} height={plotH} fill="transparent" onMouseEnter={() => setAktif(i)} />
              </g>
            );
          })}
        </svg>
        {a && aktif != null && (
          <Tooltip
            W={W}
            x={PAD.kiri + slot * aktif + slot / 2}
            judul={a.keterangan ?? a.label}
            isi={a.nilai == null ? "Tidak ada data" : format(a.nilai, satuan)}
          />
        )}
      </div>
      <Tabel data={data} satuan={satuan} judul={judulTabel} />
    </div>
  );
}

export function GrafikGaris({ data, satuan, maks, tinggi = 180, ariaLabel, judulTabel = ["Label", "Nilai"] }: Props) {
  const [aktif, setAktif] = useState<number | null>(null);
  const [ref, W] = useLebar();
  const id = useId();
  const nilaiMaks = maks ?? niceMax(Math.max(0, ...data.map((d) => d.nilai ?? 0)));
  const plotW = W - PAD.kiri - PAD.kanan;
  const plotH = tinggi - PAD.atas - PAD.bawah;
  if (!data.length) return <Caption1 className="text-fg3">Belum ada data di periode ini.</Caption1>;
  const x = (i: number) => PAD.kiri + (data.length === 1 ? plotW / 2 : (plotW * i) / (data.length - 1));
  const y = (v: number) => PAD.atas + plotH - (Math.min(v, nilaiMaks) / nilaiMaks) * plotH;
  // Titik kosong memutus garis (tidak diinterpolasi).
  const segmen: string[] = [];
  let cur = "";
  data.forEach((d, i) => {
    if (d.nilai == null) {
      if (cur) segmen.push(cur);
      cur = "";
      return;
    }
    cur += `${cur ? "L" : "M"}${x(i)},${y(d.nilai)} `;
  });
  if (cur) segmen.push(cur);
  const a = aktif != null ? data[aktif] : null;
  const slot = plotW / Math.max(data.length - 1, 1);
  return (
    <div className="flex flex-col gap-1">
      <div className="relative" ref={ref}>
        <svg viewBox={`0 0 ${W} ${tinggi}`} className="h-auto w-full" role="img" aria-label={ariaLabel} onMouseLeave={() => setAktif(null)}>
          <Sumbu maks={nilaiMaks} satuan={satuan} tinggi={tinggi} W={W} />
          {aktif != null && <line x1={x(aktif)} x2={x(aktif)} y1={PAD.atas} y2={PAD.atas + plotH} stroke="var(--color-stroke1)" strokeWidth={1} />}
          {segmen.map((d, i) => (
            <path key={`${id}${i}`} d={d} fill="none" stroke="var(--viz-series-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {data.map((d, i) =>
            d.nilai == null ? null : (
              <circle
                key={d.label}
                cx={x(i)}
                cy={y(d.nilai)}
                r={aktif === i ? 5 : data.length <= 12 ? 4 : 0}
                fill="var(--viz-series-1)"
                stroke="var(--color-bg1)"
                strokeWidth={2}
              />
            )
          )}
          {data.map(
            (d, i) =>
              labelX(i, data.length, W) && (
                <text key={`l${d.label}`} x={x(i)} y={tinggi - 8} textAnchor="middle" fontSize={11} fill="var(--color-fg3)">
                  {d.label}
                </text>
              )
          )}
          {data.map((d, i) => (
            <rect key={`h${d.label}`} x={x(i) - slot / 2} y={PAD.atas} width={slot} height={plotH} fill="transparent" onMouseEnter={() => setAktif(i)} />
          ))}
        </svg>
        {a && aktif != null && (
          <Tooltip W={W} x={x(aktif)} judul={a.keterangan ?? a.label} isi={a.nilai == null ? "Tidak ada data" : format(a.nilai, satuan)} />
        )}
      </div>
      <Tabel data={data} satuan={satuan} judul={judulTabel} />
    </div>
  );
}

// Batang horizontal utk perbandingan antarwilayah (label panjang muat di kiri). Nilai
// tertulis di ujung batang (teks pakai token teks, bukan warna seri).
export function GrafikBatangHorizontal({ data, satuan, maks, ariaLabel, judulTabel = ["Wilayah", "Nilai"] }: Omit<Props, "tinggi">) {
  const nilaiMaks = maks ?? niceMax(Math.max(0, ...data.map((d) => d.nilai ?? 0)));
  if (!data.length) return <Caption1 className="text-fg3">Belum ada data di periode ini.</Caption1>;
  return (
    <div className="flex flex-col gap-1">
      <ul className="flex flex-col gap-1.5" role="img" aria-label={ariaLabel}>
        {data.map((d) => (
          <li key={d.label} className="grid grid-cols-[minmax(6rem,10rem)_1fr_auto] items-center gap-2" title={d.keterangan}>
            <Caption1 className="truncate text-fg2">{d.label}</Caption1>
            <div className="h-3 w-full">
              {d.nilai != null && d.nilai > 0 && (
                <div
                  className="h-3 rounded-r-[4px]"
                  style={{ width: `${(Math.min(d.nilai, nilaiMaks) / nilaiMaks) * 100}%`, background: "var(--viz-series-1)" }}
                />
              )}
            </div>
            <Caption1 className="w-14 text-right tabular-nums text-fg1">{d.nilai == null ? "–" : format(d.nilai, satuan)}</Caption1>
          </li>
        ))}
      </ul>
      <Tabel data={data} satuan={satuan} judul={judulTabel} />
    </div>
  );
}
