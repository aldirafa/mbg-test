"use client";

import { useEffect, useState } from "react";
import {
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
  Subtitle2,
} from "@fluentui/react-components";
import {
  CalendarWeekNumbersRegular,
  DataBarVerticalRegular,
  DismissRegular,
  EditRegular,
  SaveRegular,
  SendRegular,
} from "@fluentui/react-icons";
import { SegmentedRadioGroup } from "@/components/ui/radio-group";
import { TrafficBadge } from "@/components/ui/expandable";
import { SectionCard } from "@/components/ui/section-card";
import { useAppToast } from "@/components/ui/toast";
import { useDraft } from "@/components/ui/use-draft";
import {
  KENDALA_ITEMS,
  OPSI_JAWABAN_KENDALA,
  PERSEPSI_ITEMS,
  OPSI_JAWABAN_PERSEPSI,
  formatPeriode,
  kelompokPerDimensi,
  type JawabanKendala,
  type JawabanKendalaData,
  type JawabanPersepsi,
  type JawabanPersepsiData,
} from "@/lib/refleksi-mingguan";

// Survei refleksi mingguan sekolah (feedback tim Prof Elly, 20 Sep) -- 2 bagian:
// kendala pelaksanaan MBG (3-pilihan/item) & persepsi sekolah (skala 5/item). WAJIB
// diisi tiap minggu (upsert per periodeMulai, lihat src/lib/refleksi-mingguan.ts &
// API /api/sekolah/refleksi-mingguan). Ditampilkan sbg status "sudah/belum isi minggu
// ini" -- kalau sudah, tetap bisa dibuka & diubah selama masih minggu yang sama.

// UT Des 2026: fakta minggu ini dari pencatatan harian (lihat GET API) -- ditampilkan di
// samping butir yg punya padanan faktual (keterlambatan), biar persepsi & fakta terpisah
// tapi bisa dibandingkan. Butir refleksinya sendiri tetap verbatim.
type FaktaMinggu = {
  totalDistribusi: number;
  terkonfirmasi: number;
  belumDikonfirmasi: number;
  terlambat: number;
  terlambatMaksMenit: number;
  bermasalah: number;
  porsiDikirim: number;
  porsiDiterima: number;
  porsiTidakLayak: number;
};

function KotakFakta({ fakta }: { fakta: FaktaMinggu }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-fluent-m bg-info-bg px-3 py-2">
      <Caption1 className="inline-flex items-center gap-1 font-semibold text-info">
        <DataBarVerticalRegular /> Data tercatat minggu ini (fakta, bukan penilaian)
      </Caption1>
      {fakta.terkonfirmasi === 0 ? (
        <Caption1 className="text-fg2">Belum ada penerimaan yang dicatat minggu ini.</Caption1>
      ) : (
        <Caption1 className="text-fg2">
          {fakta.terlambat} dari {fakta.terkonfirmasi} pengiriman tercatat terlambat
          {fakta.terlambat > 0 && fakta.terlambatMaksMenit > 0 ? ` (paling lama ${fakta.terlambatMaksMenit} menit)` : ""}.
          {fakta.belumDikonfirmasi > 0 ? ` ${fakta.belumDikonfirmasi} pengiriman belum dicatat penerimaannya.` : ""}
        </Caption1>
      )}
    </div>
  );
}

type RefleksiData = {
  kendalaJawaban: JawabanKendalaData;
  kendalaLainnyaTeks: string | null;
  persepsiJawaban: JawabanPersepsiData;
} | null;

