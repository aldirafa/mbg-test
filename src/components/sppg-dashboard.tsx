"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  Badge,
  Body1,
  Button,
  Caption1,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Divider,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerHeaderTitle,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  OverlayDrawer,
  Skeleton,
  SkeletonItem,
  Spinner,
  Tab,
  TabList,
  Text,
  Tooltip,
  type BadgeProps,
} from "@fluentui/react-components";
import {
  AccessibilityRegular,
  AddRegular,
  BuildingRegular,
  CalendarRegular,
  ChatWarningRegular,
  CheckmarkCircleRegular,
  ClockRegular,
  DeleteRegular,
  DismissRegular,
  EditRegular,
  ErrorCircleRegular,
  FoodRegular,
  HistoryRegular,
  LeafOneRegular,
  SaveRegular,
  SendRegular,
  StarRegular,
  VehicleTruckProfileRegular,
  EmojiRegular,
  BookRegular,
  CalendarMonthRegular,
  ShieldCheckmarkRegular,
  BuildingMultipleRegular,
} from "@fluentui/react-icons";
import { DashboardShell } from "@/components/dashboard-shell";
import { PengaduanPanel } from "@/components/pengaduan-panel";
import { Select, type SelectOption } from "@/components/ui/select";
import { SegmentedRadioGroup } from "@/components/ui/radio-group";
import { StatusChip } from "@/components/ui/status-chip";
import { SuaraAnakSppg } from "@/components/sppg/suara-anak-sppg";
import { infoStatus } from "@/lib/status";
import { FotoInput } from "@/components/ui/foto-input";
import { TrackingDistribusiView } from "@/components/tracking-distribusi";
import { BankMenuSppg } from "@/components/sppg/bank-menu-sppg";
import { RencanaBulananSppg } from "@/components/sppg/rencana-bulanan";
import { AhliGiziPanel } from "@/components/sppg/ahli-gizi-panel";
import { SekolahDilayani } from "@/components/sppg/sekolah-dilayani";
import {
  GrupForm,
  ItemEditor,
  itemFormDariData,
  itemKosong,
  itemsKeJson,
  type ItemForm,
  type MenuItemData,
} from "@/components/sppg/menu-item-form";
import { Expandable } from "@/components/ui/expandable";
import { SectionCard } from "@/components/ui/section-card";
import { StatTile } from "@/components/ui/stat-tile";
import { EmptyState } from "@/components/ui/empty-state";
import { useAppToast } from "@/components/ui/toast";
import { RingkasanGiziSiklus } from "@/components/gizi-siklus-summary";
import { formatAngkaID } from "@/lib/format";
import { TZ_TIMEZONE, isoKeTanggalJam, tanggalJamSekarang, tanggalJamTzKeIso, type Tz } from "@/lib/waktu";
import { LABEL_SUMBER_GIZI } from "@/lib/sumber-gizi";
import { labelAlasanSubstitusi, OPSI_ALASAN_SUBSTITUSI, type AlasanSubstitusi } from "@/lib/bank-menu";
import { susunTracking, LABEL_TAHAP_SPPG, type TahapSppg } from "@/lib/tracking";
import type { JenjangBgn } from "@/lib/bgn";
import {
  KATEGORI_DISABILITAS,
  KATEGORI_ALERGI,
  type DataKebutuhanKhusus,
  type RekapOrangtua,
} from "@/lib/kebutuhan-khusus";
import { PANDUAN_DISABILITAS, PANDUAN_ALERGI, CATATAN_PANDUAN_KHUSUS } from "@/lib/kebutuhan-khusus-panduan";

// --- Tipe data dari server ---------------------------------------------------------

type DistribusiData = {
  id: string;
  status: string;
  porsiDiterima: number | null;
  porsiDiterimaUmum: number | null;
  porsiDiterimaKhusus: number | null;
  layakCount: number | null;
  tidakLayakCount: number | null;
  catatan: string | null;
  sekolah: { id: string; namaSekolah: string; jenjang: JenjangBgn };
  // Tema D: tahapan tracking
  waktuKirim: string | null;
  waktuTerima: string | null;
  disiapkanAt: string | null;
  dikemasAt: string | null;
  berangkatAt: string | null;
  dibagikanAt: string | null;
};

type Menu = {
  id: string;
  tanggal: string;
  fotoUrl: string | null;
  jumlahPorsi: number;
  porsiUmum: number | null;
  porsiKhusus: number | null;
  untukWaktu: "pagi" | "siang" | null;
  jenjang: JenjangBgn | null;
  nomorMenu: number | null;
  items: MenuItemData[];
  distribusi: DistribusiData[];
  // Tema D: bank menu, rencana, substitusi
  bankMenuId: string | null;
  bankMenu: { id: string; nama: string; fotoUrl: string | null; status: string } | null;
  rencanaMenu: { id: string; bankMenu: { id: string; nama: string } } | null;
  substitusi: boolean;
  alasanSubstitusi: string | null;
  catatanSubstitusi: string | null;
  terverifikasiAhliGizi: boolean;
  // Legacy (menu dari sebelum model item-per-item ada)
  deskripsi: string | null;
  siklus: number | null;
  energiKategoriI: number | null;
  proteinKategoriI: number | null;
  lemakKategoriI: number | null;
  karbohidratKategoriI: number | null;
  energiKategoriII: number | null;
  proteinKategoriII: number | null;
  lemakKategoriII: number | null;
  karbohidratKategoriII: number | null;
};

type SekolahRingkas = {
  id: string;
  namaSekolah: string;
  jenjang: JenjangBgn;
  jumlahSiswa: number | null;
  disabilitasData: DataKebutuhanKhusus | null;
  alergiData: DataKebutuhanKhusus | null;
  kebutuhanKhususDiubahOleh: string | null;
  rekapOrangtua: RekapOrangtua;
  // UT Des 2026: jenjang terdaftar (diatur Dinas) & jumlah anak yg tidak ikut program.
  jenjangTerdaftar: JenjangBgn[];
  jumlahTidakIkut: number;
};


const WAKTU_OPSI: SelectOption<"pagi" | "siang">[] = [
  { value: "pagi", label: "Makan Pagi" },
  { value: "siang", label: "Makan Siang" },
];


// --- Form value gabungan (dipakai buat form upload baru MAUPUN edit riwayat) -------

// "" = belum memilih; USULAN = menu di luar bank (jadi usulan baru, belum diverifikasi).
const USULAN = "__usulan";

