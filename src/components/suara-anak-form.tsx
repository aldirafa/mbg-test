"use client";

import { useState } from "react";
import {
  Body1,
  Button,
  Caption1,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  Spinner,
  Subtitle2,
  Textarea,
  Title2,
} from "@fluentui/react-components";
import {
  ArrowLeftRegular,
  ArrowRepeatAllRegular,
  ArrowRightRegular,
  ChatWarningRegular,
  EditRegular,
  HomeRegular,
  PersonRegular,
  SendRegular,
} from "@fluentui/react-icons";
import { PublicShell } from "@/components/public-shell";
import { SectionCard } from "@/components/ui/section-card";
import { PertanyaanSuaraAnak, TombolEmoji, type JawabanForm } from "@/components/suara-anak/pertanyaan";
import { PanduanPendamping } from "@/components/suara-anak/pendamping";
import {
  KartuMenuAnak,
  KartuProgres,
  KataKalian,
  PapanKelas,
  type GamifikasiData,
  type MenuAnak,
  type PengumumanAnak,
} from "@/components/suara-anak/beranda";
import {
  INFO_JAWABAN_DILIHAT_ORTU,
  INTRO_SUARA_ANAK,
  KATEGORI_LAPORAN_ANAK,
  OPSI_CARA_MENGISI_PUBLIK,
  PESAN_APRESIASI,
  type CaraMengisi,
} from "@/lib/suara-anak";
import type { RingkasanSuaraAnak } from "@/lib/suara-anak-agregat";
import type { BarisPapanKelas } from "@/lib/gamifikasi";

type Sesi = {
  siswa: { sapaan: string; kelas: string | null };
  sekolah: { namaSekolah: string };
  mode: "harian" | "mingguan";
  adaYangDinilai: boolean;
  sudahMengisi: boolean;
  menu: MenuAnak[];
  gamifikasi: GamifikasiData;
  papanKelas: BarisPapanKelas[];
  kelasKu: string;
  ringkasanSekolah: RingkasanSuaraAnak;
  pengumuman: PengumumanAnak[];
};

type Step = "masuk" | "beranda" | "cara" | "penilaian" | "laporan" | "sukses" | "laporanSukses";

