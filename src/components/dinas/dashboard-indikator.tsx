"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  Badge,
  Button,
  Caption1,
  Card,
  Field,
  Input,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Skeleton,
  SkeletonItem,
  Subtitle2,
  Tab,
  TabList,
  Text,
  Title2,
} from "@fluentui/react-components";
import { CalendarDayRegular, CalendarMonthRegular, GlobeRegular, InfoRegular } from "@fluentui/react-icons";
import { Select, type SelectOption } from "@/components/ui/select";
import { SegmentedRadioGroup } from "@/components/ui/radio-group";
import { GrafikBatang, GrafikBatangHorizontal, GrafikGaris } from "@/components/ui/grafik";
import { INDIKATOR, cariIndikator, type TabDashboard } from "@/lib/indikator";

// Dashboard indikator 3 tab (Tema E, UT Des 2026): Harian / Bulanan / Capaian & tren
// antarwilayah. Indikator & definisinya verbatim dari tim (src/lib/indikator.ts) -- tiap
// kartu punya tombol (i) yg menampilkan definisi, periode, satuan, sumber, & cara hitung.
// Dipakai Dinas (dgn filter wilayah/jenjang) & halaman Transparansi publik (agregat saja).

type Nilai = { nilai: number | null; [k: string]: unknown };
type DataHarian = {
  tanggal: string;
  nilai: Record<string, Nilai>;
  ringkas: { pengiriman: number; terkonfirmasi: number };
  perSekolah: {
    namaSekolah: string;
    wilayah: string;
    pengiriman?: number;
    menungguKonfirmasi?: number;
    porsiDikirim: number;
    porsiDiterima: number;
    ketepatan: number | null;
    substitusi?: number;
  }[];
};
type DataBulanan = {
  bulan: number;
  tahun: number;
  nilai: Record<string, Nilai>;
  seri: { tanggal: string; ketepatan: number | null; pemenuhan: number | null; terlambat: number; pengiriman: number }[];
  matriksInsiden: { kategori: string; label: string; ringan: number; sedang: number; berat: number; belumDinilai: number; total: number }[];
  kendala: { id: string; pertanyaan: string; belumDiselesaikan: number; sudahDiselesaikan: number }[];
};
type BarisWilayah = {
  wilayah: string;
  jumlahSekolah: number;
  sekolahTerlayani: number;
  cakupanPenerima: number | null;
  penerimaAktual: number;
  targetPenerima: number;
  cakupanSekolah: number | null;
  ketepatan: number | null;
  pemenuhan: number | null;
  insiden: number;
  insidenTerkonfirmasi: number;
  trenPemenuhan: (number | null)[];
  trenInsiden: number[];
};
type DataWilayah = { bulan: number[]; kelompok: string; nilai: Record<string, Nilai>; wilayah: BarisWilayah[] };

const NAMA_BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const BULAN_OPSI: SelectOption[] = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
].map((label, i) => ({ value: String(i + 1), label }));
const JENJANG_OPSI = [
  { value: "", label: "Semua" },
  { value: "SD", label: "SD" },
  { value: "SMP", label: "SMP" },
  { value: "SMA", label: "SMA" },
];

function fmt(v: number | null | undefined, satuan: string) {
  if (v == null) return "–";
  const s = v.toLocaleString("id-ID", { maximumFractionDigits: 1 });
  return satuan.startsWith("%") ? `${s}%` : s;
}

function wibHariIni() {
  return new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
}

export function InfoIndikator({ tab, kode }: { tab: TabDashboard; kode: string }) {
  const ind = cariIndikator(tab, kode);
  if (!ind) return null;
  return (
    <Popover withArrow positioning="below-end">
      <PopoverTrigger disableButtonEnhancement>
        <Button size="small" appearance="subtle" icon={<InfoRegular />} aria-label={`Definisi ${ind.nama}`} />
      </PopoverTrigger>
      <PopoverSurface className="max-w-xs">
        <div className="flex flex-col gap-1.5">
          <Text weight="semibold">{ind.nama}</Text>
          <Caption1>{ind.definisi}</Caption1>
          <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-xs">
            <dt className="text-fg3">Periode</dt>
            <dd>{ind.periode}</dd>
            <dt className="text-fg3">Satuan</dt>
            <dd>{ind.satuan}</dd>
            <dt className="text-fg3">Sumber</dt>
            <dd>{ind.sumber}</dd>
          </dl>
          <Caption1 className="text-fg3">Cara hitung: {ind.rumus}</Caption1>
        </div>
      </PopoverSurface>
    </Popover>
  );
}