type MenuFormValue = {
  sekolahId: string;
  untukWaktu: "pagi" | "siang" | "";
  // "" = jenjang utama sekolah (dipakai kalau sekolah cuma 1 jenjang).
  jenjang: JenjangBgn | "";
  porsiUmum: string;
  porsiKhusus: string;
  nomorMenu: string;
  tanggal: string;
  jam: string;
  foto: File | null;
  // Tema D (UT Des 2026)
  bankMenuId: string;
  alasanSubstitusi: AlasanSubstitusi | "";
  catatanSubstitusi: string;
  items: ItemForm[];
};

function nilaiFormKosong(zona: Tz, sekolahDefault = ""): MenuFormValue {
  const { tanggal, jam } = tanggalJamSekarang(TZ_TIMEZONE[zona]);
  return {
    sekolahId: sekolahDefault,
    untukWaktu: "",
    jenjang: "",
    porsiUmum: "",
    porsiKhusus: "",
    nomorMenu: "",
    tanggal,
    jam,
    foto: null,
    bankMenuId: "",
    alasanSubstitusi: "",
    catatanSubstitusi: "",
    items: [itemKosong()],
  };
}

function nilaiFormDariMenu(menu: Menu, zona: Tz): MenuFormValue {
  const d = menu.distribusi[0];
  const { tanggal, jam } = isoKeTanggalJam(d?.waktuKirim ?? menu.tanggal, TZ_TIMEZONE[zona]);
  const dariBank = menu.bankMenu?.status === "disetujui";
  return {
    sekolahId: d?.sekolah.id ?? "",
    untukWaktu: menu.untukWaktu ?? "",
    jenjang: menu.jenjang ?? "",
    porsiUmum: menu.porsiUmum != null ? String(menu.porsiUmum) : "",
    porsiKhusus: menu.porsiKhusus != null ? String(menu.porsiKhusus) : "",
    nomorMenu: menu.nomorMenu != null ? String(menu.nomorMenu) : "",
    tanggal,
    jam,
    foto: null,
    bankMenuId: dariBank && menu.bankMenuId ? menu.bankMenuId : USULAN,
    alasanSubstitusi: (menu.alasanSubstitusi ?? "") as AlasanSubstitusi | "",
    catatanSubstitusi: menu.catatanSubstitusi ?? "",
    items: itemFormDariData(menu.items),
  };
}

function buildFormData(v: MenuFormValue, zona: Tz): FormData {
  const fd = new FormData();
  fd.set("sekolahId", v.sekolahId);
  fd.set("untukWaktu", v.untukWaktu);
  if (v.jenjang) fd.set("jenjang", v.jenjang);
  fd.set("porsiUmum", v.porsiUmum);
  fd.set("porsiKhusus", v.porsiKhusus);
  fd.set("nomorMenu", v.nomorMenu);
  fd.set("waktuKirim", tanggalJamTzKeIso(v.tanggal, v.jam, zona));
  if (v.foto) fd.set("foto", v.foto);
  if (v.bankMenuId && v.bankMenuId !== USULAN) fd.set("bankMenuId", v.bankMenuId);
  else fd.set("items", itemsKeJson(v.items));
  if (v.alasanSubstitusi) fd.set("alasanSubstitusi", v.alasanSubstitusi);
  if (v.catatanSubstitusi.trim()) fd.set("catatanSubstitusi", v.catatanSubstitusi.trim());
  return fd;
}

const STATUS_COLOR: Record<string, BadgeProps["color"]> = {
  dikirim: "informative",
  diterima: "success",
  bermasalah: "danger",
};

function formatTanggalPanjang(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
}

// --- Form lengkap (dipakai utk upload baru & edit riwayat) --------------------------

type RencanaRingkas = {
  id: string;
  tanggal: string;
  untukWaktu: "pagi" | "siang";
  jenjang: JenjangBgn | null;
  bankMenu: { id: string; nama: string };
};

