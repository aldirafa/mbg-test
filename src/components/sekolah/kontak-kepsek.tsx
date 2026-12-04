"use client";

import { useState } from "react";
import { Button, Caption1, Field, Input } from "@fluentui/react-components";
import { PersonRegular, SaveRegular } from "@fluentui/react-icons";
import { SectionCard } from "@/components/ui/section-card";
import { useAppToast } from "@/components/ui/toast";

export type KontakKepsek = { nama: string | null; email: string | null; noWa: string | null };

// Kontak kepala sekolah (Tema E): tujuan eskalasi bila konfirmasi/refleksi terlambat > 24 jam
// (jawaban tim: operator -> kepala sekolah -> Dinas). Diisi oleh sekolah sendiri.
export function KontakKepsekCard({ awal, onSimpan }: { awal: KontakKepsek | undefined; onSimpan?: () => void }) {
  const toast = useAppToast();
  // Nilai awal dibaca sekali; pemanggil me-remount (key) bila data profil berganti.
  const [nama, setNama] = useState(awal?.nama ?? "");
  const [email, setEmail] = useState(awal?.email ?? "");
  const [noWa, setNoWa] = useState(awal?.noWa ?? "");
  const [busy, setBusy] = useState(false);

  const kosong = !email.trim() && !noWa.trim();

  async function simpan() {
    setBusy(true);
    const res = await fetch("/api/sekolah/profil", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nama, email, noWa }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      toast(d.error ?? "Gagal menyimpan kontak", { intent: "error" });
      return;
    }
    toast("Kontak kepala sekolah disimpan");
    onSimpan?.();
  }

  return (
    <SectionCard
      title="Kontak Kepala Sekolah"
      description="Dikabari otomatis bila konfirmasi penerimaan atau refleksi mingguan terlambat lebih dari 24 jam."
      icon={<PersonRegular />}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Nama kepala sekolah" className="sm:col-span-2">
          <Input value={nama} onChange={(_, d) => setNama(d.value)} maxLength={120} />
        </Field>
        <Field label="Email">
          <Input type="email" value={email} onChange={(_, d) => setEmail(d.value)} maxLength={200} />
        </Field>
        <Field label="Nomor WhatsApp" hint="Contoh: 0812 3456 7890">
          <Input type="tel" inputMode="tel" value={noWa} onChange={(_, d) => setNoWa(d.value)} maxLength={30} />
        </Field>
      </div>
      {kosong && (
        <Caption1 className="text-warning">
          Belum ada email atau WhatsApp. Tanpa kontak ini, pengingat lanjutan tidak bisa sampai ke kepala sekolah.
        </Caption1>
      )}
      <div>
        <Button appearance="primary" icon={<SaveRegular />} onClick={simpan} disabled={busy}>
          Simpan kontak
        </Button>
      </div>
    </SectionCard>
  );
}