function KartuIndikator({ tab, kode, nilai, catatan }: { tab: TabDashboard; kode: string; nilai: ReactNode; catatan?: ReactNode }) {
  const ind = cariIndikator(tab, kode)!;
  return (
    <Card className="mbg-rise min-w-0 gap-1! p-4!">
      <div className="flex items-start justify-between gap-1">
        <Caption1 className="text-fg3">{ind.nama}</Caption1>
        <InfoIndikator tab={tab} kode={kode} />
      </div>
      <Title2 as="p" className="tabular-nums">
        {nilai}
      </Title2>
      <Caption1 className="text-fg3">
        {catatan ?? (
          <>
            {ind.periode} · {ind.satuan}
          </>
        )}
      </Caption1>
    </Card>
  );
}

function Bagian({ judul, kode, tab, children }: { judul: string; kode?: string; tab?: TabDashboard; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-fluent-l border border-stroke2 p-4">
      <div className="flex items-center justify-between gap-2">
        <Subtitle2 as="h3">{judul}</Subtitle2>
        {kode && tab && <InfoIndikator tab={tab} kode={kode} />}
      </div>
      {children}
    </section>
  );
}

function Memuat() {
  return (
    <Skeleton aria-label="Memuat indikator" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <SkeletonItem key={i} size={96} shape="rectangle" />
      ))}
    </Skeleton>
  );
}

function useData<T>(url: string) {
  const [data, setData] = useState<{ url: string; isi: T } | null>(null);
  useEffect(() => {
    let batal = false;
    fetch(url)
      .then((r) => r.json())
      .then((d) => {
        if (!batal) setData({ url, isi: d });
      });
    return () => {
      batal = true;
    };
  }, [url]);
  return data?.url === url ? data.isi : null;
}