// Bank menu disetujui + rencana bulan dari tanggal kirim (Tema D). Cache per bulan.
function useRencanaBulan(tanggal: string) {
  const kunci = tanggal.slice(0, 7);
  const [data, setData] = useState<{ kunci: string; rencana: RencanaRingkas[]; bankMenu: BankMenuDisetujui[] } | null>(null);
  useEffect(() => {
    if (!/^\d{4}-\d{2}$/.test(kunci)) return;
    const [tahun, bulan] = kunci.split("-").map(Number);
    let batal = false;
    fetch(`/api/sppg/rencana?bulan=${bulan}&tahun=${tahun}`)
      .then((r) => r.json())
      .then((d) => !batal && setData({ kunci, rencana: d.rencana ?? [], bankMenu: d.bankMenu ?? [] }))
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, [kunci]);
  return data?.kunci === kunci ? data : data ? { ...data, rencana: [] } : null;
}

type BankMenuDisetujui = {
  id: string;
  nama: string;
  jenjang: JenjangBgn | null;
  untukWaktu: "pagi" | "siang" | null;
  fotoUrl: string | null;
  versi: number;
};

function MenuFormFields({
  value,
  onChange,
  sekolahList,
  zonaWaktu,
}: {
  value: MenuFormValue;
  onChange: (v: MenuFormValue) => void;
  sekolahList: SekolahRingkas[];
  zonaWaktu: Tz;
}) {
  const sekolahOpsi: SelectOption[] = sekolahList.map((s) => ({
    value: s.id,
    label: s.namaSekolah,
    description: `Jenjang ${s.jenjangTerdaftar.join(", ")}`,
  }));
  const sekolahTerpilih = sekolahList.find((s) => s.id === value.sekolahId) ?? null;
  const jenjangEfektif = (value.jenjang || sekolahTerpilih?.jenjang || null) as JenjangBgn | null;
  const bulan = useRencanaBulan(value.tanggal);
  const bankList = bulan?.bankMenu ?? [];
  const bankTerpilih = bankList.find((b) => b.id === value.bankMenuId) ?? null;

  // Rencana utk tanggal + waktu + jenjang ini (jenjang khusus menang atas umum).
  const kandidat = (bulan?.rencana ?? []).filter(
    (r) => r.tanggal.slice(0, 10) === value.tanggal && r.untukWaktu === value.untukWaktu
  );
  const rencana = kandidat.find((r) => r.jenjang === jenjangEfektif) ?? kandidat.find((r) => r.jenjang === null) ?? null;
  const beda = !!rencana && !!value.bankMenuId && value.bankMenuId !== rencana.bankMenu.id;

  const bankOpsi: SelectOption[] = [
    ...bankList.map((b) => ({
      value: b.id,
      label: b.nama,
      description: [b.untukWaktu ? `Makan ${b.untukWaktu}` : null, b.jenjang, `v${b.versi}`].filter(Boolean).join(" · "),
    })),
    { value: USULAN, label: "Menu di luar bank menu", description: "Jadi usulan baru, ditandai belum diverifikasi ahli gizi" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <GrupForm judul="Tujuan & jadwal">
        <Field
          label="Sekolah tujuan"
          required
          hint="Satu menu cuma bisa ditujukan ke satu sekolah. Daftar = sekolah yang dilayani SPPG ini."
        >
          <Select
            value={value.sekolahId || null}
            onChange={(v) => onChange({ ...value, sekolahId: v, jenjang: "" })}
            options={sekolahOpsi}
            placeholder={sekolahList.length ? "Pilih sekolah..." : "Belum ada sekolah terhubung"}
            disabled={sekolahList.length === 0}
            aria-label="Sekolah tujuan"
          />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Untuk waktu makan" required>
            <Select
              value={value.untukWaktu || null}
              onChange={(v) => onChange({ ...value, untukWaktu: v })}
              options={WAKTU_OPSI}
              placeholder="Pilih Pagi/Siang..."
              aria-label="Untuk waktu makan"
            />
          </Field>
          <Field label="Nomor menu" required>
            <Input
              type="number"
              min={1}
              required
              value={value.nomorMenu}
              onChange={(_, d) => onChange({ ...value, nomorMenu: d.value })}
            />
          </Field>
        </div>
        {sekolahTerpilih && sekolahTerpilih.jenjangTerdaftar.length > 1 && (
          <Field
            label="Jenjang sasaran menu"
            required
            hint="Sekolah ini terdaftar untuk lebih dari satu jenjang (diatur Dinas). Pilihan menentukan standar evaluasi gizi."
          >
            <SegmentedRadioGroup<JenjangBgn>
              value={(value.jenjang || sekolahTerpilih.jenjang) as JenjangBgn}
              onChange={(v) => onChange({ ...value, jenjang: v })}
              options={sekolahTerpilih.jenjangTerdaftar.map((j) => ({ value: j, label: j }))}
            />
          </Field>
        )}
        {sekolahTerpilih && sekolahTerpilih.jumlahTidakIkut > 0 && (
          <Caption1 className="text-warning">
            {sekolahTerpilih.jumlahTidakIkut} siswa di sekolah ini tercatat tidak ikut program (pilihan orang tua).
            Sesuaikan jumlah porsi.
          </Caption1>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Tanggal kirim" required>
            <Input
              type="date"
              required
              value={value.tanggal}
              onChange={(_, d) => onChange({ ...value, tanggal: d.value })}
              contentBefore={<CalendarRegular />}
            />
          </Field>
          <Field label="Jam kirim" required hint={`Zona waktu ${zonaWaktu} (diatur Dinas sesuai lokasi SPPG)`}>
            <Input
              type="time"
              required
              value={value.jam}
              onChange={(_, d) => onChange({ ...value, jam: d.value })}
              contentBefore={<ClockRegular />}
              contentAfter={<Caption1 className="text-fg3">{zonaWaktu}</Caption1>}
            />
          </Field>
        </div>
      </GrupForm>

      <Divider />

      <GrupForm
        judul="Menu"
        deskripsi="Pilih dari bank menu yang sudah disetujui ahli gizi. Item & nilai gizi terisi otomatis."
      >
        {value.untukWaktu && value.tanggal && (
          <MessageBar intent={rencana ? "info" : "warning"} layout="multiline">
            <MessageBarBody>
              {rencana ? (
                <>
                  Rencana {value.untukWaktu} tanggal ini: <strong>{rencana.bankMenu.nama}</strong>
                </>
              ) : (
                "Belum ada rencana menu untuk tanggal & waktu makan ini (atur di tab Rencana Bulanan)."
              )}
            </MessageBarBody>
          </MessageBar>
        )}
        <Field label="Menu dari bank menu" required>
          <Select
            value={value.bankMenuId || null}
            onChange={(v) => onChange({ ...value, bankMenuId: v })}
            options={bankOpsi}
            placeholder={bankList.length ? "Pilih menu..." : "Belum ada menu disetujui -- pilih menu di luar bank"}
            aria-label="Menu dari bank menu"
          />
        </Field>
        {rencana && !value.bankMenuId && (
          <Button
            appearance="secondary"
            size="small"
            className="self-start"
            onClick={() => onChange({ ...value, bankMenuId: rencana.bankMenu.id })}
          >
            Pakai menu rencana ({rencana.bankMenu.nama})
          </Button>
        )}
        {beda && (
          <div className="flex flex-col gap-3 rounded-fluent-m border border-warning-stroke bg-warning-bg p-3">
            <Caption1 className="font-semibold">
              Menu berbeda dari rencana ({rencana!.bankMenu.nama}). Perubahan ini akan tampil ke sekolah & orang tua.
            </Caption1>
            <Field label="Alasan substitusi" required>
              <Select
                value={value.alasanSubstitusi || null}
                onChange={(v) => onChange({ ...value, alasanSubstitusi: v })}
                options={OPSI_ALASAN_SUBSTITUSI.map((o) => ({ value: o.value, label: o.label }))}
                placeholder="Pilih alasan..."
                aria-label="Alasan substitusi"
              />
            </Field>
            <Field
              label="Keterangan"
              required={value.alasanSubstitusi === "lainnya"}
              hint="Contoh: stok ikan dari pemasok tidak datang pagi ini."
            >
              <Input
                value={value.catatanSubstitusi}
                maxLength={300}
                onChange={(_, d) => onChange({ ...value, catatanSubstitusi: d.value })}
              />
            </Field>
          </div>
        )}
        {bankTerpilih?.fotoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={bankTerpilih.fotoUrl}
            alt={`Foto referensi ${bankTerpilih.nama}`}
            className="max-h-48 w-full rounded-fluent-m border border-stroke2 bg-bg3 object-contain"
          />
        )}
        {value.bankMenuId === USULAN && (
          <>
            <MessageBar intent="warning" layout="multiline">
              <MessageBarBody>
                Menu di luar bank menu tetap bisa dikirim, tetapi otomatis masuk bank menu sebagai usulan
                (Menunggu verifikasi) dan ditandai <strong>belum diverifikasi ahli gizi</strong> di portal sekolah &
                orang tua.
              </MessageBarBody>
            </MessageBar>
            <ItemEditor items={value.items} onChange={(items) => onChange({ ...value, items })} />
            <RingkasanGiziSiklus items={value.items} jenjang={jenjangEfektif} untukWaktu={value.untukWaktu} />
          </>
        )}
      </GrupForm>

      <Divider />

      <GrupForm judul="Porsi">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Porsi umum" required>
            <Input
              type="number"
              min={0}
              required
              value={value.porsiUmum}
              onChange={(_, d) => onChange({ ...value, porsiUmum: d.value })}
            />
          </Field>
          <Field label="Porsi khusus" required>
            <Input
              type="number"
              min={0}
              required
              value={value.porsiKhusus}
              onChange={(_, d) => onChange({ ...value, porsiKhusus: d.value })}
            />
          </Field>
        </div>
        <Expandable summary="Apa bedanya porsi umum & khusus?">
          <Caption1 className="text-fg3">
            <strong>Porsi umum</strong> = porsi standar utk siswa pada umumnya. <strong>Porsi khusus</strong> = porsi
            yang disesuaikan utk siswa dengan kebutuhan khusus (mis. disabilitas, alergi/pantangan tertentu) yang
            datanya diisi sekolah. Total keduanya = jumlah porsi yang dikirim.
          </Caption1>
        </Expandable>
      </GrupForm>

      <Divider />

      <GrupForm
        judul="Foto aktual (opsional)"
        deskripsi="Foto referensi sudah ada di bank menu. Foto hari ini dikompres otomatis maks. 300 KB."
      >
        <FotoInput file={value.foto} onChange={(f) => onChange({ ...value, foto: f })} placeholder="Pilih foto masakan hari ini..." />
      </GrupForm>
    </div>
  );
}

// --- Panel ringkasan disabilitas & alergi (agregat semua sekolah SPPG ini) ---------

function agregatKebutuhanKhusus(sekolahList: SekolahRingkas[], field: "disabilitasData" | "alergiData") {
  const total: Record<string, number> = {};
  for (const s of sekolahList) {
    const data = s[field];
    if (!data) continue;
    for (const [kode, entri] of Object.entries(data)) {
      total[kode] = (total[kode] ?? 0) + (entri?.jumlah ?? 0);
    }
  }
  return total;
}

// UT Des 2026: rekap otomatis dari profil per-anak yg diisi orang tua, ditampilkan
// BERDAMPINGAN dgn input manual sekolah (bukan dijumlah, biar 1 anak gak kehitung 2x).
function agregatDariOrangtua(sekolahList: SekolahRingkas[], field: "disabilitas" | "alergi") {
  const total: Record<string, number> = {};
  for (const s of sekolahList) {
    for (const [kode, n] of Object.entries(s.rekapOrangtua?.[field] ?? {})) {
      total[kode] = (total[kode] ?? 0) + n;
    }
  }
  return total;
}

function BarisKebutuhan({
  label,
  jumlah,
  dariOrangtua,
  children,
}: {
  label: string;
  jumlah: number;
  dariOrangtua: number;
  children?: ReactNode;
}) {
  return (
    <Expandable
      summary={
        <span className="flex w-full flex-wrap items-center justify-between gap-2">
          <span>{label}</span>
          <span className="flex gap-1">
            {dariOrangtua > 0 && (
              <Badge appearance="tint" color="success" shape="rounded">
                {dariOrangtua} dari orang tua
              </Badge>
            )}
            {jumlah > 0 && (
              <Badge appearance="tint" color="brand" shape="rounded">
                {jumlah} input sekolah
              </Badge>
            )}
          </span>
        </span>
      }
    >
      {children}
    </Expandable>
  );
}

function PanelKebutuhanKhusus({ sekolahList }: { sekolahList: SekolahRingkas[] }) {
  const disabilitas = agregatKebutuhanKhusus(sekolahList, "disabilitasData");
  const alergi = agregatKebutuhanKhusus(sekolahList, "alergiData");
  const disabilitasOrtu = agregatDariOrangtua(sekolahList, "disabilitas");
  const alergiOrtu = agregatDariOrangtua(sekolahList, "alergi");
  const adaDisabilitas = [...Object.values(disabilitas), ...Object.values(disabilitasOrtu)].some((v) => v > 0);
  const adaAlergi = [...Object.values(alergi), ...Object.values(alergiOrtu)].some((v) => v > 0);
  const lainnyaOrtu = sekolahList.reduce((n, s) => n + (s.rekapOrangtua?.lainnya ?? 0), 0);
  const anakTerdata = sekolahList.reduce((n, s) => n + (s.rekapOrangtua?.totalAnakTerdata ?? 0), 0);

  if (sekolahList.length === 0) return null;

  return (
    <SectionCard
      title="Ringkasan Kebutuhan Khusus"
      description="Gabungan data dari semua sekolah yang dilayani."
      icon={<AccessibilityRegular />}
    >
      <Caption1 className="text-fg3">
        &ldquo;Dari orang tua&rdquo; dihitung otomatis dari profil {anakTerdata} anak yang diisi orang tuanya.
        &ldquo;Input sekolah&rdquo; adalah jumlah yang diisi manual oleh admin sekolah.
      </Caption1>
      <div className="flex flex-col gap-1">
        <Caption1 className="font-semibold text-fg2">Disabilitas</Caption1>
        {!adaDisabilitas && <Caption1 className="text-fg3">Belum ada data.</Caption1>}
        {KATEGORI_DISABILITAS.filter((k) => (disabilitas[k.kode] ?? 0) + (disabilitasOrtu[k.kode] ?? 0) > 0).map((k) => {
          const panduan = PANDUAN_DISABILITAS.find((p) => p.kode === k.kode);
          return (
            <BarisKebutuhan
              key={k.kode}
              label={`${k.kode} · ${k.label}`}
              jumlah={disabilitas[k.kode] ?? 0}
              dariOrangtua={disabilitasOrtu[k.kode] ?? 0}
            >
              {panduan && (
                <Caption1 className="text-fg2">
                  <span className="font-semibold">Perhatian komposisi makanan: </span>
                  {panduan.perhatianKomposisi}
                </Caption1>
              )}
            </BarisKebutuhan>
          );
        })}
      </div>

      <div className="flex flex-col gap-1">
        <Caption1 className="font-semibold text-fg2">Alergi / pantangan</Caption1>
        {!adaAlergi && <Caption1 className="text-fg3">Belum ada data.</Caption1>}
        {KATEGORI_ALERGI.filter((k) => (alergi[k.kode] ?? 0) + (alergiOrtu[k.kode] ?? 0) > 0).map((k) => {
          const panduan = PANDUAN_ALERGI.find((p) => p.kode === k.kode);
          return (
            <BarisKebutuhan
              key={k.kode}
              label={k.label}
              jumlah={alergi[k.kode] ?? 0}
              dariOrangtua={alergiOrtu[k.kode] ?? 0}
            >
              {panduan && (
                <div className="flex flex-col gap-1">
                  <Caption1 className="text-fg2">
                    <span className="font-semibold">Perhatian komposisi makanan: </span>
                    {panduan.perhatianKomposisi}
                  </Caption1>
                  <Caption1 className="text-fg2">
                    <span className="font-semibold">Pengganti: </span>
                    {panduan.pengganti}
                  </Caption1>
                </div>
              )}
            </BarisKebutuhan>
          );
        })}
        {lainnyaOrtu > 0 && (
          <Caption1 className="text-fg2">
            + {lainnyaOrtu} anak dengan kondisi &ldquo;lainnya&rdquo; (isian bebas orang tua).
          </Caption1>
        )}
        {(adaDisabilitas || adaAlergi) && <Caption1 className="mt-1 italic text-fg3">{CATATAN_PANDUAN_KHUSUS}</Caption1>}
      </div>

      <Divider />

      <Expandable summary={`Sekolah yang dilayani (${sekolahList.length})`}>
        <ul className="flex flex-col gap-1.5">
          {sekolahList.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-2 rounded-fluent-m border border-stroke2 px-3 py-2">
              <Text weight="semibold" className="block! truncate">
                {s.namaSekolah}
              </Text>
              <span className="flex shrink-0 gap-1">
                {s.jumlahTidakIkut > 0 && (
                  <Badge appearance="tint" color="warning" shape="rounded">
                    {s.jumlahTidakIkut} tidak ikut
                  </Badge>
                )}
                <Badge appearance="outline" color="informative" shape="rounded">
                  {s.jenjangTerdaftar.join(", ")}
                </Badge>
              </span>
            </li>
          ))}
        </ul>
      </Expandable>
    </SectionCard>
  );
}

// --- Rincian riwayat (menu item + evaluasi BGN + per sekolah) ----------------------

function NilaiGizi({ items }: { items: [string, number, string][] }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map(([l, v, u]) => (
        <div key={l} className="flex flex-col">
          <Caption1 className="text-fg3">{l}</Caption1>
          <Text weight="semibold" className="tabular-nums">
            {formatAngkaID(v)} <Caption1 className="text-fg3">{u}</Caption1>
          </Text>
        </div>
      ))}
    </div>
  );
}

