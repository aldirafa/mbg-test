"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Caption1, Field, Input, Skeleton, SkeletonItem, Switch, Text } from "@fluentui/react-components";
import { AddRegular, ContactCardRegular, DeleteRegular, EditRegular, SaveRegular } from "@fluentui/react-icons";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { useAppToast } from "@/components/ui/toast";
import { LABEL_INSTANSI } from "@/lib/insiden";

type Instansi = "sppg" | "puskesmas" | "dinkes" | "disdik" | "bgn" | "lainnya";
type Kontak = {
  id: string;
  nama: string;
  instansi: Instansi;
  email: string | null;
  noWa: string | null;
  kabupatenKota: string | null;
  aktif: boolean;
};
type Draft = { nama: string; instansi: Instansi | null; email: string; noWa: string; kabupatenKota: string; aktif: boolean };

const KOSONG: Draft = { nama: "", instansi: null, email: "", noWa: "", kabupatenKota: "", aktif: true };
const OPSI_INSTANSI = (Object.keys(LABEL_INSTANSI) as Instansi[]).map((v) => ({ value: v, label: LABEL_INSTANSI[v] }));

function FormKontak({ awal, onSelesai, onBatal }: { awal: Kontak | null; onSelesai: () => Promise<void>; onBatal: () => void }) {
  const toast = useAppToast();
  const [d, setD] = useState<Draft>(
    awal
      ? {
          nama: awal.nama,
          instansi: awal.instansi,
          email: awal.email ?? "",
          noWa: awal.noWa ?? "",
          kabupatenKota: awal.kabupatenKota ?? "",
          aktif: awal.aktif,
        }
      : KOSONG
  );
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  async function simpan() {
    setBusy(true);
    const res = await fetch(awal ? `/api/dinas/kontak-instansi/${awal.id}` : "/api/dinas/kontak-instansi", {
      method: awal ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(d),
    });
    const r = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      toast(r.error ?? "Gagal menyimpan kontak", { intent: "error" });
      return;
    }
    toast(awal ? "Kontak diperbarui" : "Kontak ditambahkan");
    await onSelesai();
  }

  return (
    <div className="grid grid-cols-1 gap-3 rounded-fluent-m bg-bg2 p-3 sm:grid-cols-2">
      <Field label="Nama kontak / unit" required>
        <Input value={d.nama} onChange={(_, v) => set("nama", v.value)} maxLength={120} />
      </Field>
      <Field label="Instansi" required>
        <Select aria-label="Instansi" value={d.instansi} onChange={(v) => set("instansi", v)} options={OPSI_INSTANSI} />
      </Field>
      <Field label="Email">
        <Input type="email" value={d.email} onChange={(_, v) => set("email", v.value)} maxLength={200} />
      </Field>
      <Field label="Nomor WhatsApp">
        <Input type="tel" value={d.noWa} onChange={(_, v) => set("noWa", v.value)} maxLength={30} />
      </Field>
      <Field label="Kabupaten/Kota" hint="Kosongkan bila menerima alert dari semua wilayah">
        <Input value={d.kabupatenKota} onChange={(_, v) => set("kabupatenKota", v.value)} maxLength={120} />
      </Field>
      <Field label="Status">
        <Switch checked={d.aktif} onChange={(_, v) => set("aktif", v.checked)} label={d.aktif ? "Aktif menerima alert" : "Nonaktif"} />
      </Field>
      <div className="flex gap-2 sm:col-span-2">
        <Button onClick={onBatal} disabled={busy}>
          Batal
        </Button>
        <Button appearance="primary" icon={<SaveRegular />} onClick={simpan} disabled={busy || !d.nama.trim() || !d.instansi}>
          Simpan
        </Button>
      </div>
    </div>
  );
}

function KontakContent() {
  const toast = useAppToast();
  const [list, setList] = useState<Kontak[] | null>(null);
  const [edit, setEdit] = useState<Kontak | "baru" | null>(null);

  function load() {
    return fetch("/api/dinas/kontak-instansi")
      .then((r) => r.json())
      .then((d) => setList(d.kontak ?? []));
  }
  useEffect(() => {
    load();
  }, []);

  async function hapus(k: Kontak) {
    if (!window.confirm(`Hapus kontak ${k.nama}? Kontak ini tidak akan menerima alert insiden lagi.`)) return;
    const res = await fetch(`/api/dinas/kontak-instansi/${k.id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Kontak dihapus");
      await load();
    } else toast("Gagal menghapus kontak", { intent: "error" });
  }

  if (!list)
    return (
      <Skeleton aria-label="Memuat kontak" className="flex flex-col gap-2">
        <SkeletonItem size={20} />
        <SkeletonItem size={20} />
      </Skeleton>
    );

  return (
    <div className="flex flex-col gap-3">
      <Caption1 className="text-fg3">
        Penerima alert insiden lewat email & WhatsApp: SPPG, Puskesmas, Dinas Kesehatan, Dinas Pendidikan, BGN. Alert
        dikirim saat laporan awal masuk dan saat insiden dikonfirmasi. Nomor WA SPPG diambil dari profil SPPG.
      </Caption1>
      {edit === "baru" ? (
        <FormKontak awal={null} onBatal={() => setEdit(null)} onSelesai={async () => (await load(), setEdit(null))} />
      ) : (
        <div>
          <Button icon={<AddRegular />} onClick={() => setEdit("baru")}>
            Tambah kontak
          </Button>
        </div>
      )}
      {list.length === 0 && edit !== "baru" && (
        <EmptyState icon={<ContactCardRegular />} title="Belum ada kontak instansi" description="Alert insiden baru terkirim ke akun Dinas & SPPG di aplikasi." />
      )}
      <ul className="flex flex-col divide-y divide-stroke2">
        {list.map((k) =>
          edit !== "baru" && edit?.id === k.id ? (
            <li key={k.id} className="py-2">
              <FormKontak awal={k} onBatal={() => setEdit(null)} onSelesai={async () => (await load(), setEdit(null))} />
            </li>
          ) : (
            <li key={k.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <Text weight="semibold" className={k.aktif ? "" : "text-fg3"}>
                  {k.nama}
                </Text>{" "}
                <Badge appearance="tint" shape="rounded" color={k.aktif ? "brand" : "subtle"}>
                  {LABEL_INSTANSI[k.instansi]}
                </Badge>
                {!k.aktif && (
                  <Badge appearance="outline" shape="rounded" className="ml-1">
                    Nonaktif
                  </Badge>
                )}
                <Caption1 className="block! text-fg3">
                  {[k.email, k.noWa ? `WA ${k.noWa}` : null, k.kabupatenKota ?? "Semua wilayah"].filter(Boolean).join(" · ")}
                </Caption1>
              </div>
              <span className="flex gap-1">
                <Button size="small" appearance="subtle" icon={<EditRegular />} aria-label={`Ubah ${k.nama}`} onClick={() => setEdit(k)} />
                <Button size="small" appearance="subtle" icon={<DeleteRegular />} aria-label={`Hapus ${k.nama}`} onClick={() => hapus(k)} />
              </span>
            </li>
          )
        )}
      </ul>
    </div>
  );
}

export function KontakInstansiManager() {
  return (
    <CollapsibleCard
      title="Kontak Instansi (Alert Insiden)"
      description="Puskesmas, Dinkes, Disdik, BGN · email & WhatsApp"
      icon={<ContactCardRegular />}
    >
      <KontakContent />
    </CollapsibleCard>
  );
}
