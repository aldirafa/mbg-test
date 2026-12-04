"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Button,
  Caption1,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerHeaderTitle,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  OverlayDrawer,
  Skeleton,
  SkeletonItem,
  Spinner,
  Text,
  Textarea,
} from "@fluentui/react-components";
import {
  AddRegular,
  BookRegular,
  CopyRegular,
  DeleteRegular,
  DismissRegular,
  EditRegular,
  HistoryRegular,
  SaveRegular,
  SendRegular,
} from "@fluentui/react-icons";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Expandable } from "@/components/ui/expandable";
import { StatusChip } from "@/components/ui/status-chip";
import { Select } from "@/components/ui/select";
import { FotoInput } from "@/components/ui/foto-input";
import { useAppToast } from "@/components/ui/toast";
import { RingkasanGiziSiklus } from "@/components/gizi-siklus-summary";
import {
  GrupForm,
  ItemEditor,
  itemFormDariData,
  itemKosong,
  itemsKeJson,
  type ItemForm,
  type MenuItemData,
} from "@/components/sppg/menu-item-form";
import { infoStatus } from "@/lib/status";
import { URUTAN_STATUS_BANK_MENU, type StatusBankMenu } from "@/lib/bank-menu";
import { SEMUA_JENJANG, type Jenjang } from "@/lib/jenjang";
import { formatAngkaID } from "@/lib/format";

export type BankMenu = {
  id: string;
  nama: string;
  jenjang: Jenjang | null;
  untukWaktu: "pagi" | "siang" | null;
  deskripsi: string | null;
  fotoUrl: string | null;
  status: StatusBankMenu;
  catatanAhliGizi: string | null;
  versi: number;
  diputuskanOlehNama: string | null;
  diputuskanAt: string | null;
  updatedAt: string;
  items: MenuItemData[];
  riwayat: { id: string; status: StatusBankMenu; catatan: string | null; olehNama: string; createdAt: string }[];
  _count: { menuHarian: number; rencana: number };
};

type FormBank = {
  nama: string;
  jenjang: Jenjang | "";
  untukWaktu: "pagi" | "siang" | "";
  deskripsi: string;
  foto: File | null;
  items: ItemForm[];
};

const formKosong = (): FormBank => ({ nama: "", jenjang: "", untukWaktu: "", deskripsi: "", foto: null, items: [itemKosong()] });