function GiziBlockLegacy({
  label,
  energi,
  protein,
  lemak,
  karbohidrat,
}: {
  label: string;
  energi: number;
  protein: number;
  lemak: number;
  karbohidrat: number;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-fluent-m border border-stroke2 bg-bg2 p-3">
      <Caption1 className="font-semibold text-fg2">{label}</Caption1>
      <NilaiGizi
        items={[
          ["Energi", energi, "kkal"],
          ["Protein", protein, "g"],
          ["Lemak", lemak, "g"],
          ["Karbo", karbohidrat, "g"],
        ]}
      />
    </div>
  );
}

function RincianMenu({ menu }: { menu: Menu }) {
  const punyaItems = menu.items.length > 0;
  const sekolahJenjang = menu.jenjang ?? menu.distribusi[0]?.sekolah.jenjang ?? null;

  const adaGiziLegacyI =
    menu.energiKategoriI != null && menu.proteinKategoriI != null && menu.lemakKategoriI != null && menu.karbohidratKategoriI != null;
  const adaGiziLegacyII =
    menu.energiKategoriII != null && menu.proteinKategoriII != null && menu.lemakKategoriII != null && menu.karbohidratKategoriII != null;

  return (
    <div className="flex flex-col gap-4">
      {(menu.fotoUrl || menu.bankMenu?.fotoUrl) && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {menu.fotoUrl && (
            <figure className="flex flex-col gap-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={menu.fotoUrl}
                alt={`Foto aktual menu ${menu.nomorMenu ?? ""}`}
                className="max-h-60 w-full rounded-fluent-m border border-stroke2 bg-bg3 object-contain"
              />
              <Caption1 className="text-fg3">Foto aktual hari ini</Caption1>
            </figure>
          )}
          {menu.bankMenu?.fotoUrl && (
            <figure className="flex flex-col gap-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={menu.bankMenu.fotoUrl}
                alt={`Foto referensi ${menu.bankMenu.nama}`}
                className="max-h-60 w-full rounded-fluent-m border border-stroke2 bg-bg3 object-contain"
              />
              <Caption1 className="text-fg3">Foto referensi (bank menu)</Caption1>
            </figure>
          )}
        </div>
      )}

      {punyaItems ? (
        <>
          <div className="flex flex-col gap-2">
            <Caption1 className="font-semibold text-fg2">Daftar item</Caption1>
            {menu.items.map((it) => (
              <div key={it.id} className="flex flex-col gap-2 rounded-fluent-m border border-stroke2 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Text weight="semibold">{it.namaMenu}</Text>
                  <div className="flex gap-1">
                    {it.pakaiPanganLokal && (
                      <Badge appearance="tint" color="success" icon={<LeafOneRegular />} shape="rounded">
                        Pangan lokal
                      </Badge>
                    )}
                    <Badge appearance="outline" color="informative" shape="rounded">
                      Siklus {it.siklus}
                    </Badge>
                  </div>
                </div>
                {it.sumber && <Caption1 className="text-fg3">Sumber: {LABEL_SUMBER_GIZI[it.sumber]}</Caption1>}
                <NilaiGizi
                  items={[
                    ["Energi", it.energi, "kkal"],
                    ["Karbo", it.karbohidrat, "g"],
                    ["Lemak", it.lemak, "g"],
                    ["Protein", it.proteinHewani + it.proteinNabati, "g"],
                  ]}
                />
                <Caption1 className="text-fg3">
                  Protein hewani {formatAngkaID(it.proteinHewani)} g / nabati {formatAngkaID(it.proteinNabati)} g
                </Caption1>
                {it.pakaiPanganLokal && it.panganLokalRincian && (
                  <Caption1 className="text-success">Pangan lokal: {it.panganLokalRincian}</Caption1>
                )}
              </div>
            ))}
          </div>
          <RingkasanGiziSiklus items={menu.items} jenjang={sekolahJenjang} untukWaktu={menu.untukWaktu ?? ""} />
        </>
      ) : (
        (adaGiziLegacyI || adaGiziLegacyII) && (
          <div className="flex flex-col gap-2">
            <Caption1 className="italic text-fg3">Menu lama (sebelum model item-per-item)</Caption1>
            {adaGiziLegacyI && (
              <GiziBlockLegacy
                label="Nilai Gizi – Kategori I (SD)"
                energi={menu.energiKategoriI!}
                protein={menu.proteinKategoriI!}
                lemak={menu.lemakKategoriI!}
                karbohidrat={menu.karbohidratKategoriI!}
              />
            )}
            {adaGiziLegacyII && (
              <GiziBlockLegacy
                label="Nilai Gizi – Kategori II (SMP ke atas)"
                energi={menu.energiKategoriII!}
                protein={menu.proteinKategoriII!}
                lemak={menu.lemakKategoriII!}
                karbohidrat={menu.karbohidratKategoriII!}
              />
            )}
          </div>
        )
      )}

      <div className="flex flex-col gap-2">
        <Caption1 className="font-semibold text-fg2">Detail per sekolah</Caption1>
        {menu.distribusi.map((d) => (
          <div key={d.id} className="flex flex-col gap-1 rounded-fluent-m border border-stroke2 p-3">
            <div className="flex items-center justify-between gap-2">
              <Text weight="semibold">{d.sekolah.namaSekolah}</Text>
              <StatusChip jenis="distribusi" status={d.status} />
            </div>
            {(d.porsiDiterimaUmum != null || d.porsiDiterimaKhusus != null) && (
              <Caption1 className="text-fg2">
                Porsi diterima: {d.porsiDiterimaUmum ?? 0} umum + {d.porsiDiterimaKhusus ?? 0} khusus
              </Caption1>
            )}
            {d.porsiDiterima != null && d.porsiDiterimaUmum == null && (
              <Caption1 className="text-fg2">
                Porsi diterima: {d.porsiDiterima}/{menu.jumlahPorsi}
              </Caption1>
            )}
            {(d.layakCount != null || d.tidakLayakCount != null) && (
              <Caption1 className="text-fg2">
                Hasil pemeriksaan: {d.layakCount ?? 0} layak, {d.tidakLayakCount ?? 0} tidak layak
              </Caption1>
            )}
            {d.catatan && <Caption1 className="text-danger">Catatan: {d.catatan}</Caption1>}
          </div>
        ))}
      </div>
    </div>
  );
}

