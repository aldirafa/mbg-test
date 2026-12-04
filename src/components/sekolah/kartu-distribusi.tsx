"use client";

import { useState } from "react";
import {
  Badge,
  Body1,
  Button,
  Caption1,
  Divider,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  Spinner,
  SpinButton,
  Subtitle2,
  Text,
  Textarea,
  type BadgeProps,
} from "@fluentui/react-components";
import {
  ArrowRightRegular,
  BoxCheckmarkRegular,
  CalendarRegular,
  ChatWarningRegular,
  CheckmarkCircleRegular,
  CheckmarkRegular,
  ClockRegular,
  CopyRegular,
  DismissCircleRegular,
  DismissRegular,
  EditRegular,
  HistoryRegular,
  SaveRegular,
  SendRegular,
  FoodRegular,
  ShareRegular,
  VehicleTruckProfileRegular,
} from "@fluentui/react-icons";
import { LabeledCheckbox } from "@/components/ui/checkbox";
import { Expandable } from "@/components/ui/expandable";
import { SectionCard } from "@/components/ui/section-card";
import { StatusChip } from "@/components/ui/status-chip";
import { useAppToast } from "@/components/ui/toast";
import { useDraft } from "@/components/ui/use-draft";
import { TrackingDistribusiView } from "@/components/tracking-distribusi";
import type { TrackingDistribusi } from "@/lib/tracking";
import { RingkasanGiziSiklus } from "@/components/gizi-siklus-summary";
import { CHECKLIST_BGN } from "@/lib/bgn-checklist";
import { TZ_TIMEZONE, isoKeTanggalJam, tanggalJamSekarang, tanggalJamTzKeIso } from "@/lib/waktu";
import type { JenjangBgn } from "@/lib/bgn";
import { LABEL_SUMBER_GIZI, type SumberGizi } from "@/lib/sumber-gizi";
import {
  LABEL_KETEPATAN_WAKTU,
  hitungKetepatan,
  normalisasiZona,
  teksSelisihJadwal,
  type KlasifikasiKetepatanWaktu,
} from "@/lib/ketepatan-waktu";
import { rekonsiliasi, type HasilRekonsiliasi } from "@/lib/rekonsiliasi";
import { BATAS_JAM_BGN, LABEL_FIELD_KOREKSI, FIELD_KOREKSI, type DataKoreksi } from "@/lib/penerimaan";

type MenuItemData = {
  id: string;
  siklus: number;
  namaMenu: string;
  sumber: SumberGizi | null;
  energi: number;
  karbohidrat: number;
  lemak: number;
  proteinHewani: number;
  proteinNabati: number;
};

export type KoreksiData = {
  id: string;
  status: string;
  alasan: string;
  dataLama: DataKoreksi;
  dataUsulan: DataKoreksi;
  catatanKeputusan: string | null;
  createdAt: string;
  diputuskanAt: string | null;
};

export type DistribusiSekolah = {
  id: string;
  status: string;
  waktuKirim: string | null;
  waktuTerima: string | null;
  ketepatanWaktu: KlasifikasiKetepatanWaktu | null;
  jadwalTerima: string | null;
  terlambatMenit: number | null;
  porsiDiterima: number | null;
  porsiDiterimaUmum: number | null;
  porsiDiterimaKhusus: number | null;
  layakCount: number | null;
  tidakLayakCount: number | null;
  checklistBgn: Record<string, boolean> | null;
  catatan: string | null;
  koreksi: KoreksiData[];
  dibagikanAt?: string | null;
  // Tema D: lacak tahapan distribusi + info perubahan menu.
  tracking?: TrackingDistribusi;
  menu: {
    tanggal: string;
    deskripsi: string | null;
    jumlahPorsi: number;
    porsiUmum: number | null;
    porsiKhusus: number | null;
    untukWaktu: "pagi" | "siang" | null;
    jenjang: JenjangBgn | null;
    nomorMenu: number | null;
    fotoUrl: string | null;
    items: MenuItemData[];
    sppg: { namaSppg: string };
  };
};

export type JadwalSekolah = { pagi: string | null; siang: string | null; zonaWaktu: string };

const KETEPATAN_COLOR: Record<KlasifikasiKetepatanWaktu, BadgeProps["color"]> = {
  tepat_waktu: "success",
  terlambat_ringan: "warning",
  terlambat_berat: "danger",
};

