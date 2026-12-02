"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  Body1,
  Button,
  Caption1,
  Divider,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  ProgressBar,
  Radio,
  RadioGroup,
  Skeleton,
  SkeletonItem,
  Spinner,
  Subtitle2,
  Text,
  Textarea,
} from "@fluentui/react-components";
import {
  CheckmarkCircleFilled,
  CircleRegular,
  DismissRegular,
  DocumentSignatureRegular,
  InfoRegular,
  PhoneRegular,
  SendRegular,
} from "@fluentui/react-icons";
import { DashboardShell } from "@/components/dashboard-shell";
import { LabeledCheckbox } from "@/components/ui/checkbox";
import { SectionCard } from "@/components/ui/section-card";
import { InfoPenggunaanData } from "@/components/orangtua/info-penggunaan-data";
import {
  KEBUTUHAN_KHUSUS_KOSONG,
  KebutuhanKhususPicker,
  type KebutuhanKhususDraft,
} from "@/components/orangtua/kebutuhan-khusus-picker";
import { ARTI_PILIHAN_KESEDIAAN } from "@/lib/info-data-anak";

// Formulir persetujuan orang tua (feedback tim Prof Elly, 20 Sep, dari screenshot
// "FORMULIR PERSETUJUAN PROGRAM MAKAN BERGIZI GRATIS") -- gate SEBELUM orang tua bisa
// pakai fitur harian aplikasi (menu, konfirmasi terima, rating, pengaduan). Per ANAK
// (keputusan eksplisit user): dashboard diblokir sampai SEMUA anak yang terhubung ke
// akun ini punya record PersetujuanOrangtua. Identitas siswa (Nama Siswa, Kelas) &
// data orang tua (Nama Orang Tua/Wali) ditampilkan read-only dari data yang udah ada
// (Siswa/Orangtua) -- tanda tangan = checkbox + nama diketik ulang (lihat catatan di
// schema.prisma soal bagian "D. Tanda Tangan" yang gak kebaca lengkap dari screenshot).
//
// UT Des 2026: penjelasan penggunaan data (wajib dibaca), arti tiap pilihan kesediaan,
// alergi/disabilitas jadi checklist terstruktur (cuma ditanya di pengisian AWAL), &
// mode "ubah" buat ganti keputusan dari tab Profil Anak (tiap perubahan masuk riwayat).

export type ChildPersetujuan = {
  siswa: { id: string; nama: string; kelas: string | null; nisNisn: string; namaSekolah: string };
  orangtua: { nama: string; noWa: string | null };
  persetujuan: {
    noHpOrangTua: string;
    bersedia: boolean;
    alasanTidakBersedia: string | null;
    namaTandaTangan: string;
    // LEGACY: alergi teks bebas dari formulir sebelum UT Des 2026.
    adaAlergi: boolean | null;
    jenisAlergi: string | null;
    createdAt: string;
    updatedAt: string;
  } | null;
  kebutuhanKhusus: { alergi: string[]; disabilitas: string[]; lainnya: string | null; updatedAt: string } | null;
  riwayat: {
    id: string;
    bersedia: boolean;
    alasanTidakBersedia: string | null;
    namaTandaTangan: string;
    createdAt: string;
  }[];
};

type Step = "loading" | "gate" | "error" | "done";