export function SekolahRefleksiMingguanForm() {
  const [loading, setLoading] = useState(true);
  const [periodeMulai, setPeriodeMulai] = useState<string | null>(null);
  const [tersimpan, setTersimpan] = useState<RefleksiData>(null);
  const [terbuka, setTerbuka] = useState(false);

  const [fakta, setFakta] = useState<FaktaMinggu | null>(null);
  // Draf otomatis per minggu (UT Des 2026: simpan progres, lanjutkan nanti).
  const [draf, setDraf, { adaDraf, hapusDraf }] = useDraft<{
    kendala: JawabanKendalaData;
    kendalaLainnyaTeks: string;
    persepsi: JawabanPersepsiData;
  }>(periodeMulai ? `mbg-draf-refleksi-${periodeMulai.slice(0, 10)}` : null, () => ({
    kendala: {},
    kendalaLainnyaTeks: "",
    persepsi: {},
  }));
  const { kendala, kendalaLainnyaTeks, persepsi } = draf;
  const setKendala = (f: (p: JawabanKendalaData) => JawabanKendalaData) => setDraf((d) => ({ ...d, kendala: f(d.kendala) }));
  const setPersepsi = (f: (p: JawabanPersepsiData) => JawabanPersepsiData) =>
    setDraf((d) => ({ ...d, persepsi: f(d.persepsi) }));
  const setKendalaLainnyaTeks = (v: string) => setDraf((d) => ({ ...d, kendalaLainnyaTeks: v }));
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [sukses, setSukses] = useState(false);
  const toast = useAppToast();

  function load() {
    return fetch("/api/sekolah/refleksi-mingguan")
      .then((r) => r.json())
      .then((d: { periodeMulai: string; refleksi: RefleksiData; fakta: FaktaMinggu }) => {
        setPeriodeMulai(d.periodeMulai);
        setTersimpan(d.refleksi);
        setFakta(d.fakta ?? null);
      });
  }

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const bisaKirim =
    KENDALA_ITEMS.every((item) => kendala[item.id] != null) &&
    PERSEPSI_ITEMS.every((item) => persepsi[item.id] != null);

  async function submit() {
    setBusy(true);
    setErrorMsg("");
    setSukses(false);
    const res = await fetch("/api/sekolah/refleksi-mingguan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kendalaJawaban: kendala,
        kendalaLainnyaTeks: kendalaLainnyaTeks.trim() || undefined,
        persepsiJawaban: persepsi,
      }),
    });
    setBusy(false);
    if (res.ok) {
      hapusDraf();
      setSukses(true);
      toast("Refleksi minggu ini tersimpan", { body: "Makasih!" });
      await load();
    } else {
      const data = await res.json().catch(() => ({}));
      setErrorMsg(data.error || "Gagal mengirim, coba lagi.");
    }
  }

  if (loading) {
    return (
      <SectionCard title="Refleksi Mingguan" icon={<CalendarWeekNumbersRegular />}>
        <Skeleton aria-label="Memuat refleksi mingguan">
          <SkeletonItem size={24} />
        </Skeleton>
      </SectionCard>
    );
  }

  const sudahIsi = tersimpan != null;

  return (
    <SectionCard
      title="Refleksi Mingguan"
      icon={<CalendarWeekNumbersRegular />}
      description={periodeMulai ? `Periode ${formatPeriode(new Date(periodeMulai))}` : undefined}
      action={<TrafficBadge status={sudahIsi ? "hijau" : "kuning"}>{sudahIsi ? "Sudah diisi" : "Belum diisi"}</TrafficBadge>}
    >
      {!terbuka && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            appearance={sudahIsi ? "secondary" : "primary"}
            icon={<EditRegular />}
            onClick={() => {
              // Jawaban tersimpan di server jadi titik awal kalau belum ada draf.
              if (tersimpan && !adaDraf) {
                setDraf({
                  kendala: tersimpan.kendalaJawaban,
                  kendalaLainnyaTeks: tersimpan.kendalaLainnyaTeks ?? "",
                  persepsi: tersimpan.persepsiJawaban,
                });
              }
              setTerbuka(true);
            }}
          >
            {sudahIsi ? "Lihat / ubah jawaban" : adaDraf ? "Lanjutkan mengisi" : "Isi sekarang"}
          </Button>
          {adaDraf && !sudahIsi && (
            <Caption1 className="inline-flex items-center gap-1 text-fg3">
              <SaveRegular /> Ada draf yang belum dikirim
            </Caption1>
          )}
        </div>
      )}

      {terbuka && (
        <div className="flex flex-col gap-6 mbg-rise">
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-2">
              <Subtitle2>Kendala selama seminggu berjalan mengenai pelaksanaan MBG</Subtitle2>
            </legend>
            {kelompokPerDimensi(KENDALA_ITEMS).map(([dimensi, items]) => (
              <div key={dimensi} className="flex flex-col gap-2">
                <Caption1 className="font-semibold uppercase tracking-wide text-brand">{dimensi}</Caption1>
                {items.map((item) => (
              <div key={item.id} className="flex flex-col gap-2 rounded-fluent-m border border-stroke2 p-3">
                <Body1>
                  {KENDALA_ITEMS.indexOf(item) + 1}. {item.pertanyaan}
                </Body1>
                {item.adaFakta && fakta && <KotakFakta fakta={fakta} />}
                <SegmentedRadioGroup<JawabanKendala>
                  value={kendala[item.id] ?? ("" as JawabanKendala)}
                  onChange={(v) => setKendala((prev) => ({ ...prev, [item.id]: v }))}
                  options={OPSI_JAWABAN_KENDALA}
                />
                {item.punyaTeksLainnya && kendala[item.id] && kendala[item.id] !== "tidak" && (
                  <Field label="Sebutkan">
                    <Input value={kendalaLainnyaTeks} onChange={(_, d) => setKendalaLainnyaTeks(d.value)} placeholder="Sebutkan..." />
                  </Field>
                )}
              </div>
                ))}
              </div>
            ))}
          </fieldset>

          <fieldset className="flex flex-col gap-4">
            <legend className="mb-2">
              <Subtitle2>Persepsi sekolah terhadap berjalannya MBG</Subtitle2>
            </legend>
            {kelompokPerDimensi(PERSEPSI_ITEMS).map(([dimensi, items]) => (
              <div key={dimensi} className="flex flex-col gap-2">
                <Caption1 className="font-semibold uppercase tracking-wide text-brand">{dimensi}</Caption1>
                {items.map((item) => (
              <div key={item.id} className="flex flex-col gap-2 rounded-fluent-m border border-stroke2 p-3">
                <Body1>
                  {PERSEPSI_ITEMS.indexOf(item) + 1}. {item.pertanyaan}
                </Body1>
                <SegmentedRadioGroup<string>
                  value={persepsi[item.id] != null ? String(persepsi[item.id]) : ""}
                  onChange={(v) => setPersepsi((prev) => ({ ...prev, [item.id]: Number(v) as JawabanPersepsi }))}
                  options={OPSI_JAWABAN_PERSEPSI.map((o) => ({ value: String(o.value), label: o.label }))}
                />
              </div>
                ))}
              </div>
            ))}
          </fieldset>

          {errorMsg && (
            <MessageBar layout="multiline" intent="error">
              <MessageBarBody>{errorMsg}</MessageBarBody>
            </MessageBar>
          )}
          {sukses && (
            <MessageBar layout="multiline" intent="success">
              <MessageBarBody>Refleksi minggu ini tersimpan. Makasih!</MessageBarBody>
            </MessageBar>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button icon={<DismissRegular />} onClick={() => setTerbuka(false)}>
              Tutup
            </Button>
            <Button
              appearance="primary"
              disabled={!bisaKirim || busy}
              onClick={submit}
              icon={busy ? <Spinner size="tiny" /> : <SendRegular />}
            >
              {busy ? "Mengirim..." : sudahIsi ? "Simpan Perubahan" : "Kirim"}
            </Button>
          </div>
        </div>
      )}
    </SectionCard>
  );
}