type IsianPorsi = {
  tanggal: string;
  jam: string;
  porsiDiterimaUmum: string;
  porsiDiterimaKhusus: string;
  layakCount: string;
  tidakLayakCount: string;
};

type KonfirmasiDraft = IsianPorsi & { checklist: Record<string, boolean> };

const dikirimUmum = (d: DistribusiSekolah) => d.menu.porsiUmum ?? (d.menu.porsiKhusus == null ? d.menu.jumlahPorsi : 0);
const dikirimKhusus = (d: DistribusiSekolah) => d.menu.porsiKhusus ?? 0;

function draftAwal(d: DistribusiSekolah, zona: string): KonfirmasiDraft {
  const { tanggal, jam } = tanggalJamSekarang(TZ_TIMEZONE[normalisasiZona(zona)]);
  return {
    tanggal,
    jam,
    porsiDiterimaUmum: String(dikirimUmum(d)),
    porsiDiterimaKhusus: String(dikirimKhusus(d)),
    layakCount: "",
    tidakLayakCount: "",
    checklist: {},
  };
}

const angka = (v: string) => (v === "" ? NaN : Number(v));

function hitungRekon(d: DistribusiSekolah, isian: IsianPorsi): HasilRekonsiliasi | null {
  const nilai = [isian.porsiDiterimaUmum, isian.porsiDiterimaKhusus, isian.layakCount, isian.tidakLayakCount].map(angka);
  if (!nilai.every(Number.isFinite)) return null;
  return rekonsiliasi({
    dikirimUmum: dikirimUmum(d),
    dikirimKhusus: dikirimKhusus(d),
    diterimaUmum: nilai[0],
    diterimaKhusus: nilai[1],
    layak: nilai[2],
    tidakLayak: nilai[3],
  });
}

function jamLokal(iso: string, zona: string) {
  return isoKeTanggalJam(iso, TZ_TIMEZONE[normalisasiZona(zona)]).jam;
}

function AngkaField({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <Field label={label} hint={hint}>
      <SpinButton
        min={0}
        value={value === "" ? null : Number(value)}
        displayValue={value}
        onChange={(_, d) => {
          const v = d.value ?? (d.displayValue != null && d.displayValue !== "" ? Number(d.displayValue) : NaN);
          onChange(Number.isFinite(v) ? String(Math.max(0, v)) : "");
        }}
        placeholder="0"
      />
    </Field>
  );
}

// Panel rekonsiliasi live: tiap porsi yg dikirim harus masuk tepat 1 kategori.
function PanelRekonsiliasi({ d, rekon }: { d: DistribusiSekolah; rekon: HasilRekonsiliasi | null }) {
  const dikirim = dikirimUmum(d) + dikirimKhusus(d);
  return (
    <div className="flex flex-col gap-2 rounded-fluent-m border border-stroke2 bg-bg2 p-3">
      <Caption1 className="font-semibold text-fg2">
        Rekonsiliasi porsi (satuan: porsi) · dikirim SPPG {dikirim} ({dikirimUmum(d)} umum, {dikirimKhusus(d)} khusus)
      </Caption1>
      {!rekon ? (
        <Caption1 className="text-fg3">Isi semua jumlah di atas untuk melihat rekonsiliasi.</Caption1>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2">
            {[
              ["Layak", rekon.layak, "text-success"],
              ["Tidak layak", rekon.tidakLayak, rekon.tidakLayak > 0 ? "text-danger" : ""],
              ["Tidak diterima", rekon.kurang, rekon.kurang > 0 ? "text-danger" : ""],
            ].map(([l, n, c]) => (
              <div key={l as string} className="flex flex-col">
                <Caption1 className="text-fg3">{l}</Caption1>
                <Text weight="semibold" className={`tabular-nums ${c}`}>
                  {n as number}
                </Text>
              </div>
            ))}
          </div>
          <Caption1 className={rekon.galat.length ? "text-danger" : "text-fg3"}>
            {rekon.layak} + {rekon.tidakLayak} + {rekon.kurang} = {rekon.layak + rekon.tidakLayak + rekon.kurang}
            {rekon.galat.length === 0 ? ` (cocok dengan ${dikirim} dikirim)` : ""}
          </Caption1>
          {rekon.galat.map((g) => (
            <Caption1 key={g} className="block! text-danger">
              {g}
            </Caption1>
          ))}
          {rekon.galat.length === 0 && rekon.masalah.length > 0 && (
            <Caption1 className="block! text-warning">
              Ada selisih, jadi distribusi akan ditandai Bermasalah: {rekon.masalah.join(" ")}
            </Caption1>
          )}
        </>
      )}
    </div>
  );
}