export function PersetujuanOrangtuaGate({ children }: { children: ReactNode }) {
  const [step, setStep] = useState<Step>("loading");
  const [items, setItems] = useState<ChildPersetujuan[]>([]);
  const [errorMsg, setErrorMsg] = useState("");

  function load() {
    return fetch("/api/orangtua/persetujuan")
      .then((r) => r.json())
      .then((d: { children?: ChildPersetujuan[]; semuaSudahMengisi?: boolean }) => {
        setItems(d.children ?? []);
        setStep(d.semuaSudahMengisi ? "done" : "gate");
      })
      .catch(() => {
        setErrorMsg("Gagal memuat status persetujuan.");
        setStep("error");
      });
  }

  useEffect(() => {
    load();
  }, []);

  if (step === "loading") {
    return (
      <DashboardShell title="Portal Orang Tua">
        <SectionCard>
          <Skeleton aria-label="Memuat" className="flex flex-col gap-3">
            <SkeletonItem size={24} />
            <SkeletonItem size={64} />
            <SkeletonItem size={64} />
          </Skeleton>
        </SectionCard>
      </DashboardShell>
    );
  }

  if (step === "error") {
    return (
      <DashboardShell title="Portal Orang Tua">
        <MessageBar layout="multiline" intent="error">
          <MessageBarBody>{errorMsg}</MessageBarBody>
        </MessageBar>
      </DashboardShell>
    );
  }

  if (step === "done") {
    return <>{children}</>;
  }

  // step === "gate": ambil anak pertama yang belum punya persetujuan.
  const anakBerikutnya = items.find((it) => it.persetujuan == null);
  if (!anakBerikutnya) {
    // Semua kebetulan udah keisi (race dgn load ulang) -- lolos ke dashboard.
    return <>{children}</>;
  }

  const totalBelum = items.filter((it) => it.persetujuan == null).length;
  const totalAnak = items.length;

  return (
    <DashboardShell title="Portal Orang Tua" subtitle="Formulir Persetujuan Program Makan Bergizi Gratis">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        {totalAnak > 1 && (
          <SectionCard>
            <div className="flex flex-col gap-2">
              <Text weight="semibold">
                Anak {totalAnak - totalBelum + 1} dari {totalAnak}
              </Text>
              <ProgressBar value={(totalAnak - totalBelum) / totalAnak} thickness="large" />
              <Caption1 className="text-fg3">Isi formulir untuk tiap anak sebelum bisa mengakses dashboard.</Caption1>
            </div>
          </SectionCard>
        )}
        <SectionCard
          icon={<DocumentSignatureRegular />}
          title="Formulir Persetujuan Program Makan Bergizi Gratis"
          description="Diisi sekali di awal. Keputusan dan data alergi bisa diubah nanti di tab Profil Anak."
        >
          <FormulirPersetujuan key={anakBerikutnya.siswa.id} child={anakBerikutnya} mode="awal" onSelesai={() => load()} />
        </SectionCard>
      </div>
    </DashboardShell>
  );
}

function Bagian({ huruf, judul, selesai, children }: { huruf: string; judul: string; selesai: boolean; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {selesai ? (
          <CheckmarkCircleFilled className="text-[20px] text-success" aria-label="Lengkap" />
        ) : (
          <CircleRegular className="text-[20px] text-fg4" aria-label="Belum lengkap" />
        )}
        <Subtitle2 as="h3">
          {huruf}. {judul}
        </Subtitle2>
      </div>
      <div className="flex flex-col gap-3 sm:pl-7">{children}</div>
    </section>
  );
}

