"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Body1,
  Button,
  Caption1,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  Skeleton,
  SkeletonItem,
  Spinner,
  Text,
  Textarea,
} from "@fluentui/react-components";
import {
  CheckmarkRegular,
  DismissRegular,
  EditRegular,
  LockClosedRegular,
  ShieldCheckmarkRegular,
} from "@fluentui/react-icons";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedRadioGroup } from "@/components/ui/radio-group";
import { useAppToast } from "@/components/ui/toast";
import { RingkasanGiziSiklus } from "@/components/gizi-siklus-summary";
import { RincianItemBank, type BankMenu } from "@/components/sppg/bank-menu-sppg";

type Keputusan = "disetujui" | "revisi" | "ditolak";

// Mode Ahli Gizi (Tema D, UT Des 2026). Jawaban tim: ahli gizi internal SPPG memakai akun
// SPPG yg sama; dilindungi PIN 6 angka terpisah + nama ahli gizi di tiap keputusan.
export function AhliGiziPanel() {
  const [data, setData] = useState<{ bankMenu: BankMenu[]; pinDiatur: boolean; namaAhliGizi: string | null } | null>(null);
  const muat = useCallback(() => {
    fetch("/api/sppg/bank-menu")
      .then((r) => r.json())
      .then((d) => setData({ bankMenu: d.bankMenu ?? [], pinDiatur: !!d.pinDiatur, namaAhliGizi: d.namaAhliGizi ?? null }));
  }, []);
  useEffect(() => {
    muat();
  }, [muat]);

  if (!data) {
    return (
      <Skeleton aria-label="Memuat">
        <SkeletonItem size={64} />
      </Skeleton>
    );
  }

  const antrean = data.bankMenu.filter((m) => m.status === "menunggu_verifikasi");
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1fr_340px]">
      <SectionCard
        title="Menunggu verifikasi"
        description="Periksa nama, bahan, nilai gizi, dan foto referensi. Setujui sekali, lalu menu bisa dipakai di rencana bulanan."
        icon={<ShieldCheckmarkRegular />}
      >
        {!data.pinDiatur && (
          <MessageBar intent="warning" layout="multiline">
            <MessageBarBody>Atur PIN ahli gizi dulu (panel kanan) sebelum memverifikasi menu.</MessageBarBody>
          </MessageBar>
        )}
        {antrean.length === 0 && (
          <EmptyState icon={<CheckmarkRegular />} title="Tidak ada menu yang menunggu verifikasi" />
        )}
        <div className="flex flex-col gap-4">
          {antrean.map((m) => (
            <KartuVerifikasi
              key={m.id}
              menu={m}
              namaDefault={data.namaAhliGizi ?? ""}
              disabled={!data.pinDiatur}
              onSelesai={muat}
            />
          ))}
        </div>
      </SectionCard>
      <AturPin pinDiatur={data.pinDiatur} namaAhliGizi={data.namaAhliGizi} onSelesai={muat} />
    </div>
  );
}