function TabHarian({ base, filter }: { base: string; filter: string }) {
  const [tanggal, setTanggal] = useState(wibHariIni);
  const d = useData<DataHarian>(`${base}?tab=harian&tanggal=${tanggal}${filter}`);
  const v = d?.nilai;
  return (
    <div className="flex flex-col gap-4">
      <Field label="Tanggal" className="max-w-48">
        <Input type="date" value={tanggal} onChange={(_, x) => x.value && setTanggal(x.value)} />
      </Field>
      {!d && <Memuat />}
      {d && v && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <KartuIndikator
              tab="harian"
              kode="ketepatan"
              nilai={fmt(v.ketepatan.nilai, "%")}
              catatan={`${v.ketepatan.pembilang ?? 0} dari ${v.ketepatan.penyebut ?? 0} pengiriman terkonfirmasi`}
            />
            <KartuIndikator tab="harian" kode="pemenuhan" nilai={fmt(v.pemenuhan.nilai, "%")} />
            <KartuIndikator tab="harian" kode="porsiDikirim" nilai={fmt(v.porsiDikirim.nilai, "Porsi")} catatan={`${d.ringkas.pengiriman} pengiriman`} />
            <KartuIndikator
              tab="harian"
              kode="porsiDiterima"
              nilai={fmt(v.porsiDiterima.nilai, "Porsi")}
              catatan={`${d.ringkas.terkonfirmasi} dari ${d.ringkas.pengiriman} pengiriman dikonfirmasi`}
            />
            <KartuIndikator
              tab="harian"
              kode="kasusTerbuka"
              nilai={fmt(v.kasusTerbuka.nilai, "Kasus")}
              catatan={`termasuk ${String(v.kasusTerbuka.insiden ?? 0)} insiden`}
            />
            <KartuIndikator
              tab="harian"
              kode="substitusi"
              nilai={fmt(v.substitusi.nilai, "Kasus")}
              catatan={`${fmt(v.substitusi.persen as number | null, "%")} dari ${String(v.substitusi.penyebut ?? 0)} menu`}
            />
          </div>
          <Bagian judul="Rekap per sekolah">
            {d.perSekolah.length === 0 ? (
              <Caption1 className="text-fg3">Tidak ada pengiriman pada tanggal ini.</Caption1>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr className="text-left text-fg3">
                      <th className="py-1.5 font-normal">Sekolah</th>
                      <th className="py-1.5 font-normal">Wilayah</th>
                      <th className="py-1.5 text-right font-normal">Porsi dikirim</th>
                      <th className="py-1.5 text-right font-normal">Porsi diterima</th>
                      <th className="py-1.5 text-right font-normal">Ketepatan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.perSekolah.map((r) => (
                      <tr key={r.namaSekolah} className="border-t border-stroke2">
                        <td className="py-1.5">
                          {r.namaSekolah}
                          {!!r.menungguKonfirmasi && (
                            <Badge appearance="tint" color="informative" size="small" shape="rounded" className="ml-1.5">
                              {r.menungguKonfirmasi} menunggu konfirmasi
                            </Badge>
                          )}
                        </td>
                        <td className="py-1.5 text-fg2">{r.wilayah}</td>
                        <td className="py-1.5 text-right tabular-nums">{r.porsiDikirim.toLocaleString("id-ID")}</td>
                        <td className="py-1.5 text-right tabular-nums">{r.porsiDiterima.toLocaleString("id-ID")}</td>
                        <td className="py-1.5 text-right tabular-nums">{fmt(r.ketepatan, "%")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Bagian>
        </>
      )}
    </div>
  );
}

// Bulan/tahun berjalan menurut WIB (dipanggil hanya dari initializer useState).
function sekarangWib() {
  return new Date(Date.now() + 7 * 3600_000);
}

function TabBulanan({ base, filter, tambahan }: { base: string; filter: string; tambahan?: ReactNode }) {
  const [bulan, setBulan] = useState(() => String(sekarangWib().getUTCMonth() + 1));
  const [tahun, setTahun] = useState(() => String(sekarangWib().getUTCFullYear()));
  const d = useData<DataBulanan>(`${base}?tab=bulanan&bulan=${bulan}&tahun=${tahun}${filter}`);
  const v = d?.nilai;
  const labelTgl = (t: string) => String(Number(t.slice(8, 10)));
  const ketTgl = (t: string) =>
    new Date(`${t}T00:00:00Z`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const tren = v?.trenTerlambat as { nilai: number; sebelumnya: number; perubahanPersen: number | null } | undefined;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <Field label="Bulan" className="w-44">
          <Select value={bulan} onChange={(x) => x && setBulan(x)} options={BULAN_OPSI} aria-label="Bulan" />
        </Field>
        <Field label="Tahun" className="w-28">
          <Input type="number" defaultValue={tahun} onChange={(_, x) => x.value.length === 4 && setTahun(x.value)} />
        </Field>
      </div>
      {!d && <Memuat />}
      {d && v && tren && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KartuIndikator tab="bulanan" kode="rataKetepatan" nilai={fmt(v.rataKetepatan.nilai, "%")} />
            <KartuIndikator
              tab="bulanan"
              kode="trenTerlambat"
              nilai={`${tren.nilai} kasus`}
              catatan={
                tren.perubahanPersen == null
                  ? `Bulan lalu: ${tren.sebelumnya} kasus`
                  : `${tren.perubahanPersen > 0 ? "Naik" : tren.perubahanPersen < 0 ? "Turun" : "Tetap"} ${Math.abs(tren.perubahanPersen)}% dari bulan lalu (${tren.sebelumnya})`
              }
            />
            <KartuIndikator tab="bulanan" kode="rataPemenuhan" nilai={fmt(v.rataPemenuhan.nilai, "%")} />
            <KartuIndikator
              tab="bulanan"
              kode="tingkatSubstitusi"
              nilai={fmt(v.tingkatSubstitusi.nilai, "%")}
              catatan={`${String(v.tingkatSubstitusi.jumlah ?? 0)} dari ${String(v.tingkatSubstitusi.penyebut ?? 0)} menu`}
            />
            <KartuIndikator
              tab="bulanan"
              kode="penyelesaian"
              nilai={fmt(v.penyelesaian.nilai, "%")}
              catatan={`${String(v.penyelesaian.selesai ?? 0)} dari ${String(v.penyelesaian.total ?? 0)} kasus`}
            />
            <KartuIndikator
              tab="bulanan"
              kode="insiden"
              nilai={`${v.insiden.nilai ?? 0} kasus`}
              catatan={`${String(v.insiden.terkonfirmasi ?? 0)} terkonfirmasi · ${String(v.insiden.laporanAwal ?? 0)} laporan awal`}
            />
            <KartuIndikator
              tab="bulanan"
              kode="refleksi"
              nilai={fmt(v.refleksi.nilai, "%")}
              catatan={`${String(v.refleksi.sekolahMengisi ?? 0)} dari ${String(v.refleksi.totalSekolah ?? 0)} sekolah mengisi refleksi`}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Bagian judul="Ketepatan waktu distribusi per hari (%)" kode="rataKetepatan" tab="bulanan">
              <GrafikGaris
                data={d.seri.map((s) => ({ label: labelTgl(s.tanggal), keterangan: ketTgl(s.tanggal), nilai: s.ketepatan }))}
                satuan="%"
                maks={100}
                ariaLabel="Grafik garis ketepatan waktu distribusi per hari"
                judulTabel={["Tanggal", "Ketepatan"]}
              />
            </Bagian>
            <Bagian judul="Pengiriman terlambat per hari (kasus)" kode="trenTerlambat" tab="bulanan">
              <GrafikBatang
                data={d.seri.map((s) => ({ label: labelTgl(s.tanggal), keterangan: ketTgl(s.tanggal), nilai: s.terlambat }))}
                satuan="kasus"
                ariaLabel="Grafik batang jumlah pengiriman terlambat per hari"
                judulTabel={["Tanggal", "Terlambat"]}
              />
            </Bagian>
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Bagian judul="Insiden per jenis & tingkat keparahan" kode="insiden" tab="bulanan">
              {d.matriksInsiden.length === 0 ? (
                <Caption1 className="text-fg3">Tidak ada laporan insiden di bulan ini.</Caption1>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-fg3">
                        <th className="py-1 font-normal">Jenis</th>
                        <th className="py-1 text-right font-normal">Ringan</th>
                        <th className="py-1 text-right font-normal">Sedang</th>
                        <th className="py-1 text-right font-normal">Berat</th>
                        <th className="py-1 text-right font-normal">Belum dinilai</th>
                        <th className="py-1 text-right font-normal">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.matriksInsiden.map((r) => (
                        <tr key={r.kategori} className="border-t border-stroke2 tabular-nums">
                          <td className="py-1">{r.label}</td>
                          <td className="py-1 text-right">{r.ringan}</td>
                          <td className="py-1 text-right">{r.sedang}</td>
                          <td className="py-1 text-right">{r.berat}</td>
                          <td className="py-1 text-right">{r.belumDinilai}</td>
                          <td className="py-1 text-right font-semibold">{r.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Bagian>
            <Bagian judul="Rekap refleksi: kendala" kode="refleksi" tab="bulanan">
              <ul className="flex flex-col gap-1.5">
                {d.kendala.map((k) => (
                  <li key={k.id} className="flex items-start justify-between gap-3 text-sm">
                    <span className="text-fg2">{k.pertanyaan}</span>
                    <span className="shrink-0 tabular-nums text-fg3">
                      {k.belumDiselesaikan} belum · {k.sudahDiselesaikan} sudah diselesaikan
                    </span>
                  </li>
                ))}
              </ul>
            </Bagian>
          </div>
          {tambahan}
        </>
      )}
    </div>
  );
}

function TabWilayah({ base, filter, publik }: { base: string; filter: string; publik: boolean }) {
  const [tahun, setTahun] = useState(() => String(sekarangWib().getUTCFullYear()));
  const [triwulan, setTriwulan] = useState(() => String(Math.floor(sekarangWib().getUTCMonth() / 3) + 1));
  const [kelompok, setKelompok] = useState("kabupatenKota");
  const d = useData<DataWilayah>(
    `${base}?tab=wilayah&tahun=${tahun}&triwulan=${triwulan}${publik ? "" : `&kelompok=${kelompok}`}${filter}`
  );
  const v = d?.nilai;
  const urut = [...(d?.wilayah ?? [])];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Tahun" className="w-28">
          <Input type="number" defaultValue={tahun} onChange={(_, x) => x.value.length === 4 && setTahun(x.value)} />
        </Field>
        <SegmentedRadioGroup
          label="Periode"
          value={triwulan}
          onChange={setTriwulan}
          options={[
            { value: "1", label: "TW I" },
            { value: "2", label: "TW II" },
            { value: "3", label: "TW III" },
            { value: "4", label: "TW IV" },
            { value: "0", label: "Setahun" },
          ]}
        />
        {!publik && (
          <SegmentedRadioGroup
            label="Bandingkan per"
            value={kelompok}
            onChange={setKelompok}
            options={[
              { value: "kabupatenKota", label: "Kabupaten/Kota" },
              { value: "provinsi", label: "Provinsi" },
            ]}
          />
        )}
      </div>
      {!d && <Memuat />}
      {d && v && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <KartuIndikator
              tab="wilayah"
              kode="cakupanPenerima"
              nilai={fmt(v.cakupanPenerima.nilai, "%")}
              catatan={`${Number(v.cakupanPenerima.pembilang ?? 0).toLocaleString("id-ID")} dari ${Number(v.cakupanPenerima.penyebut ?? 0).toLocaleString("id-ID")} siswa sasaran`}
            />
            <KartuIndikator
              tab="wilayah"
              kode="cakupanSekolah"
              nilai={fmt(v.cakupanSekolah.nilai, "%")}
              catatan={`${String(v.cakupanSekolah.pembilang ?? 0)} dari ${String(v.cakupanSekolah.penyebut ?? 0)} sekolah`}
            />
            <KartuIndikator tab="wilayah" kode="kinerjaDistribusi" nilai={fmt(v.kinerjaDistribusi.nilai, "%")} catatan="Ketepatan seluruh wilayah" />
            <KartuIndikator tab="wilayah" kode="trenPemenuhan" nilai={fmt(v.trenPemenuhan.nilai, "%")} catatan="Pemenuhan porsi periode ini" />
            <KartuIndikator
              tab="wilayah"
              kode="trenInsiden"
              nilai={`${v.trenInsiden.nilai ?? 0} kasus`}
              catatan={publik ? "Insiden terkonfirmasi" : "Seluruh laporan insiden"}
            />
            <KartuIndikator tab="wilayah" kode="capaianWilayah" nilai={`${v.capaianWilayah.nilai ?? 0} wilayah`} catatan="Dibandingkan di tabel bawah" />
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Bagian judul="Ketepatan distribusi antarwilayah (%)" kode="kinerjaDistribusi" tab="wilayah">
              <GrafikBatangHorizontal
                data={[...urut]
                  .sort((a, b) => (b.ketepatan ?? -1) - (a.ketepatan ?? -1))
                  .map((w) => ({ label: w.wilayah, nilai: w.ketepatan }))}
                satuan="%"
                maks={100}
                ariaLabel="Grafik batang ketepatan distribusi per wilayah"
              />
            </Bagian>
            <Bagian judul="Cakupan sekolah terlayani antarwilayah (%)" kode="cakupanSekolah" tab="wilayah">
              <GrafikBatangHorizontal
                data={[...urut]
                  .sort((a, b) => (b.cakupanSekolah ?? -1) - (a.cakupanSekolah ?? -1))
                  .map((w) => ({ label: w.wilayah, nilai: w.cakupanSekolah }))}
                satuan="%"
                maks={100}
                ariaLabel="Grafik batang cakupan sekolah terlayani per wilayah"
              />
            </Bagian>
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Bagian judul="Tren pemenuhan porsi (%)" kode="trenPemenuhan" tab="wilayah">
              <GrafikGaris
                data={d.bulan.map((b, i) => {
                  const vals = urut.map((w) => w.trenPemenuhan[i]).filter((x): x is number => x != null);
                  return { label: NAMA_BULAN[b - 1], nilai: vals.length ? Math.round((vals.reduce((a, c) => a + c, 0) / vals.length) * 10) / 10 : null };
                })}
                satuan="%"
                maks={100}
                ariaLabel="Grafik garis tren pemenuhan porsi per bulan"
                judulTabel={["Bulan", "Pemenuhan (rata-rata wilayah)"]}
              />
            </Bagian>
            <Bagian judul={publik ? "Tren insiden terkonfirmasi (kasus)" : "Tren insiden (kasus)"} kode="trenInsiden" tab="wilayah">
              <GrafikBatang
                data={d.bulan.map((b, i) => ({ label: NAMA_BULAN[b - 1], nilai: urut.reduce((a, w) => a + (w.trenInsiden[i] ?? 0), 0) }))}
                satuan="kasus"
                ariaLabel="Grafik batang jumlah insiden per bulan"
                judulTabel={["Bulan", "Insiden"]}
              />
            </Bagian>
          </div>
          <Bagian judul="Capaian layanan per wilayah" kode="capaianWilayah" tab="wilayah">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="text-left text-fg3">
                    <th className="py-1.5 font-normal">Wilayah</th>
                    <th className="py-1.5 text-right font-normal">Cakupan penerima</th>
                    <th className="py-1.5 text-right font-normal">Sekolah terlayani</th>
                    <th className="py-1.5 text-right font-normal">Ketepatan</th>
                    <th className="py-1.5 text-right font-normal">Pemenuhan porsi</th>
                    {d.bulan.map((b) => (
                      <th key={b} className="py-1.5 text-right font-normal">
                        Pemenuhan {NAMA_BULAN[b - 1]}
                      </th>
                    ))}
                    <th className="py-1.5 text-right font-normal">Insiden</th>
                  </tr>
                </thead>
                <tbody>
                  {urut.map((w) => (
                    <tr key={w.wilayah} className="border-t border-stroke2 tabular-nums">
                      <td className="py-1.5">{w.wilayah}</td>
                      <td className="py-1.5 text-right">{fmt(w.cakupanPenerima, "%")}</td>
                      <td className="py-1.5 text-right">
                        {w.sekolahTerlayani}/{w.jumlahSekolah}
                      </td>
                      <td className="py-1.5 text-right">{fmt(w.ketepatan, "%")}</td>
                      <td className="py-1.5 text-right">{fmt(w.pemenuhan, "%")}</td>
                      {w.trenPemenuhan.map((x, i) => (
                        <td key={i} className="py-1.5 text-right">
                          {fmt(x, "%")}
                        </td>
                      ))}
                      <td className="py-1.5 text-right">
                        {w.insiden}
                        {!publik && w.insiden > 0 && <span className="text-fg3"> ({w.insidenTerkonfirmasi} terkonfirmasi)</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Caption1 className="text-fg3">
              Wilayah diambil dari isian provinsi/kabupaten-kota sekolah. Sekolah yang belum diisi masuk &quot;Belum diatur&quot;.
            </Caption1>
          </Bagian>
        </>
      )}
    </div>
  );
}

export function DashboardIndikator({ publik = false, tambahanBulanan }: { publik?: boolean; tambahanBulanan?: ReactNode }) {
  const [tab, setTab] = useState<TabDashboard>("harian");
  const [provinsi, setProvinsi] = useState("");
  const [kabupatenKota, setKabupatenKota] = useState("");
  const [jenjang, setJenjang] = useState("");
  const [filterAktif, setFilterAktif] = useState("");
  const base = publik ? "/api/publik/stats" : "/api/dinas/dashboard";

  function terapkan(next?: { jenjang?: string }) {
    const p = new URLSearchParams();
    if (provinsi.trim()) p.set("provinsi", provinsi.trim());
    if (kabupatenKota.trim()) p.set("kabupatenKota", kabupatenKota.trim());
    const j = next?.jenjang ?? jenjang;
    if (j) p.set("jenjang", j);
    const s = p.toString();
    setFilterAktif(s ? `&${s}` : "");
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="-mx-1 overflow-x-auto">
        <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as TabDashboard)}>
          <Tab value="harian" icon={<CalendarDayRegular />}>
            Harian
          </Tab>
          <Tab value="bulanan" icon={<CalendarMonthRegular />}>
            Bulanan
          </Tab>
          <Tab value="wilayah" icon={<GlobeRegular />}>
            Capaian & tren antarwilayah
          </Tab>
        </TabList>
      </div>
      <Caption1 className="text-fg3">
        {INDIKATOR[tab].length} indikator resmi. Tekan <InfoRegular className="align-middle" /> untuk melihat definisi, periode,
        satuan, dan sumber data.
      </Caption1>
      {!publik && (
        <div className="grid grid-cols-1 gap-3 rounded-fluent-l bg-bg2 p-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
          <Field label="Provinsi">
            <Input value={provinsi} onChange={(_, d) => setProvinsi(d.value)} onBlur={() => terapkan()} placeholder="Semua" />
          </Field>
          <Field label="Kabupaten/Kota">
            <Input value={kabupatenKota} onChange={(_, d) => setKabupatenKota(d.value)} onBlur={() => terapkan()} placeholder="Semua" />
          </Field>
          <SegmentedRadioGroup
            label="Jenjang"
            value={jenjang}
            onChange={(j) => {
              setJenjang(j);
              terapkan({ jenjang: j });
            }}
            options={JENJANG_OPSI}
          />
        </div>
      )}
      {tab === "harian" && <TabHarian base={base} filter={filterAktif} />}
      {tab === "bulanan" && <TabBulanan base={base} filter={filterAktif} tambahan={tambahanBulanan} />}
      {tab === "wilayah" && <TabWilayah base={base} filter={filterAktif} publik={publik} />}
    </div>
  );
}