// mode "awal": pengisian pertama (gate) -- termasuk checklist kebutuhan khusus.
// mode "ubah": ganti keputusan kesediaan dari tab Profil Anak -- kebutuhan khusus diubah
// terpisah (gak diminta ulang), nilai awal diambil dari persetujuan terakhir.
export function FormulirPersetujuan({
  child,
  mode,
  onSelesai,
  onBatal,
}: {
  child: ChildPersetujuan;
  mode: "awal" | "ubah";
  onSelesai: () => void;
  onBatal?: () => void;
}) {
  const lama = child.persetujuan;
  const [noHpOrangTua, setNoHpOrangTua] = useState(lama?.noHpOrangTua ?? child.orangtua.noWa ?? "");
  const [sudahMembaca, setSudahMembaca] = useState(false);
  const [bersedia, setBersedia] = useState<boolean | null>(mode === "ubah" && lama ? !lama.bersedia : null);
  const [alasanTidakBersedia, setAlasanTidakBersedia] = useState("");
  const [kebutuhan, setKebutuhan] = useState<KebutuhanKhususDraft>(KEBUTUHAN_KHUSUS_KOSONG);
  const [kebutuhanDikonfirmasi, setKebutuhanDikonfirmasi] = useState(false);
  const [setujuTandaTangan, setSetujuTandaTangan] = useState(false);
  const [namaTandaTangan, setNamaTandaTangan] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const adaKebutuhan = kebutuhan.alergi.length + kebutuhan.disabilitas.length > 0 || kebutuhan.lainnya.trim().length > 0;

  const bagianA = noHpOrangTua.trim().length > 0;
  const bagianB = sudahMembaca;
  const bagianC = bersedia !== null && (bersedia || alasanTidakBersedia.trim().length > 0);
  const bagianD = mode === "ubah" || adaKebutuhan || kebutuhanDikonfirmasi;
  const bagianE = setujuTandaTangan && namaTandaTangan.trim().length > 0;
  const bisaKirim = bagianA && bagianB && bagianC && bagianD && bagianE;

  async function submit() {
    setBusy(true);
    setErrorMsg("");
    const res = await fetch("/api/orangtua/persetujuan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        siswaId: child.siswa.id,
        noHpOrangTua: noHpOrangTua.trim(),
        bersedia,
        alasanTidakBersedia: alasanTidakBersedia.trim() || undefined,
        sudahMembacaInfoData: sudahMembaca,
        namaTandaTangan: namaTandaTangan.trim(),
        kebutuhanKhusus:
          mode === "awal"
            ? { alergi: kebutuhan.alergi, disabilitas: kebutuhan.disabilitas, lainnya: kebutuhan.lainnya.trim() || undefined }
            : undefined,
      }),
    });
    setBusy(false);
    if (res.ok) {
      onSelesai();
    } else {
      const data = await res.json().catch(() => ({}));
      setErrorMsg(data.error || "Gagal mengirim formulir, coba lagi.");
    }
  }

  const huruf = mode === "awal" ? ["A", "B", "C", "D", "E"] : ["A", "B", "C", "", "D"];

  return (
    <div className="flex flex-col gap-6">
      <Bagian huruf={huruf[0]} judul="Identitas Siswa" selesai={bagianA}>
        <dl className="grid grid-cols-1 gap-x-4 gap-y-2 rounded-fluent-m bg-bg2 p-3 sm:grid-cols-[auto_1fr]">
          {[
            ["Nama Siswa", child.siswa.nama],
            ["Kelas", child.siswa.kelas || "-"],
            ["Sekolah", child.siswa.namaSekolah],
            ["Nama Orang Tua/Wali", child.orangtua.nama],
          ].map(([k, v]) => (
            <div key={k} className="contents">
              <dt>
                <Caption1 className="text-fg3">{k}</Caption1>
              </dt>
              <dd>
                <Body1 className="font-semibold">{v}</Body1>
              </dd>
            </div>
          ))}
        </dl>
        <Caption1 className="inline-flex items-start gap-1 text-fg3">
          <InfoRegular className="mt-0.5 shrink-0" />
          Identitas diisi oleh sekolah. Jika ada yang salah, kirim pengaduan kategori &ldquo;Data anak tidak sesuai&rdquo;
          setelah formulir ini.
        </Caption1>
        <Field label="Nomor HP Orang Tua (kontak program)" required>
          <Input
            type="tel"
            inputMode="tel"
            value={noHpOrangTua}
            onChange={(_, d) => setNoHpOrangTua(d.value)}
            placeholder="08xxxxxxxxxx"
            contentBefore={<PhoneRegular />}
          />
        </Field>
      </Bagian>

      <Divider />

      <Bagian huruf={huruf[1]} judul="Penggunaan Data Anak" selesai={bagianB}>
        <InfoPenggunaanData />
        <LabeledCheckbox
          checked={sudahMembaca}
          onChange={setSudahMembaca}
          label="Saya sudah membaca dan memahami penjelasan penggunaan data di atas."
        />
      </Bagian>

      <Divider />

      <Bagian huruf={huruf[2]} judul="Kesediaan Mengikuti Program" selesai={bagianC}>
        {mode === "ubah" && lama && (
          <MessageBar layout="multiline" intent="info">
            <MessageBarBody>
              Keputusan saat ini: <b>{lama.bersedia ? "Bersedia" : "Tidak bersedia"}</b>. Pilih keputusan baru di bawah.
            </MessageBarBody>
          </MessageBar>
        )}
        <RadioGroup
          value={bersedia === null ? "" : bersedia ? "ya" : "tidak"}
          onChange={(_, d) => setBersedia(d.value === "ya")}
          aria-label="Kesediaan mengikuti program"
        >
          <Radio
            value="ya"
            label={
              <span className="flex flex-col">
                <span>Bersedia mengikutsertakan anak dalam Program Makan Bergizi Gratis</span>
                <Caption1 className="text-fg3">{ARTI_PILIHAN_KESEDIAAN.bersedia}</Caption1>
              </span>
            }
          />
          <Radio
            value="tidak"
            label={
              <span className="flex flex-col">
                <span>Tidak bersedia</span>
                <Caption1 className="text-fg3">{ARTI_PILIHAN_KESEDIAAN.tidak}</Caption1>
              </span>
            }
          />
        </RadioGroup>
        {bersedia === false && (
          <Field label="Alasan tidak bersedia" required>
            <Textarea
              resize="vertical"
              value={alasanTidakBersedia}
              onChange={(_, d) => setAlasanTidakBersedia(d.value)}
              placeholder="Alasan tidak bersedia..."
            />
          </Field>
        )}
        <Caption1 className="inline-flex items-start gap-1 text-fg3">
          <InfoRegular className="mt-0.5 shrink-0" />
          {ARTI_PILIHAN_KESEDIAAN.perubahan}
        </Caption1>
      </Bagian>

      {mode === "awal" && (
        <>
          <Divider />
          <Bagian huruf={huruf[3]} judul="Alergi & Kebutuhan Khusus Anak" selesai={bagianD}>
            <Caption1 className="text-fg3">
              Centang yang sesuai. Data ini dipakai sekolah &amp; SPPG untuk menyiapkan makanan pengganti, dan cukup
              diisi sekali (bisa diubah kapan saja di tab Profil Anak).
            </Caption1>
            <KebutuhanKhususPicker value={kebutuhan} onChange={setKebutuhan} />
            {!adaKebutuhan && (
              <LabeledCheckbox
                checked={kebutuhanDikonfirmasi}
                onChange={setKebutuhanDikonfirmasi}
                label="Anak saya tidak memiliki alergi, pantangan, atau kebutuhan khusus."
              />
            )}
          </Bagian>
        </>
      )}

      <Divider />

      <Bagian huruf={huruf[4]} judul="Tanda Tangan Persetujuan" selesai={bagianE}>
        <LabeledCheckbox
          checked={setujuTandaTangan}
          onChange={setSetujuTandaTangan}
          label="Saya menyatakan data di atas benar dan menyetujui formulir ini sebagai pengganti tanda tangan basah."
        />
        <Field label="Nama Lengkap (sebagai tanda tangan digital)" required>
          <Input
            value={namaTandaTangan}
            onChange={(_, d) => setNamaTandaTangan(d.value)}
            placeholder="Ketik nama lengkap Anda"
          />
        </Field>
      </Bagian>

      {errorMsg && (
        <MessageBar layout="multiline" intent="error">
          <MessageBarBody>{errorMsg}</MessageBarBody>
        </MessageBar>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onBatal && (
          <Button size="large" icon={<DismissRegular />} onClick={onBatal} disabled={busy}>
            Batal
          </Button>
        )}
        <Button
          appearance="primary"
          size="large"
          disabled={!bisaKirim || busy}
          onClick={submit}
          icon={busy ? <Spinner size="tiny" /> : <SendRegular />}
        >
          {busy ? "Mengirim..." : mode === "awal" ? "Kirim Persetujuan" : "Simpan Keputusan Baru"}
        </Button>
      </div>
    </div>
  );
}