// Tombol tahap berikutnya yg diisi SPPG (berurutan). Setelah berangkat, giliran sekolah.
function AksiTahapSppg({
  d,
  busy,
  onCatat,
}: {
  d: DistribusiData;
  busy: boolean;
  onCatat: (t: TahapSppg) => void;
}) {
  if (d.status !== "dikirim") return null;
  const berikut: TahapSppg | null = !d.disiapkanAt ? "disiapkan" : !d.dikemasAt ? "dikemas" : !d.berangkatAt ? "berangkat" : null;
  if (!berikut) return <Caption1 className="text-fg3">Menunggu sekolah mencatat penerimaan.</Caption1>;
  return (
    <Button
      size="small"
      appearance="primary"
      disabled={busy}
      icon={busy ? <Spinner size="extra-tiny" /> : <CheckmarkCircleRegular />}
      onClick={() => onCatat(berikut)}
    >
      Catat: {LABEL_TAHAP_SPPG[berikut]}
    </Button>
  );
}

// --- Komponen utama ------------------------------------------------------------------

export function SppgDashboard() {
  const [menuList, setMenuList] = useState<Menu[]>([]);
  const [sekolahList, setSekolahList] = useState<SekolahRingkas[]>([]);
  const [rating, setRating] = useState<{ rataRata: number | null; jumlah: number } | null>(null);
  const [loading, setLoading] = useState(true);

  const [zonaWaktu, setZonaWaktu] = useState<Tz>("WIB");
  const [formValue, setFormValue] = useState<MenuFormValue>(() => nilaiFormKosong("WIB"));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<MenuFormValue | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [rowBusy, setRowBusy] = useState<string | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);
  const [tab, setTab] = useState<
    "unggah" | "riwayat" | "bank" | "rencana" | "ahligizi" | "sekolah" | "suara" | "pengaduan"
  >("unggah");
  const [tahapBusy, setTahapBusy] = useState<string | null>(null);
  const toast = useAppToast();

  useEffect(() => {
    fetch("/api/sppg/menu")
      .then((r) => r.json())
      .then((d) => {
        setMenuList(d.menu ?? []);
        if (d.zonaWaktu && d.zonaWaktu !== "WIB") {
          setZonaWaktu(d.zonaWaktu);
          setFormValue((v) => ({ ...v, ...tanggalJamSekarang(TZ_TIMEZONE[d.zonaWaktu as Tz]) }));
        }
      })
      .finally(() => setLoading(false));
    fetch("/api/sppg/rating")
      .then((r) => r.json())
      .then((d) => setRating({ rataRata: d.rataRata ?? null, jumlah: d.jumlah ?? 0 }));
    fetch("/api/sppg/sekolah")
      .then((r) => r.json())
      .then((d) => setSekolahList(d.sekolahList ?? []));
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await fetch("/api/sppg/menu", { method: "POST", body: buildFormData(formValue, zonaWaktu) });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Gagal mengirim menu");
      setSubmitting(false);
      return;
    }

    setMenuList((prev) => [data.menu, ...prev]);
    setFormValue(nilaiFormKosong(zonaWaktu, formValue.sekolahId));
    setSubmitting(false);
    toast("Menu ditetapkan & dikirim ke sekolah", {
      body: data.menu.substitusi
        ? "Tercatat sebagai substitusi dari rencana. Lanjutkan tahapan di tab Riwayat."
        : "Lanjutkan tahapan (disiapkan, dikemas, berangkat) di tab Riwayat Distribusi.",
    });
  }

  function startEdit(menu: Menu) {
    setEditingId(menu.id);
    setEditValue(nilaiFormDariMenu(menu, zonaWaktu));
    setRowError(null);
  }

  async function saveEdit(menuId: string) {
    if (!editValue) return;
    setRowBusy(menuId);
    setRowError(null);

    const res = await fetch(`/api/sppg/menu/${menuId}`, { method: "PATCH", body: buildFormData(editValue, zonaWaktu) });
    const data = await res.json();

    if (!res.ok) {
      setRowError(data.error || "Gagal menyimpan perubahan");
      setRowBusy(null);
      return;
    }

    setMenuList((prev) => prev.map((m) => (m.id === menuId ? data.menu : m)));
    setEditingId(null);
    setEditValue(null);
    setRowBusy(null);
    toast("Perubahan menu tersimpan");
  }

  async function deleteMenu(menuId: string) {
    setRowBusy(menuId);
    setRowError(null);
    const res = await fetch(`/api/sppg/menu/${menuId}`, { method: "DELETE" });

    if (!res.ok) {
      const data = await res.json();
      setRowError(data.error || "Gagal menghapus menu");
      setRowBusy(null);
      return;
    }

    setMenuList((prev) => prev.filter((m) => m.id !== menuId));
    setConfirmDeleteId(null);
    setRowBusy(null);
    toast("Menu dihapus", { intent: "info" });
  }

  async function catatTahap(distribusiId: string, tahap: TahapSppg) {
    setTahapBusy(distribusiId);
    const res = await fetch(`/api/sppg/distribusi/${distribusiId}/tahap`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tahap }),
    });
    const data = await res.json().catch(() => ({}));
    setTahapBusy(null);
    if (!res.ok) {
      toast("Gagal mencatat tahapan", { intent: "error", body: data.error });
      return;
    }
    setMenuList((prev) =>
      prev.map((m) => ({
        ...m,
        distribusi: m.distribusi.map((d) => (d.id === distribusiId ? { ...d, ...data.distribusi } : d)),
      }))
    );
    toast(`Tahap tercatat: ${LABEL_TAHAP_SPPG[tahap]}`);
  }

  const punyaSekolah = sekolahList.length > 0;
  const semuaDistribusi = menuList.flatMap((m) => m.distribusi);
  const nDiterima = semuaDistribusi.filter((d) => d.status === "diterima").length;
  const nBermasalah = semuaDistribusi.filter((d) => d.status === "bermasalah").length;
  const nMenunggu = semuaDistribusi.filter((d) => d.status === "dikirim").length;
  const menuEdit = menuList.find((m) => m.id === editingId) ?? null;
  const menuHapus = menuList.find((m) => m.id === confirmDeleteId) ?? null;

  function batalEdit() {
    setEditingId(null);
    setEditValue(null);
    setRowError(null);
  }

  return (
    <DashboardShell title="Portal SPPG" subtitle="Unggah menu harian & distribusi ke sekolah">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Rating sekolah & orang tua"
          value={rating && rating.jumlah > 0 ? `${rating.rataRata?.toFixed(1)} / 5` : "-"}
          hint={rating ? `${rating.jumlah} rating` : undefined}
          icon={<StarRegular />}
          tone="warning"
        />
        <StatTile label="Menunggu konfirmasi" value={nMenunggu} icon={<VehicleTruckProfileRegular />} tone="brand" />
        <StatTile label="Diterima sekolah" value={nDiterima} icon={<CheckmarkCircleRegular />} tone="success" />
        <StatTile label="Bermasalah" value={nBermasalah} icon={<ErrorCircleRegular />} tone="danger" />
      </div>

      <div className="-mx-1 overflow-x-auto">
        <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as typeof tab)} size="large">
          <Tab value="unggah" icon={<FoodRegular />}>
            Unggah Menu
          </Tab>
          <Tab value="riwayat" icon={<HistoryRegular />}>
            Riwayat Distribusi
          </Tab>
          <Tab value="bank" icon={<BookRegular />}>
            Bank Menu
          </Tab>
          <Tab value="rencana" icon={<CalendarMonthRegular />}>
            Rencana Bulanan
          </Tab>
          <Tab value="ahligizi" icon={<ShieldCheckmarkRegular />}>
            Verifikasi Ahli Gizi
          </Tab>
          <Tab value="sekolah" icon={<BuildingMultipleRegular />}>
            Sekolah Dilayani
          </Tab>
          <Tab value="suara" icon={<EmojiRegular />}>
            Suara Anak
          </Tab>
          <Tab value="pengaduan" icon={<ChatWarningRegular />}>
            Pengaduan
          </Tab>
        </TabList>
      </div>

      {tab === "unggah" && (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1fr_340px]">
          <form onSubmit={handleSubmit} className="min-w-0">
            <SectionCard title="Unggah Menu" description="Kirim menu hari ini ke sekolah tujuan." icon={<FoodRegular />}>
              {!punyaSekolah && (
                <MessageBar layout="multiline" intent="warning">
                  <MessageBarBody>Belum ada sekolah yang terhubung ke SPPG ini.</MessageBarBody>
                </MessageBar>
              )}
              <MenuFormFields
                value={formValue}
                onChange={setFormValue}
                sekolahList={sekolahList}
                zonaWaktu={zonaWaktu}
              />

              {error && (
                <MessageBar layout="multiline" intent="error">
                  <MessageBarBody>{error}</MessageBarBody>
                </MessageBar>
              )}

              <Button
                type="submit"
                appearance="primary"
                size="large"
                disabled={submitting || !punyaSekolah}
                icon={submitting ? <Spinner size="tiny" /> : <SendRegular />}
              >
                {submitting ? "Mengirim..." : "Kirim ke Sekolah"}
              </Button>
            </SectionCard>
          </form>

          <div className="lg:sticky lg:top-20">
            <PanelKebutuhanKhusus sekolahList={sekolahList} />
          </div>
        </div>
      )}

      {tab === "riwayat" && (
        <div className="flex flex-col gap-4">
          {loading && (
            <Skeleton aria-label="Memuat riwayat" className="grid gap-4 lg:grid-cols-2">
              <SkeletonItem size={128} shape="rectangle" />
              <SkeletonItem size={128} shape="rectangle" />
            </Skeleton>
          )}
          {!loading && menuList.length === 0 && (
            <SectionCard>
              <EmptyState
                icon={<HistoryRegular />}
                title="Belum ada menu yang diunggah"
                action={
                  <Button appearance="primary" icon={<AddRegular />} onClick={() => setTab("unggah")}>
                    Unggah menu
                  </Button>
                }
              />
            </SectionCard>
          )}
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            {menuList.map((menu) => {
              const canEdit = menu.distribusi.every((d) => d.status === "dikirim");
              return (
                <SectionCard
                  key={menu.id}
                  icon={<CalendarRegular />}
                  title={formatTanggalPanjang(menu.tanggal)}
                  description={
                    <>
                      {menu.nomorMenu != null && `Menu ${menu.nomorMenu}`}
                      {menu.untukWaktu && ` · ${menu.untukWaktu === "pagi" ? "Makan Pagi" : "Makan Siang"}`}
                      {` · ${menu.jumlahPorsi} porsi`}
                    </>
                  }
                  action={
                    canEdit ? (
                      <>
                        <Tooltip content="Edit menu" relationship="label">
                          <Button appearance="subtle" icon={<EditRegular />} onClick={() => startEdit(menu)} />
                        </Tooltip>
                        <Tooltip content="Hapus menu" relationship="label">
                          <Button
                            appearance="subtle"
                            icon={<DeleteRegular />}
                            onClick={() => {
                              setRowError(null);
                              setConfirmDeleteId(menu.id);
                            }}
                          />
                        </Tooltip>
                      </>
                    ) : undefined
                  }
                >
                  {menu.deskripsi && <Body1 className="text-fg2">{menu.deskripsi}</Body1>}
                  <div className="flex flex-wrap gap-1.5">
                    {menu.terverifikasiAhliGizi ? (
                      <Badge appearance="tint" color="success" shape="rounded" icon={<ShieldCheckmarkRegular />}>
                        Terverifikasi ahli gizi
                      </Badge>
                    ) : (
                      <Badge appearance="tint" color="warning" shape="rounded">
                        Belum diverifikasi ahli gizi
                      </Badge>
                    )}
                    {menu.substitusi && (
                      <Tooltip
                        relationship="description"
                        content={`Rencana: ${menu.rencanaMenu?.bankMenu.nama ?? "-"}. Alasan: ${labelAlasanSubstitusi(menu.alasanSubstitusi)}`}
                      >
                        <Badge appearance="tint" color="warning" shape="rounded">
                          Substitusi dari rencana
                        </Badge>
                      </Tooltip>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {menu.distribusi.map((d) => (
                      <Badge
                        key={d.id}
                        appearance="tint"
                        color={STATUS_COLOR[d.status] ?? "informative"}
                        icon={<BuildingRegular />}
                        shape="rounded"
                      >
                        {d.sekolah.namaSekolah}: {infoStatus("distribusi", d.status).label}
                      </Badge>
                    ))}
                  </div>
                  {menu.distribusi.map((d) => (
                    <Expandable
                      key={d.id}
                      summary={`Lacak distribusi${menu.distribusi.length > 1 ? ` · ${d.sekolah.namaSekolah}` : ""}`}
                      defaultOpen={d.status === "dikirim"}
                    >
                      <TrackingDistribusiView
                        timeZone={TZ_TIMEZONE[zonaWaktu]}
                        tracking={susunTracking(
                          d,
                          menu.substitusi && menu.rencanaMenu
                            ? {
                                rencana: menu.rencanaMenu.bankMenu.nama,
                                aktual: menu.items.map((i) => i.namaMenu).join(", "),
                                alasan: labelAlasanSubstitusi(menu.alasanSubstitusi),
                                catatan: menu.catatanSubstitusi,
                              }
                            : null
                        )}
                        aksi={<AksiTahapSppg d={d} busy={tahapBusy === d.id} onCatat={(t) => catatTahap(d.id, t)} />}
                      />
                    </Expandable>
                  ))}
                  <Expandable summary="Lihat rincian">
                    <RincianMenu menu={menu} />
                  </Expandable>
                </SectionCard>
              );
            })}
          </div>
        </div>
      )}

      {tab === "bank" && <BankMenuSppg />}
      {tab === "rencana" && <RencanaBulananSppg />}
      {tab === "ahligizi" && <AhliGiziPanel />}
      {tab === "sekolah" && <SekolahDilayani />}
      {tab === "suara" && <SuaraAnakSppg />}

      {tab === "pengaduan" && (
        <PengaduanPanel endpoint="/api/sppg/pengaduan" title="Pengaduan Masuk" readOnly showSubmitter />
      )}

      {/* Edit menu: drawer lebar penuh di mobile, panel kanan di desktop */}
      <OverlayDrawer
        position="end"
        size="large"
        open={menuEdit != null && editValue != null}
        onOpenChange={(_, d) => !d.open && batalEdit()}
      >
        <DrawerHeader>
          <DrawerHeaderTitle
            action={<Button appearance="subtle" aria-label="Tutup" icon={<DismissRegular />} onClick={batalEdit} />}
          >
            Edit Menu{menuEdit ? ` · ${formatTanggalPanjang(menuEdit.tanggal)}` : ""}
          </DrawerHeaderTitle>
        </DrawerHeader>
        <DrawerBody>
          {editValue && (
            <MenuFormFields value={editValue} onChange={setEditValue} sekolahList={sekolahList} zonaWaktu={zonaWaktu} />
          )}
          {rowError && editingId && (
            <MessageBar layout="multiline" intent="error" className="mt-4">
              <MessageBarBody>{rowError}</MessageBarBody>
            </MessageBar>
          )}
        </DrawerBody>
        <DrawerFooter>
          <Button
            appearance="primary"
            disabled={rowBusy === editingId}
            icon={rowBusy === editingId ? <Spinner size="tiny" /> : <SaveRegular />}
            onClick={() => editingId && saveEdit(editingId)}
          >
            {rowBusy === editingId ? "Menyimpan..." : "Simpan"}
          </Button>
          <Button onClick={batalEdit}>Batal</Button>
        </DrawerFooter>
      </OverlayDrawer>

      {/* Konfirmasi hapus */}
      <Dialog open={menuHapus != null} onOpenChange={(_, d) => !d.open && setConfirmDeleteId(null)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Hapus menu?</DialogTitle>
            <DialogContent className="flex flex-col gap-3">
              <Body1>
                Menu {menuHapus ? formatTanggalPanjang(menuHapus.tanggal) : ""} beserta distribusinya akan dihapus
                permanen.
              </Body1>
              {rowError && (
                <MessageBar layout="multiline" intent="error">
                  <MessageBarBody>{rowError}</MessageBarBody>
                </MessageBar>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setConfirmDeleteId(null)}>Batal</Button>
              <Button
                appearance="primary"
                disabled={rowBusy === confirmDeleteId}
                icon={rowBusy === confirmDeleteId ? <Spinner size="tiny" /> : <DeleteRegular />}
                onClick={() => confirmDeleteId && deleteMenu(confirmDeleteId)}
              >
                Ya, hapus
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </DashboardShell>
  );
}