function KartuVerifikasi({
  menu,
  namaDefault,
  disabled,
  onSelesai,
}: {
  menu: BankMenu;
  namaDefault: string;
  disabled: boolean;
  onSelesai: () => void;
}) {
  const [keputusan, setKeputusan] = useState<Keputusan>("disetujui");
  const [catatan, setCatatan] = useState("");
  const [nama, setNama] = useState(namaDefault);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useAppToast();

  async function kirim() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/sppg/ahli-gizi/keputusan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bankMenuId: menu.id, keputusan, catatan: catatan.trim() || undefined, namaAhliGizi: nama, pin }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(d.error ?? "Gagal menyimpan keputusan");
      return;
    }
    toast(
      keputusan === "disetujui" ? `"${menu.nama}" disetujui & masuk bank menu` : `"${menu.nama}" dikembalikan (${keputusan})`
    );
    onSelesai();
  }

  return (
    <div className="flex flex-col gap-3 rounded-fluent-l border border-stroke2 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Text weight="semibold">{menu.nama}</Text>
        <Badge appearance="outline" shape="rounded">
          v{menu.versi}
        </Badge>
      </div>
      {menu.deskripsi && <Caption1 className="text-fg2">{menu.deskripsi}</Caption1>}
      <RincianItemBank menu={menu} />
      <RingkasanGiziSiklus items={menu.items} jenjang={menu.jenjang} untukWaktu={menu.untukWaktu ?? ""} />
      <SegmentedRadioGroup<Keputusan>
        label="Keputusan"
        value={keputusan}
        onChange={setKeputusan}
        options={[
          { value: "disetujui", label: "Setujui" },
          { value: "revisi", label: "Minta revisi" },
          { value: "ditolak", label: "Tolak" },
        ]}
      />
      <Field
        label={keputusan === "ditolak" ? "Alasan ditolak" : keputusan === "revisi" ? "Komponen yang harus diperbaiki" : "Catatan (opsional)"}
        required={keputusan !== "disetujui"}
      >
        <Textarea value={catatan} onChange={(_, d) => setCatatan(d.value)} resize="vertical" maxLength={1000} />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Nama ahli gizi" required>
          <Input value={nama} onChange={(_, d) => setNama(d.value)} />
        </Field>
        <Field label="PIN ahli gizi" required>
          <Input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(_, d) => setPin(d.value.replace(/\D/g, ""))}
            contentBefore={<LockClosedRegular />}
          />
        </Field>
      </div>
      {error && (
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      )}
      <Button
        appearance="primary"
        className="self-start"
        disabled={disabled || busy || pin.length !== 6 || nama.trim().length < 3 || (keputusan !== "disetujui" && !catatan.trim())}
        icon={busy ? <Spinner size="tiny" /> : keputusan === "disetujui" ? <CheckmarkRegular /> : keputusan === "revisi" ? <EditRegular /> : <DismissRegular />}
        onClick={kirim}
      >
        Simpan keputusan
      </Button>
    </div>
  );
}

function AturPin({
  pinDiatur,
  namaAhliGizi,
  onSelesai,
}: {
  pinDiatur: boolean;
  namaAhliGizi: string | null;
  onSelesai: () => void;
}) {
  const [nama, setNama] = useState(namaAhliGizi ?? "");
  const [pinLama, setPinLama] = useState("");
  const [pinBaru, setPinBaru] = useState("");
  const [ulang, setUlang] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useAppToast();
  const angka = (v: string) => v.replace(/\D/g, "").slice(0, 6);

  async function simpan() {
    setError(null);
    if (pinBaru !== ulang) {
      setError("Ulangi PIN tidak sama");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/sppg/ahli-gizi/pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ namaAhliGizi: nama, pinBaru, pinLama: pinDiatur ? pinLama : undefined }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(d.error ?? "Gagal menyimpan PIN");
      return;
    }
    setPinLama("");
    setPinBaru("");
    setUlang("");
    toast("PIN ahli gizi tersimpan");
    onSelesai();
  }

  return (
    <SectionCard
      title={pinDiatur ? "Ganti PIN ahli gizi" : "Atur PIN ahli gizi"}
      description="PIN 6 angka khusus ahli gizi, terpisah dari kata sandi akun SPPG. Lupa PIN? Minta Dinas mereset."
      icon={<LockClosedRegular />}
    >
      <Body1 className="text-fg2">
        {pinDiatur ? `Ahli gizi terdaftar: ${namaAhliGizi ?? "-"}` : "Belum ada PIN. Diisi oleh ahli gizi sendiri."}
      </Body1>
      <Field label="Nama ahli gizi" required>
        <Input value={nama} onChange={(_, d) => setNama(d.value)} />
      </Field>
      {pinDiatur && (
        <Field label="PIN lama" required>
          <Input type="password" inputMode="numeric" value={pinLama} onChange={(_, d) => setPinLama(angka(d.value))} />
        </Field>
      )}
      <Field label="PIN baru (6 angka)" required>
        <Input type="password" inputMode="numeric" value={pinBaru} onChange={(_, d) => setPinBaru(angka(d.value))} />
      </Field>
      <Field label="Ulangi PIN baru" required>
        <Input type="password" inputMode="numeric" value={ulang} onChange={(_, d) => setUlang(angka(d.value))} />
      </Field>
      {error && (
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      )}
      <Button
        appearance="primary"
        disabled={busy || pinBaru.length !== 6 || ulang.length !== 6 || nama.trim().length < 3 || (pinDiatur && pinLama.length !== 6)}
        icon={busy ? <Spinner size="tiny" /> : <LockClosedRegular />}
        onClick={simpan}
      >
        Simpan PIN
      </Button>
    </SectionCard>
  );
}