// Halaman publik Suara Anak (Child Voice Interface) -- diakses lewat QR/tautan kelas.
// UT Des 2026 (Tema C) jadi alur bertahap:
//   NIS -> beranda anak (menu + foto + gizi, poin/level, papan kelas, "kata kalian &
//   tindak lanjutnya") -> pilih SIAPA yg mengisi (+ panduan pendamping kalau dibantu) ->
//   penilaian harian/mingguan ATAU "Laporkan masalah" (jalur insidental, kapan saja) ->
//   apresiasi + progres. Teks pertanyaan verbatim tim tetap di src/lib/suara-anak.ts.
export function SuaraAnakForm() {
  const [step, setStep] = useState<Step>("masuk");
  const [nis, setNis] = useState("");
  const [sesi, setSesi] = useState<Sesi | null>(null);
  const [cara, setCara] = useState<CaraMengisi>("sendiri");
  const [setujuPendamping, setSetujuPendamping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hasilGamifikasi, setHasilGamifikasi] = useState<GamifikasiData | null>(null);
  const [apresiasi, setApresiasi] = useState(PESAN_APRESIASI[0]);
  const [kategoriLaporan, setKategoriLaporan] = useState<string | null>(null);
  const [uraian, setUraian] = useState("");
  const [tiket, setTiket] = useState<{ nomorTiket: string; keDinas: boolean } | null>(null);

  async function muatSesi(nisDipakai = nis) {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/anak/sesi?nis=${encodeURIComponent(nisDipakai.trim())}`);
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Gagal memuat, coba lagi ya.");
      return false;
    }
    setSesi(data);
    return true;
  }

  async function masuk() {
    if (await muatSesi()) setStep("beranda");
  }

  function keluar() {
    setNis("");
    setSesi(null);
    setCara("sendiri");
    setSetujuPendamping(false);
    setHasilGamifikasi(null);
    setKategoriLaporan(null);
    setUraian("");
    setTiket(null);
    setError("");
    setStep("masuk");
  }

  function kirimPenilaian(jawaban: JawabanForm) {
    setBusy(true);
    setError("");
    const kirim = (lat: number | null, lng: number | null) =>
      fetch("/api/anak/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nisNisn: nis.trim(), caraMengisi: cara, ...jawaban, lat, lng }),
      })
        .then(async (res) => {
          const data = await res.json().catch(() => ({}));
          setBusy(false);
          if (!res.ok) {
            setError(data.error || "Gagal mengirim, coba lagi ya.");
            return;
          }
          setHasilGamifikasi(data.gamifikasi ?? null);
          setApresiasi(PESAN_APRESIASI[Math.floor(Math.random() * PESAN_APRESIASI.length)]);
          setStep("sukses");
          muatSesi();
        })
        .catch(() => {
          setBusy(false);
          setError("Gagal mengirim, coba lagi ya.");
        });
    if (!navigator.geolocation) {
      kirim(null, null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => kirim(pos.coords.latitude, pos.coords.longitude),
      () => kirim(null, null),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function kirimLaporan() {
    if (!kategoriLaporan) return;
    setBusy(true);
    setError("");
    const res = await fetch("/api/anak/laporan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nisNisn: nis.trim(), kategori: kategoriLaporan, uraian: uraian.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Gagal mengirim, coba lagi ya.");
      return;
    }
    setTiket({ nomorTiket: data.nomorTiket, keDinas: data.keDinas });
    setStep("laporanSukses");
  }

  const subjudul = sesi?.mode === "mingguan" ? "Ceritain pendapatmu soal makan minggu ini" : "Ceritain pendapatmu soal makan hari ini";

  // --- 1. Masuk dgn NIS/NISN -------------------------------------------------------------
  if (step === "masuk" || !sesi) {
    return (
      <PublicShell title="Suara Anak MBG 🍽️" subtitle="Suaramu didengar pengelola makanan sekolahmu" maxWidth="max-w-2xl">
        <SectionCard>
          <Body1 className="text-fg2">{INTRO_SUARA_ANAK}</Body1>
          <Caption1 className="rounded-fluent-m bg-info-bg px-3 py-2 text-info">{INFO_JAWABAN_DILIHAT_ORTU}</Caption1>
        </SectionCard>
        <SectionCard>
          <Field label={<Subtitle2>NIS / NISN kamu</Subtitle2>} required>
            <Input
              size="large"
              inputMode="numeric"
              value={nis}
              onChange={(_, d) => setNis(d.value)}
              onKeyDown={(e) => e.key === "Enter" && nis.trim() && masuk()}
              placeholder="Contoh: 1234567890"
              contentBefore={<PersonRegular />}
            />
          </Field>
          {error && (
            <MessageBar layout="multiline" intent="error">
              <MessageBarBody>{error}</MessageBarBody>
            </MessageBar>
          )}
          <Button
            appearance="primary"
            size="large"
            disabled={!nis.trim() || busy}
            onClick={masuk}
            icon={busy ? <Spinner size="tiny" /> : <ArrowRightRegular />}
            iconPosition="after"
          >
            Lanjut
          </Button>
        </SectionCard>
      </PublicShell>
    );
  }

  const header = (
    <SectionCard>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <Subtitle2>Halo, {sesi.siswa.sapaan}! 👋</Subtitle2>
          <Caption1 className="text-fg3">
            {sesi.siswa.kelas ? `${sesi.siswa.kelas} · ` : ""}
            {sesi.sekolah.namaSekolah}
          </Caption1>
        </div>
        <Button appearance="subtle" size="small" onClick={keluar}>
          Bukan kamu? Ganti NIS
        </Button>
      </div>
    </SectionCard>
  );

  // --- 2. Beranda anak ------------------------------------------------------------------
  if (step === "beranda") {
    return (
      <PublicShell title="Suara Anak MBG 🍽️" subtitle={subjudul} maxWidth="max-w-2xl">
        {header}
        <SectionCard>
          {sesi.sudahMengisi ? (
            <MessageBar layout="multiline" intent="success">
              <MessageBarBody>
                Kamu sudah bersuara {sesi.mode === "mingguan" ? "minggu ini" : "untuk menu ini"}. Makasih! Kalau ada masalah
                (rambut, ulat, basi, sakit), kamu tetap bisa melapor kapan saja.
              </MessageBarBody>
            </MessageBar>
          ) : !sesi.adaYangDinilai ? (
            <MessageBar layout="multiline" intent="info">
              <MessageBarBody>Belum ada menu untuk dinilai. Kamu tetap bisa melaporkan masalah.</MessageBarBody>
            </MessageBar>
          ) : (
            <Button appearance="primary" size="large" icon={<EditRegular />} onClick={() => setStep("cara")}>
              {sesi.mode === "mingguan" ? "Nilai makanan minggu ini" : "Nilai makanan hari ini"}
            </Button>
          )}
          <Button size="large" icon={<ChatWarningRegular />} onClick={() => setStep("laporan")}>
            Laporkan masalah
          </Button>
        </SectionCard>
        <KartuProgres g={sesi.gamifikasi} />
        <KartuMenuAnak menu={sesi.menu} mode={sesi.mode} />
        <KataKalian ringkasan={sesi.ringkasanSekolah} pengumuman={sesi.pengumuman} />
        <PapanKelas papan={sesi.papanKelas} kelasKu={sesi.kelasKu} />
      </PublicShell>
    );
  }

  // --- 3. Siapa yg mengisi ---------------------------------------------------------------
  if (step === "cara") {
    const dibantu = cara !== "sendiri";
    return (
      <PublicShell title="Suara Anak MBG 🍽️" subtitle={subjudul} maxWidth="max-w-2xl">
        {header}
        <SectionCard title="Siapa yang mengisi?">
          <TombolEmoji
            opsi={OPSI_CARA_MENGISI_PUBLIK.map((o) => ({ value: o.value, label: `${o.emoji} ${o.label}` }))}
            value={cara}
            onChange={(v: CaraMengisi) => {
              setCara(v);
              setSetujuPendamping(false);
            }}
            label="Siapa yang mengisi"
          />
          <Caption1 className="text-fg3">{OPSI_CARA_MENGISI_PUBLIK.find((o) => o.value === cara)?.deskripsi}</Caption1>
          {dibantu && <PanduanPendamping setuju={setujuPendamping} onSetuju={setSetujuPendamping} />}
          <div className="flex justify-between gap-2">
            <Button icon={<ArrowLeftRegular />} onClick={() => setStep("beranda")}>
              Kembali
            </Button>
            <Button
              appearance="primary"
              icon={<ArrowRightRegular />}
              iconPosition="after"
              disabled={dibantu && !setujuPendamping}
              onClick={() => setStep("penilaian")}
            >
              Mulai
            </Button>
          </div>
        </SectionCard>
      </PublicShell>
    );
  }

  // --- 4. Penilaian ------------------------------------------------------------------------
  if (step === "penilaian") {
    return (
      <PublicShell title="Suara Anak MBG 🍽️" subtitle={subjudul} maxWidth="max-w-2xl">
        {header}
        <SectionCard>
          <PertanyaanSuaraAnak mode={sesi.mode} onKirim={kirimPenilaian} busy={busy} error={error} />
          <Button appearance="subtle" icon={<ArrowLeftRegular />} onClick={() => setStep("beranda")}>
            Batal
          </Button>
        </SectionCard>
      </PublicShell>
    );
  }

  // --- 5. Laporan masalah ------------------------------------------------------------------
  if (step === "laporan") {
    return (
      <PublicShell title="Laporkan masalah 🚨" subtitle="Ceritakan masalah pada makananmu" maxWidth="max-w-2xl">
        {header}
        <SectionCard>
          <Caption1 className="text-fg2">
            Laporanmu dikirim tanpa namamu ke pengelola makanan. Masalah serius seperti makanan basi, benda asing, atau sakit
            setelah makan langsung diteruskan ke Dinas.
          </Caption1>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {KATEGORI_LAPORAN_ANAK.map((k) => {
              const on = kategoriLaporan === k.value;
              return (
                <button
                  key={k.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setKategoriLaporan(k.value)}
                  className={
                    "flex cursor-pointer flex-col items-center gap-1 rounded-fluent-l border-2 p-3 text-center transition-colors " +
                    (on ? "border-brand-stroke bg-brand-bg2" : "border-stroke2 bg-bg1 hover:bg-subtle-hover")
                  }
                >
                  <span className="text-3xl" aria-hidden>
                    {k.emoji}
                  </span>
                  <Caption1 className="font-semibold">{k.label}</Caption1>
                </button>
              );
            })}
          </div>
          <Field label="Ceritakan apa yang terjadi" hint={`${uraian.length}/1000 karakter`}>
            <Textarea
              resize="vertical"
              rows={4}
              maxLength={1000}
              value={uraian}
              onChange={(_, d) => setUraian(d.value)}
              placeholder="Contoh: ada rambut di sayur bayam hari ini"
            />
          </Field>
          {error && (
            <MessageBar layout="multiline" intent="error">
              <MessageBarBody>{error}</MessageBarBody>
            </MessageBar>
          )}
          <div className="flex justify-between gap-2">
            <Button icon={<ArrowLeftRegular />} onClick={() => setStep("beranda")}>
              Kembali
            </Button>
            <Button
              appearance="primary"
              disabled={!kategoriLaporan || uraian.trim().length < 3 || busy}
              icon={busy ? <Spinner size="tiny" /> : <SendRegular />}
              onClick={kirimLaporan}
            >
              Kirim laporan
            </Button>
          </div>
        </SectionCard>
      </PublicShell>
    );
  }

  // --- 6. Sukses -----------------------------------------------------------------------------
  const naikLevel = hasilGamifikasi && hasilGamifikasi.jumlahIsi === hasilGamifikasi.min && hasilGamifikasi.level > 1;
  return (
    <PublicShell title="Suara Anak MBG" maxWidth="max-w-2xl">
      <SectionCard>
        <div className="flex flex-col items-center gap-3 py-6 text-center mbg-rise">
          <div className="text-6xl" aria-hidden>
            {step === "laporanSukses" ? "🛡️" : naikLevel ? hasilGamifikasi!.karakter : "🎉"}
          </div>
          {step === "laporanSukses" && tiket ? (
            <>
              <Title2 as="h2">Laporanmu sudah diterima!</Title2>
              <Body1 className="text-fg2">
                Nomor laporan: <b>{tiket.nomorTiket}</b>.{" "}
                {tiket.keDinas ? "Laporan ini langsung diteruskan ke Dinas." : "Laporan ini diteruskan ke pengelola makanan."}{" "}
                Terima kasih sudah berani melapor.
              </Body1>
            </>
          ) : (
            <>
              <Title2 as="h2">{naikLevel ? `Naik level: ${hasilGamifikasi!.nama}!` : "Makasih udah cerita!"}</Title2>
              <Body1 className="text-fg2">{apresiasi}</Body1>
              {hasilGamifikasi && (
                <Caption1 className="text-fg3">
                  +10 poin · total {hasilGamifikasi.poin} poin · {hasilGamifikasi.karakter} {hasilGamifikasi.nama}
                </Caption1>
              )}
            </>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button appearance="primary" size="large" icon={<HomeRegular />} onClick={() => setStep("beranda")}>
              Kembali ke berandaku
            </Button>
            <Button size="large" icon={<ArrowRepeatAllRegular />} onClick={keluar}>
              Selesai (buat teman lain)
            </Button>
          </div>
        </div>
      </SectionCard>
    </PublicShell>
  );
}