// Input waktu tiba: cukup catat jam kedatangan, sistem yg menilai terlambat/tidak dari jadwal
// acuan (UT Des 2026). Zona waktu ikut data sekolah (read-only), bukan dipilih manual.
function WaktuTibaField({
  d,
  jadwal,
  tanggal,
  jam,
  onChange,
}: {
  d: DistribusiSekolah;
  jadwal: JadwalSekolah;
  tanggal: string;
  jam: string;
  onChange: (patch: { tanggal?: string; jam?: string }) => void;
}) {
  const zona = normalisasiZona(jadwal.zonaWaktu);
  const jadwalJam = d.menu.untukWaktu === "pagi" ? jadwal.pagi : d.menu.untukWaktu === "siang" ? jadwal.siang : null;
  let preview: ReturnType<typeof hitungKetepatan> | null = null;
  if (tanggal && jam) {
    const tiba = new Date(tanggalJamTzKeIso(tanggal, jam, zona));
    if (!Number.isNaN(tiba.getTime())) {
      preview = hitungKetepatan({
        waktuTiba: tiba,
        waktuKirim: d.waktuKirim ? new Date(d.waktuKirim) : null,
        untukWaktu: d.menu.untukWaktu,
        jadwalPagi: jadwal.pagi,
        jadwalSiang: jadwal.siang,
        zona,
      });
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="Tanggal tiba">
          <Input type="date" value={tanggal} onChange={(_, v) => onChange({ tanggal: v.value })} />
        </Field>
        <Field label={`Jam tiba (${zona})`}>
          <Input type="time" value={jam} onChange={(_, v) => onChange({ jam: v.value })} />
        </Field>
        <Button icon={<ClockRegular />} onClick={() => onChange(tanggalJamSekarang(TZ_TIMEZONE[zona]))}>
          Tiba sekarang
        </Button>
      </div>
      <Caption1 className="text-fg3">
        {jadwalJam
          ? `Jadwal tiba ${d.menu.untukWaktu === "pagi" ? "makan pagi" : "makan siang"}: ${jadwalJam} ${zona}. `
          : "Jadwal tiba belum diatur Dinas, jadi ketepatan dihitung dari jam kirim SPPG. "}
        Wajib dikonsumsi maks. {BATAS_JAM_BGN} jam sejak dikirim.
      </Caption1>
      {preview?.ketepatanWaktu && (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <Caption1 className="text-fg2">Dinilai sistem:</Caption1>
          <Badge appearance="tint" shape="rounded" color={KETEPATAN_COLOR[preview.ketepatanWaktu]} icon={<ClockRegular />}>
            {LABEL_KETEPATAN_WAKTU[preview.ketepatanWaktu]}
          </Badge>
          {preview.terlambatMenit != null && <Caption1 className="text-fg3">({teksSelisihJadwal(preview.terlambatMenit)})</Caption1>}
        </span>
      )}
    </div>
  );
}

function ChecklistBgnForm({ jawaban, onChange }: { jawaban: Record<string, boolean>; onChange: (next: Record<string, boolean>) => void }) {
  const wajib = CHECKLIST_BGN.filter((i) => i.required);
  const terisi = wajib.filter((i) => jawaban[i.id]).length;
  return (
    <div className="flex flex-col gap-2">
      <Caption1 className="text-fg3">
        {terisi}/{wajib.length} item wajib dicentang
      </Caption1>
      {CHECKLIST_BGN.map((item) => (
        <div key={item.id} className="rounded-fluent-m border border-stroke2 px-2 py-1.5">
          <LabeledCheckbox
            checked={jawaban[item.id] ?? false}
            onChange={(v) => onChange({ ...jawaban, [item.id]: v })}
            label={item.label}
            description={item.required ? undefined : "Opsional"}
          />
          {item.guidance && (
            <Expandable summary="Lihat panduan" className="ml-8">
              <Caption1 className="text-fg3">{item.guidance}</Caption1>
            </Expandable>
          )}
        </div>
      ))}
    </div>
  );
}

function RincianMenu({ d, jenjang }: { d: DistribusiSekolah; jenjang: JenjangBgn | null }) {
  return (
    <div className="flex flex-col gap-3">
      {d.menu.fotoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={d.menu.fotoUrl}
          alt={`Foto menu ${d.menu.nomorMenu ?? ""}`}
          className="max-h-80 w-full rounded-fluent-m border border-stroke2 bg-bg3 object-contain"
        />
      )}
      {d.menu.items.length > 0 ? (
        <>
          <ul className="flex flex-col gap-1.5">
            {d.menu.items.map((it) => (
              <li key={it.id} className="flex items-center justify-between gap-2 rounded-fluent-m border border-stroke2 px-3 py-2">
                <div className="flex min-w-0 flex-col">
                  <Text weight="semibold" className="block! truncate">
                    {it.namaMenu}
                  </Text>
                  {it.sumber && <Caption1 className="text-fg3">Sumber: {LABEL_SUMBER_GIZI[it.sumber]}</Caption1>}
                </div>
                <Badge appearance="outline" color="informative" shape="rounded">
                  Siklus {it.siklus}
                </Badge>
              </li>
            ))}
          </ul>
          <RingkasanGiziSiklus items={d.menu.items} jenjang={d.menu.jenjang ?? jenjang} untukWaktu={d.menu.untukWaktu ?? ""} />
        </>
      ) : (
        d.menu.deskripsi && <Caption1 className="italic text-fg3">{d.menu.deskripsi} (menu lama)</Caption1>
      )}
      {d.checklistBgn && (
        <Expandable summary="Lihat jawaban checklist BGN">
          <ul className="flex flex-col gap-1">
            {CHECKLIST_BGN.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-2">
                <Caption1 className="text-fg2">{item.label}</Caption1>
                {d.checklistBgn?.[item.id] ? (
                  <Caption1 className="inline-flex shrink-0 items-center gap-1 font-semibold text-success">
                    <CheckmarkCircleRegular /> Layak
                  </Caption1>
                ) : (
                  <Caption1 className="inline-flex shrink-0 items-center gap-1 font-semibold text-danger">
                    <DismissCircleRegular /> Tidak layak
                  </Caption1>
                )}
              </li>
            ))}
          </ul>
        </Expandable>
      )}
    </div>
  );
}