function tgl(iso: string) {
  return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function RincianItemBank({ menu }: { menu: Pick<BankMenu, "items" | "fotoUrl" | "nama"> }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[160px_1fr]">
      {menu.fotoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={menu.fotoUrl}
          alt={`Foto referensi ${menu.nama}`}
          className="h-32 w-full rounded-fluent-m border border-stroke2 bg-bg3 object-cover"
        />
      ) : (
        <div className="flex h-32 items-center justify-center rounded-fluent-m border border-dashed border-stroke2 p-2 text-center">
          <Caption1 className="text-danger">Belum ada foto referensi</Caption1>
        </div>
      )}
      <ul className="flex flex-col gap-1">
        {menu.items.map((it) => (
          <li key={it.id} className="flex flex-wrap items-baseline justify-between gap-x-2">
            <Text>{it.namaMenu}</Text>
            <Caption1 className="tabular-nums text-fg3">
              {formatAngkaID(it.energi)} kkal · P {formatAngkaID(it.proteinHewani + it.proteinNabati)} g · L{" "}
              {formatAngkaID(it.lemak)} g · K {formatAngkaID(it.karbohidrat)} g
            </Caption1>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Bank menu SPPG (Tema D, UT Des 2026). Status & keterangan dari jawaban tim: Draft ->
// Menunggu verifikasi -> Revisi/Disetujui/Ditolak. Riwayat tiap menu tersimpan.
export function BankMenuSppg() {
  const [list, setList] = useState<BankMenu[] | null>(null);
  const [filter, setFilter] = useState<StatusBankMenu | "semua">("semua");
  const [editId, setEditId] = useState<string | "baru" | null>(null);
  const [form, setForm] = useState<FormBank>(formKosong);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toast = useAppToast();

  const muat = useCallback(() => {
    fetch("/api/sppg/bank-menu")
      .then((r) => r.json())
      .then((d) => setList(d.bankMenu ?? []));
  }, []);
  useEffect(() => {
    muat();
  }, [muat]);

  function bukaBaru() {
    setForm(formKosong());
    setError(null);
    setEditId("baru");
  }
  function bukaEdit(m: BankMenu) {
    setForm({
      nama: m.nama,
      jenjang: m.jenjang ?? "",
      untukWaktu: m.untukWaktu ?? "",
      deskripsi: m.deskripsi ?? "",
      foto: null,
      items: itemFormDariData(m.items),
    });
    setError(null);
    setEditId(m.id);
  }

  async function simpan() {
    setBusy("form");
    setError(null);
    const fd = new FormData();
    fd.set("nama", form.nama);
    if (form.jenjang) fd.set("jenjang", form.jenjang);
    if (form.untukWaktu) fd.set("untukWaktu", form.untukWaktu);
    fd.set("deskripsi", form.deskripsi);
    if (form.foto) fd.set("foto", form.foto);
    fd.set("items", itemsKeJson(form.items));
    const res = await fetch(editId === "baru" ? "/api/sppg/bank-menu" : `/api/sppg/bank-menu/${editId}`, {
      method: editId === "baru" ? "POST" : "PATCH",
      body: fd,
    });
    const d = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) {
      setError(d.error ?? "Gagal menyimpan");
      return;
    }
    toast("Tersimpan sebagai Draft", { body: "Ajukan ke ahli gizi kalau sudah lengkap." });
    setEditId(null);
    muat();
  }

  async function aksi(id: string, url: string, method: string, pesan: string) {
    setBusy(id);
    const res = await fetch(url, { method });
    const d = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) {
      toast("Gagal", { intent: "error", body: d.error });
      return;
    }
    toast(pesan);
    muat();
  }

  if (!list) {
    return (
      <Skeleton aria-label="Memuat bank menu">
        <SkeletonItem size={64} />
      </Skeleton>
    );
  }

  const jumlah = Object.fromEntries(URUTAN_STATUS_BANK_MENU.map((s) => [s, list.filter((m) => m.status === s).length]));
  const tampil = filter === "semua" ? list : list.filter((m) => m.status === filter);

  return (
    <div className="flex flex-col gap-4">
      {/* Kartu status bank menu (usulan tim) -- sekaligus filter */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {URUTAN_STATUS_BANK_MENU.map((s) => {
          const info = infoStatus("bankMenu", s);
          const aktif = filter === s;
          return (
            <button
              key={s}
              type="button"
              aria-pressed={aktif}
              onClick={() => setFilter(aktif ? "semua" : s)}
              className={`flex flex-col gap-1 rounded-fluent-m border p-3 text-left transition-colors ${
                aktif ? "border-brand bg-brand-bg" : "border-stroke2 bg-bg1 hover:bg-subtle-hover"
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <Text weight="semibold">{info.label}</Text>
                <Text weight="bold" className="tabular-nums">
                  {jumlah[s]}
                </Text>
              </span>
              <Caption1 className="text-fg3">{info.definisi}</Caption1>
            </button>
          );
        })}
      </div>

      <SectionCard
        title="Bank Menu"
        description="Master menu SPPG. Menu disetujui ahli gizi sekali, lalu dipilih di rencana bulanan & menu harian. Semua perubahan tersimpan di riwayat."
        icon={<BookRegular />}
        action={
          <Button appearance="primary" icon={<AddRegular />} onClick={bukaBaru} className="shrink-0 whitespace-nowrap">
            Menu baru
          </Button>
        }
      >
        {tampil.length === 0 && (
          <EmptyState
            icon={<BookRegular />}
            title={filter === "semua" ? "Bank menu masih kosong" : `Tidak ada menu berstatus ${infoStatus("bankMenu", filter).label}`}
            description={filter === "semua" ? "Tambahkan menu beserta foto referensi & nilai gizinya." : undefined}
          />
        )}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {tampil.map((m) => (
            <div key={m.id} className="flex flex-col gap-3 rounded-fluent-l border border-stroke2 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col">
                  <Text weight="semibold">{m.nama}</Text>
                  <Caption1 className="text-fg3">
                    v{m.versi}
                    {m.untukWaktu && ` · Makan ${m.untukWaktu}`}
                    {m.jenjang && ` · ${m.jenjang}`}
                    {` · dipakai ${m._count.menuHarian}x`}
                  </Caption1>
                </div>
                <StatusChip jenis="bankMenu" status={m.status} />
              </div>
              {(m.status === "revisi" || m.status === "ditolak") && m.catatanAhliGizi && (
                <MessageBar intent={m.status === "ditolak" ? "error" : "warning"} layout="multiline">
                  <MessageBarBody>
                    <MessageBarTitle>{m.status === "ditolak" ? "Alasan ditolak" : "Perlu diperbaiki"}</MessageBarTitle>
                    {m.catatanAhliGizi}
                    {m.diputuskanOlehNama && ` — ${m.diputuskanOlehNama}`}
                  </MessageBarBody>
                </MessageBar>
              )}
              {m.status === "disetujui" && m.diputuskanOlehNama && (
                <Caption1 className="text-success">
                  Disetujui {m.diputuskanOlehNama}
                  {m.diputuskanAt && `, ${tgl(m.diputuskanAt)}`}
                </Caption1>
              )}
              <RincianItemBank menu={m} />
              <div className="flex flex-wrap gap-2">
                {(m.status === "draft" || m.status === "revisi" || m.status === "ditolak") && (
                  <Button size="small" icon={<EditRegular />} onClick={() => bukaEdit(m)}>
                    {m.status === "draft" ? "Ubah" : "Perbaiki"}
                  </Button>
                )}
                {(m.status === "draft" || m.status === "revisi") && (
                  <Button
                    size="small"
                    appearance="primary"
                    disabled={busy === m.id}
                    icon={busy === m.id ? <Spinner size="extra-tiny" /> : <SendRegular />}
                    onClick={() => aksi(m.id, `/api/sppg/bank-menu/${m.id}/ajukan`, "POST", "Diajukan ke ahli gizi")}
                  >
                    Ajukan ke ahli gizi
                  </Button>
                )}
                {m.status === "disetujui" && (
                  <Button
                    size="small"
                    icon={<CopyRegular />}
                    disabled={busy === m.id}
                    onClick={() =>
                      aksi(m.id, `/api/sppg/bank-menu?salinDari=${m.id}`, "POST", "Versi baru dibuat sebagai Draft")
                    }
                  >
                    Buat versi baru
                  </Button>
                )}
                {m.status === "draft" && m._count.menuHarian === 0 && m._count.rencana === 0 && (
                  <Button
                    size="small"
                    appearance="subtle"
                    icon={<DeleteRegular />}
                    disabled={busy === m.id}
                    onClick={() => aksi(m.id, `/api/sppg/bank-menu/${m.id}`, "DELETE", "Draft dihapus")}
                  >
                    Hapus draft
                  </Button>
                )}
              </div>
              <Expandable summary={<span className="inline-flex items-center gap-1"><HistoryRegular /> Riwayat ({m.riwayat.length})</span>}>
                <ol className="flex flex-col gap-1.5">
                  {m.riwayat.map((r) => (
                    <li key={r.id} className="flex flex-col">
                      <span className="flex flex-wrap items-center gap-2">
                        <Badge appearance="tint" shape="rounded" size="small">
                          {infoStatus("bankMenu", r.status).label}
                        </Badge>
                        <Caption1 className="text-fg3">
                          {tgl(r.createdAt)} · {r.olehNama}
                        </Caption1>
                      </span>
                      {r.catatan && <Caption1 className="text-fg2">{r.catatan}</Caption1>}
                    </li>
                  ))}
                </ol>
              </Expandable>
            </div>
          ))}
        </div>
      </SectionCard>

      <OverlayDrawer position="end" size="large" open={editId != null} onOpenChange={(_, d) => !d.open && setEditId(null)}>
        <DrawerHeader>
          <DrawerHeaderTitle
            action={<Button appearance="subtle" aria-label="Tutup" icon={<DismissRegular />} onClick={() => setEditId(null)} />}
          >
            {editId === "baru" ? "Menu baru" : "Ubah menu"}
          </DrawerHeaderTitle>
        </DrawerHeader>
        <DrawerBody>
          <div className="flex flex-col gap-5">
            <Field label="Nama menu" required hint="Mis. Nasi, Ayam Goreng, Tumis Kangkung, Pisang">
              <Input value={form.nama} maxLength={120} onChange={(_, d) => setForm({ ...form, nama: d.value })} />
            </Field>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Waktu makan (opsional)">
                <Select
                  value={form.untukWaktu || null}
                  onChange={(v) => setForm({ ...form, untukWaktu: v })}
                  options={[
                    { value: "pagi", label: "Makan Pagi" },
                    { value: "siang", label: "Makan Siang" },
                  ]}
                  placeholder="Semua waktu"
                  aria-label="Waktu makan"
                />
              </Field>
              <Field label="Jenjang (opsional)" hint="Menentukan standar evaluasi gizi">
                <Select
                  value={form.jenjang || null}
                  onChange={(v) => setForm({ ...form, jenjang: v })}
                  options={SEMUA_JENJANG.map((j) => ({ value: j, label: j }))}
                  placeholder="Semua jenjang"
                  aria-label="Jenjang"
                />
              </Field>
            </div>
            <Field label="Keterangan / bahan utama (opsional)">
              <Textarea
                value={form.deskripsi}
                maxLength={500}
                resize="vertical"
                onChange={(_, d) => setForm({ ...form, deskripsi: d.value })}
              />
            </Field>
            <GrupForm judul="Foto referensi" deskripsi="Wajib sebelum diajukan. Dipakai berulang, dikompres otomatis maks. 300 KB.">
              <FotoInput
                file={form.foto}
                onChange={(f) => setForm({ ...form, foto: f })}
                placeholder={editId !== "baru" && list.find((m) => m.id === editId)?.fotoUrl ? "Ganti foto referensi..." : "Pilih foto referensi..."}
              />
            </GrupForm>
            <GrupForm
              judul="Item & nilai gizi"
              deskripsi="Nilai gizi per bahan diisi manual oleh ahli gizi (integrasi TKPI otomatis ditunda)."
            >
              <ItemEditor items={form.items} onChange={(items) => setForm({ ...form, items })} />
            </GrupForm>
            <RingkasanGiziSiklus items={form.items} jenjang={form.jenjang || null} untukWaktu={form.untukWaktu} />
            {error && (
              <MessageBar intent="error" layout="multiline">
                <MessageBarBody>{error}</MessageBarBody>
              </MessageBar>
            )}
          </div>
        </DrawerBody>
        <DrawerFooter>
          <Button
            appearance="primary"
            disabled={busy === "form"}
            icon={busy === "form" ? <Spinner size="tiny" /> : <SaveRegular />}
            onClick={simpan}
          >
            Simpan sebagai Draft
          </Button>
          <Button onClick={() => setEditId(null)}>Batal</Button>
        </DrawerFooter>
      </OverlayDrawer>
    </div>
  );
}