// Ringkasan data penerimaan yg sudah tersimpan (UT Des 2026: "ringkasan data setelah
// simpan/kirim").
function RingkasanPenerimaan({ d, zona }: { d: DistribusiSekolah; zona: string }) {
  const rekon = rekonsiliasi({
    dikirimUmum: dikirimUmum(d),
    dikirimKhusus: dikirimKhusus(d),
    diterimaUmum: d.porsiDiterimaUmum ?? d.porsiDiterima ?? 0,
    diterimaKhusus: d.porsiDiterimaKhusus ?? 0,
    layak: d.layakCount ?? 0,
    tidakLayak: d.tidakLayakCount ?? 0,
  });
  return (
    <div className="flex flex-col gap-2 rounded-fluent-m border border-stroke2 p-3">
      <Caption1 className="font-semibold text-fg2">Data penerimaan tersimpan</Caption1>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {[
          ["Dikirim", rekon.dikirim],
          ["Diterima", rekon.diterima],
          ["Layak", rekon.layak],
          ["Tidak layak", rekon.tidakLayak],
          ["Tidak diterima", rekon.kurang],
        ].map(([l, n]) => (
          <div key={l as string} className="flex flex-col">
            <Caption1 className="text-fg3">{l}</Caption1>
            <Text weight="semibold" className="tabular-nums">
              {n as number}
            </Text>
          </div>
        ))}
      </div>
      {d.waktuTerima && (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <Caption1 className="text-fg2">
            Tiba {jamLokal(d.waktuTerima, zona)} {normalisasiZona(zona)}
            {d.jadwalTerima ? ` · jadwal ${jamLokal(d.jadwalTerima, zona)}` : ""}
          </Caption1>
          {d.ketepatanWaktu && (
            <Badge appearance="tint" shape="rounded" color={KETEPATAN_COLOR[d.ketepatanWaktu]} icon={<ClockRegular />}>
              {LABEL_KETEPATAN_WAKTU[d.ketepatanWaktu]}
            </Badge>
          )}
          {d.terlambatMenit != null && <Caption1 className="text-fg3">({teksSelisihJadwal(d.terlambatMenit)})</Caption1>}
        </span>
      )}
    </div>
  );
}

function teksNilai(field: (typeof FIELD_KOREKSI)[number], v: DataKoreksi, zona: string) {
  return field === "waktuTerima" ? `${jamLokal(v.waktuTerima, zona)} ${normalisasiZona(zona)}` : String(v[field]);
}

// Pengajuan & riwayat koreksi (UT Des 2026): data awal gak ditimpa, Dinas yg memutuskan.
function KoreksiSection({ d, zona, onBerubah }: { d: DistribusiSekolah; zona: string; onBerubah: () => void }) {
  const toast = useAppToast();
  const z = normalisasiZona(zona);
  const awal = (): IsianPorsi => {
    const t = d.waktuTerima ? isoKeTanggalJam(d.waktuTerima, TZ_TIMEZONE[z]) : tanggalJamSekarang(TZ_TIMEZONE[z]);
    return {
      tanggal: t.tanggal,
      jam: t.jam,
      porsiDiterimaUmum: String(d.porsiDiterimaUmum ?? 0),
      porsiDiterimaKhusus: String(d.porsiDiterimaKhusus ?? 0),
      layakCount: String(d.layakCount ?? 0),
      tidakLayakCount: String(d.tidakLayakCount ?? 0),
    };
  };
  const [buka, setBuka] = useState(false);
  const [isian, setIsian] = useState<IsianPorsi>(awal);
  const [alasan, setAlasan] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const menunggu = d.koreksi.some((k) => k.status === "menunggu");
  const rekon = hitungRekon(d, isian);

  async function kirim() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/sekolah/koreksi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        distribusiId: d.id,
        alasan: alasan.trim(),
        waktuTerima: tanggalJamTzKeIso(isian.tanggal, isian.jam, z),
        porsiDiterimaUmum: angka(isian.porsiDiterimaUmum),
        porsiDiterimaKhusus: angka(isian.porsiDiterimaKhusus),
        layakCount: angka(isian.layakCount),
        tidakLayakCount: angka(isian.tidakLayakCount),
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Gagal mengajukan koreksi");
      return;
    }
    toast("Koreksi diajukan", { body: "Data awal tidak berubah sampai Dinas memverifikasi." });
    setBuka(false);
    setAlasan("");
    onBerubah();
  }

  return (
    <div className="flex flex-col gap-2">
      {d.koreksi.length > 0 && (
        <Expandable
          summary={
            <span className="inline-flex items-center gap-1.5">
              <HistoryRegular /> Riwayat koreksi ({d.koreksi.length})
            </span>
          }
          defaultOpen={menunggu}
        >
          <ul className="flex flex-col gap-2">
            {d.koreksi.map((k) => (
              <li key={k.id} className="flex flex-col gap-1 rounded-fluent-m border border-stroke2 p-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Caption1 className="text-fg3">
                    Diajukan {new Date(k.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                  </Caption1>
                  <StatusChip jenis="koreksi" status={k.status} />
                </div>
                <Body1 className="block!">Alasan: {k.alasan}</Body1>
                <ul className="flex flex-col">
                  {FIELD_KOREKSI.filter((f) => teksNilai(f, k.dataLama, zona) !== teksNilai(f, k.dataUsulan, zona)).map((f) => (
                    <li key={f}>
                      <Caption1 className="inline-flex items-center gap-1 text-fg2">
                        {LABEL_FIELD_KOREKSI[f]}: {teksNilai(f, k.dataLama, zona)} <ArrowRightRegular />{" "}
                        <b>{teksNilai(f, k.dataUsulan, zona)}</b>
                      </Caption1>
                    </li>
                  ))}
                </ul>
                {k.catatanKeputusan && <Caption1 className="block! text-fg2">Catatan Dinas: {k.catatanKeputusan}</Caption1>}
              </li>
            ))}
          </ul>
        </Expandable>
      )}

      {!buka && !menunggu && (
        <div>
          <Button
            appearance="subtle"
            icon={<EditRegular />}
            onClick={() => {
              setIsian(awal());
              setBuka(true);
            }}
          >
            Ajukan koreksi data
          </Button>
        </div>
      )}
      {buka && (
        <div className="flex flex-col gap-3 rounded-fluent-m border border-stroke2 p-3 mbg-rise">
          <Subtitle2>Ajukan koreksi data penerimaan</Subtitle2>
          <Caption1 className="text-fg3">
            Data awal tetap tersimpan. Perubahan berlaku setelah disetujui Dinas.
          </Caption1>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Tanggal tiba">
              <Input type="date" value={isian.tanggal} onChange={(_, v) => setIsian({ ...isian, tanggal: v.value })} />
            </Field>
            <Field label={`Jam tiba (${z})`}>
              <Input type="time" value={isian.jam} onChange={(_, v) => setIsian({ ...isian, jam: v.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <AngkaField label="Porsi diterima (umum)" value={isian.porsiDiterimaUmum} onChange={(v) => setIsian({ ...isian, porsiDiterimaUmum: v })} />
            <AngkaField label="Porsi diterima (khusus)" value={isian.porsiDiterimaKhusus} onChange={(v) => setIsian({ ...isian, porsiDiterimaKhusus: v })} />
            <AngkaField label="Jumlah layak" value={isian.layakCount} onChange={(v) => setIsian({ ...isian, layakCount: v })} />
            <AngkaField label="Jumlah tidak layak" value={isian.tidakLayakCount} onChange={(v) => setIsian({ ...isian, tidakLayakCount: v })} />
          </div>
          <PanelRekonsiliasi d={d} rekon={rekon} />
          <Field label="Alasan koreksi" required>
            <Textarea
              resize="vertical"
              rows={2}
              value={alasan}
              onChange={(_, v) => setAlasan(v.value)}
              placeholder="Contoh: salah ketik, seharusnya 880 porsi umum diterima"
            />
          </Field>
          {error && (
            <MessageBar layout="multiline" intent="error">
              <MessageBarBody>{error}</MessageBarBody>
            </MessageBar>
          )}
          <div className="flex justify-end gap-2">
            <Button icon={<DismissRegular />} onClick={() => setBuka(false)} disabled={busy}>
              Batal
            </Button>
            <Button
              appearance="primary"
              icon={busy ? <Spinner size="tiny" /> : <SendRegular />}
              disabled={busy || !rekon || rekon.galat.length > 0 || alasan.trim().length < 5}
              onClick={kirim}
            >
              Ajukan ke Dinas
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function KartuDistribusi({
  d,
  jadwal,
  jenjang,
  onBerubah,
}: {
  d: DistribusiSekolah;
  jadwal: JadwalSekolah;
  jenjang: JenjangBgn | null;
  onBerubah: () => Promise<unknown> | void;
}) {
  const toast = useAppToast();
  const zona = normalisasiZona(jadwal.zonaWaktu);
  const [draft, setDraft, { adaDraf, hapusDraf }] = useDraft<KonfirmasiDraft>(
    d.status === "dikirim" ? `mbg-draf-konfirmasi-${d.id}` : null,
    () => draftAwal(d, zona)
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pesanText, setPesanText] = useState("");
  const [copied, setCopied] = useState(false);
  const [komplainOpen, setKomplainOpen] = useState(false);
  const [komplainText, setKomplainText] = useState("");
  const rekon = hitungRekon(d, draft);

  async function submitKonfirmasi() {
    if (!rekon) {
      setError("Semua kolom porsi & hasil pemeriksaan wajib diisi angka");
      return;
    }
    setBusy(true);
    setError("");
    const res = await fetch("/api/sekolah/konfirmasi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        distribusiId: d.id,
        waktuTerima: tanggalJamTzKeIso(draft.tanggal, draft.jam, zona),
        porsiDiterimaUmum: angka(draft.porsiDiterimaUmum),
        porsiDiterimaKhusus: angka(draft.porsiDiterimaKhusus),
        layakCount: angka(draft.layakCount),
        tidakLayakCount: angka(draft.tidakLayakCount),
        checklistBgn: draft.checklist,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Gagal konfirmasi");
      toast("Konfirmasi belum tersimpan", { intent: "error", body: data.error });
      return;
    }
    hapusDraf();
    const r = data.ringkasan;
    toast(data.bermasalah ? "Tersimpan sebagai Bermasalah" : "Penerimaan tersimpan", {
      intent: data.bermasalah ? "warning" : "success",
      body: r ? `${r.diterima}/${r.dikirim} porsi diterima, ${r.layak} layak, ${r.tidakLayak} tidak layak.` : undefined,
    });
    await onBerubah();
  }

  async function tandaiDibagikan() {
    setBusy(true);
    const res = await fetch(`/api/sekolah/distribusi/${d.id}/dibagikan`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      toast("Gagal menandai", { intent: "error", body: data.error });
      return;
    }
    toast("Ditandai sudah dibagikan ke anak", { intent: "success" });
    await onBerubah();
  }

  async function generatePesan() {
    const res = await fetch(`/api/sekolah/pesan-harian?distribusiId=${d.id}`);
    const data = await res.json();
    if (res.ok) setPesanText(data.text);
  }

  async function copyPesan() {
    try {
      await navigator.clipboard.writeText(pesanText);
    } catch {
      // clipboard permission bisa ditolak browser -- teksnya tetap kelihatan di layar buat di-copy manual.
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  async function submitKomplain() {
    const catatan = komplainText.trim();
    if (!catatan) return;
    setBusy(true);
    const res = await fetch("/api/sekolah/komplain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ distribusiId: d.id, catatan }),
    });
    setBusy(false);
    if (res.ok) {
      hapusDraf();
      setKomplainOpen(false);
      setKomplainText("");
      toast("Komplain terkirim");
      await onBerubah();
    } else {
      toast("Gagal mengirim komplain", { intent: "error" });
    }
  }

  return (
    <SectionCard
      icon={<VehicleTruckProfileRegular />}
      title={d.menu.sppg.namaSppg}
      description={
        <span className="flex flex-col">
          <span>
            {d.menu.nomorMenu != null && `Menu ${d.menu.nomorMenu}`}
            {d.menu.untukWaktu && ` · ${d.menu.untukWaktu === "pagi" ? "Makan Pagi" : "Makan Siang"}`}
            {d.menu.jenjang && ` · ${d.menu.jenjang}`}
            {!d.menu.nomorMenu && !d.menu.untukWaktu && (d.menu.deskripsi ?? "")}
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarRegular />
            {(d.waktuKirim ? new Date(d.waktuKirim) : new Date(d.menu.tanggal)).toLocaleDateString("id-ID", {
              weekday: "long",
              day: "numeric",
              month: "long",
              timeZone: TZ_TIMEZONE[zona],
            })}
            {d.waktuKirim && ` · dikirim ${jamLokal(d.waktuKirim, zona)}`} · {d.menu.jumlahPorsi} porsi
          </span>
        </span>
      }
      action={<StatusChip jenis="distribusi" status={d.status} />}
    >
      <Expandable summary="Lihat rincian menu">
        <RincianMenu d={d} jenjang={jenjang} />
      </Expandable>

      {d.tracking && (
        <Expandable summary="Lacak pengiriman" defaultOpen={d.status !== "dikirim" && !d.dibagikanAt}>
          <TrackingDistribusiView
            tracking={d.tracking}
            timeZone={TZ_TIMEZONE[zona]}
            aksi={
              d.status !== "dikirim" && !d.dibagikanAt ? (
                <Button size="small" appearance="primary" icon={<FoodRegular />} disabled={busy} onClick={tandaiDibagikan}>
                  Sudah dibagikan ke anak
                </Button>
              ) : undefined
            }
          />
        </Expandable>
      )}

      {d.status === "dikirim" && (
        <div className="flex flex-col gap-4">
          <Divider />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Subtitle2 className="inline-flex items-center gap-1.5">
              <BoxCheckmarkRegular /> Catat penerimaan
            </Subtitle2>
            {adaDraf && (
              <Caption1 className="inline-flex items-center gap-1 text-fg3">
                <SaveRegular /> Draf tersimpan otomatis di perangkat ini
              </Caption1>
            )}
          </div>
          <WaktuTibaField
            d={d}
            jadwal={jadwal}
            tanggal={draft.tanggal}
            jam={draft.jam}
            onChange={(p) => setDraft({ ...draft, ...p })}
          />
          <div className="grid grid-cols-2 gap-3">
            <AngkaField
              label="Porsi diterima (umum)"
              hint={`dikirim ${dikirimUmum(d)}`}
              value={draft.porsiDiterimaUmum}
              onChange={(v) => setDraft({ ...draft, porsiDiterimaUmum: v })}
            />
            <AngkaField
              label="Porsi diterima (khusus)"
              hint={`dikirim ${dikirimKhusus(d)}`}
              value={draft.porsiDiterimaKhusus}
              onChange={(v) => setDraft({ ...draft, porsiDiterimaKhusus: v })}
            />
            <AngkaField label="Jumlah layak" value={draft.layakCount} onChange={(v) => setDraft({ ...draft, layakCount: v })} />
            <AngkaField
              label="Jumlah tidak layak"
              value={draft.tidakLayakCount}
              onChange={(v) => setDraft({ ...draft, tidakLayakCount: v })}
            />
          </div>
          <PanelRekonsiliasi d={d} rekon={rekon} />
          <Field label="Checklist pra-penerimaan BGN">
            <ChecklistBgnForm jawaban={draft.checklist} onChange={(v) => setDraft({ ...draft, checklist: v })} />
          </Field>
          {error && (
            <MessageBar layout="multiline" intent="error">
              <MessageBarBody>{error}</MessageBarBody>
            </MessageBar>
          )}
          <Button
            appearance="primary"
            size="large"
            disabled={busy || !rekon || rekon.galat.length > 0}
            onClick={submitKonfirmasi}
            icon={busy ? <Spinner size="tiny" /> : <CheckmarkRegular />}
          >
            {busy ? "Menyimpan..." : "Simpan Penerimaan"}
          </Button>
        </div>
      )}

      {d.status !== "dikirim" && d.waktuTerima && <RingkasanPenerimaan d={d} zona={zona} />}

      {d.status === "bermasalah" && d.catatan && (
        <MessageBar layout="multiline" intent="error">
          <MessageBarBody>Temuan: {d.catatan}</MessageBarBody>
        </MessageBar>
      )}

      {d.status === "diterima" && (
        <div className="flex flex-col gap-2">
          {!pesanText && (
            <Button appearance="primary" icon={<ShareRegular />} onClick={generatePesan}>
              Generate Pesan Siap-Bagi
            </Button>
          )}
          {pesanText && (
            <>
              <pre className="whitespace-pre-wrap rounded-fluent-m border border-dashed border-stroke1 bg-bg2 p-3 font-mono text-xs">
                {pesanText}
              </pre>
              <Button icon={copied ? <CheckmarkRegular /> : <CopyRegular />} appearance={copied ? "primary" : "secondary"} onClick={copyPesan}>
                {copied ? "Tersalin!" : "Salin Teks"}
              </Button>
            </>
          )}
        </div>
      )}

      {d.status !== "dikirim" && d.waktuTerima && <KoreksiSection d={d} zona={zona} onBerubah={() => void onBerubah()} />}

      {d.status === "dikirim" && (
        <div>
          {!komplainOpen && (
            <Button appearance="subtle" icon={<ChatWarningRegular />} onClick={() => setKomplainOpen(true)}>
              Tolak / ajukan komplain pengiriman ini
            </Button>
          )}
          {komplainOpen && (
            <div className="flex flex-col gap-2 mbg-rise">
              <Field label="Isi komplain">
                <Textarea
                  resize="vertical"
                  placeholder="Contoh: ayam kurang matang di beberapa porsi..."
                  value={komplainText}
                  onChange={(_, v) => setKomplainText(v.value)}
                />
              </Field>
              <div className="flex justify-end gap-2">
                <Button icon={<DismissRegular />} onClick={() => setKomplainOpen(false)}>
                  Batal
                </Button>
                <Button appearance="primary" icon={<SendRegular />} disabled={busy || !komplainText.trim()} onClick={submitKomplain}>
                  Kirim
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </SectionCard>
  );
}
