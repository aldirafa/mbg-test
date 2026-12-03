"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  Button,
  Caption1,
  Field,
  MessageBar,
  MessageBarBody,
  Spinner,
  Subtitle2,
  Textarea,
  ToggleButton,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components";
import { CheckmarkRegular, SendRegular } from "@fluentui/react-icons";
import {
  MAKS_TEKS_LAINNYA,
  OPSI_ALASAN_KURANG_SUKA,
  OPSI_ALASAN_SUKA,
  OPSI_ALASAN_TIDAK_HABIS,
  OPSI_KONDISI_HABIS,
  OPSI_KONDISI_KEMASAN,
  OPSI_PENILAIAN,
  OPSI_PERBAIKAN,
  PERTANYAAN_ALASAN_KURANG_SUKA,
  PERTANYAAN_ALASAN_SUKA,
  PERTANYAAN_ALASAN_TIDAK_HABIS,
  PERTANYAAN_KONDISI_HABIS,
  PERTANYAAN_KONDISI_KEMASAN,
  PERTANYAAN_PENILAIAN,
  PERTANYAAN_PERBAIKAN,
  PETUNJUK_PERBAIKAN,
  tampilkanAlasanKurangSuka,
  tampilkanAlasanSuka,
  tampilkanAlasanTidakHabis,
  teksPertanyaan,
  type OpsiSuaraAnak,
} from "@/lib/suara-anak";

export type JawabanForm = {
  penilaian: string;
  alasanSuka: string[];
  alasanKurangSuka: string[];
  alasanKurangSukaLainnya?: string;
  kondisiHabis: string;
  alasanTidakHabis: string[];
  alasanTidakHabisLainnya?: string;
  kondisiKemasan: string;
  perbaikanDiinginkan: string[];
  catatanPerbaikan?: string;
  durasiDetik: number;
};

const useStyles = makeStyles({
  emojiBtn: {
    flex: "1 1 0",
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: tokens.spacingVerticalXS,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalXS}`,
    borderRadius: tokens.borderRadiusXLarge,
    border: `2px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    cursor: "pointer",
    transitionProperty: "transform, border-color, background-color, box-shadow",
    transitionDuration: tokens.durationNormal,
    transitionTimingFunction: tokens.curveDecelerateMid,
    ":hover": { backgroundColor: tokens.colorNeutralBackground1Hover, transform: "translateY(-1px)" },
    ":active": { transform: "scale(0.97)" },
    ":focus-visible": { outline: `2px solid ${tokens.colorStrokeFocus2}`, outlineOffset: "2px" },
    "@media (prefers-reduced-motion: reduce)": { transitionDuration: "0.01ms" },
  },
  emojiBtnOn: {
    borderTopColor: tokens.colorBrandStroke1,
    borderRightColor: tokens.colorBrandStroke1,
    borderBottomColor: tokens.colorBrandStroke1,
    borderLeftColor: tokens.colorBrandStroke1,
    backgroundColor: tokens.colorBrandBackground2,
    boxShadow: tokens.shadow8,
    transform: "scale(1.03)",
    ":hover": { backgroundColor: tokens.colorBrandBackground2Hover, transform: "scale(1.03)" },
  },
  emoji: { fontSize: "32px", lineHeight: 1 },
});

function Pertanyaan({ judul, petunjuk, children }: { judul: ReactNode; petunjuk?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 mbg-rise">
      <div className="flex flex-col">
        <Subtitle2>{judul}</Subtitle2>
        {petunjuk && <Caption1 className="text-fg3">{petunjuk}</Caption1>}
      </div>
      {children}
    </div>
  );
}

// Tombol besar emoji buat pilihan 3-way (penilaian / kondisi habis / kondisi kemasan).
export function TombolEmoji<T extends string>({
  opsi,
  value,
  onChange,
  label,
}: {
  opsi: { value: string; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
  label: string;
}) {
  const s = useStyles();
  return (
    <div className="flex gap-2 sm:gap-3" role="radiogroup" aria-label={label}>
      {opsi.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value as T)}
            className={mergeClasses(s.emojiBtn, on && s.emojiBtnOn)}
          >
            <span className={s.emoji} aria-hidden>
              {o.label.split(" ")[0]}
            </span>
            <Caption1 className="text-center font-semibold leading-tight">{o.label.split(" ").slice(1).join(" ")}</Caption1>
          </button>
        );
      })}
    </div>
  );
}

// Chip multi-select; opsi dgn butuhTeksLainnya nampilin isian teks (lebih panjang sejak UT
// Des 2026 -- anak minta ruang uraian yg cukup utk kasus spesifik).
function MultiSelectChips({
  opsi,
  value,
  onToggle,
  teksLainnya,
  onTeksLainnyaChange,
}: {
  opsi: OpsiSuaraAnak[];
  value: string[];
  onToggle: (v: string) => void;
  teksLainnya?: string;
  onTeksLainnyaChange?: (v: string) => void;
}) {
  const opsiLainnya = opsi.find((o) => o.butuhTeksLainnya);
  const lainnyaDipilih = opsiLainnya != null && value.includes(opsiLainnya.value);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {opsi.map((o) => {
          const on = value.includes(o.value);
          return (
            <ToggleButton
              key={o.value}
              shape="circular"
              checked={on}
              appearance={on ? "primary" : "secondary"}
              icon={on ? <CheckmarkRegular /> : undefined}
              onClick={() => onToggle(o.value)}
            >
              {o.label}
            </ToggleButton>
          );
        })}
      </div>
      {lainnyaDipilih && onTeksLainnyaChange && (
        <Field hint={`${(teksLainnya ?? "").length}/${MAKS_TEKS_LAINNYA} karakter`}>
          <Textarea
            resize="vertical"
            rows={3}
            maxLength={MAKS_TEKS_LAINNYA}
            value={teksLainnya ?? ""}
            onChange={(_, d) => onTeksLainnyaChange(d.value)}
            placeholder="Ceritakan dengan kata-katamu sendiri..."
            aria-label="Sebutkan lainnya"
          />
        </Field>
      )}
    </div>
  );
}

// Daftar pertanyaan Suara Anak (teks verbatim tim di src/lib/suara-anak.ts; versi mingguan
// pakai TEKS_MINGGUAN). Dipakai halaman publik anak, portal ortu, & input luring sekolah.
// Lama pengisian diukur dari jawaban PERTAMA sampai dikirim (target <= 5 menit) -- bukan
// dari form tampil, biar waktu baca intro/menu gak ikut terhitung.
export function PertanyaanSuaraAnak({
  mode,
  onKirim,
  busy,
  error,
  labelKirim = "Kirim",
  kirimDinonaktifkan,
}: {
  mode: "harian" | "mingguan";
  onKirim: (jawaban: JawabanForm) => void;
  busy?: boolean;
  error?: string;
  labelKirim?: string;
  kirimDinonaktifkan?: boolean;
}) {
  const mulai = useRef(0);
  const [penilaian, setPenilaian] = useState<string | null>(null);
  const [alasanSuka, setAlasanSuka] = useState<string[]>([]);
  const [alasanKurangSuka, setAlasanKurangSuka] = useState<string[]>([]);
  const [alasanKurangSukaLainnya, setAlasanKurangSukaLainnya] = useState("");
  const [kondisiHabis, setKondisiHabis] = useState<string | null>(null);
  const [alasanTidakHabis, setAlasanTidakHabis] = useState<string[]>([]);
  const [alasanTidakHabisLainnya, setAlasanTidakHabisLainnya] = useState("");
  const [kondisiKemasan, setKondisiKemasan] = useState<string | null>(null);
  const [perbaikanDiinginkan, setPerbaikanDiinginkan] = useState<string[]>([]);
  const [catatanPerbaikan, setCatatanPerbaikan] = useState("");
  const t = (teks: string) => teksPertanyaan(teks, mode);

  function toggle(list: string[], setList: (v: string[]) => void, value: string) {
    if (mulai.current === 0) mulai.current = Date.now();
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }
  function pilih<T>(set: (v: T) => void) {
    return (v: T) => {
      if (mulai.current === 0) mulai.current = Date.now();
      set(v);
    };
  }

  const bisaKirim = penilaian !== null && kondisiHabis !== null && kondisiKemasan !== null && !kirimDinonaktifkan;

  function kirim() {
    if (!penilaian || !kondisiHabis || !kondisiKemasan) return;
    onKirim({
      penilaian,
      alasanSuka,
      alasanKurangSuka,
      alasanKurangSukaLainnya: alasanKurangSukaLainnya.trim() || undefined,
      kondisiHabis,
      alasanTidakHabis,
      alasanTidakHabisLainnya: alasanTidakHabisLainnya.trim() || undefined,
      kondisiKemasan,
      perbaikanDiinginkan,
      catatanPerbaikan: catatanPerbaikan.trim() || undefined,
      durasiDetik: mulai.current ? Math.round((Date.now() - mulai.current) / 1000) : 0,
    });
  }

  return (
    <div className="flex flex-col gap-7">
      <Pertanyaan judul={t(PERTANYAAN_PENILAIAN)}>
        <TombolEmoji opsi={OPSI_PENILAIAN} value={penilaian} onChange={pilih(setPenilaian)} label={t(PERTANYAAN_PENILAIAN)} />
      </Pertanyaan>

      {tampilkanAlasanSuka(penilaian) && (
        <Pertanyaan judul={PERTANYAAN_ALASAN_SUKA}>
          <MultiSelectChips opsi={OPSI_ALASAN_SUKA} value={alasanSuka} onToggle={(v) => toggle(alasanSuka, setAlasanSuka, v)} />
        </Pertanyaan>
      )}

      {tampilkanAlasanKurangSuka(penilaian) && (
        <Pertanyaan judul={PERTANYAAN_ALASAN_KURANG_SUKA}>
          <MultiSelectChips
            opsi={OPSI_ALASAN_KURANG_SUKA}
            value={alasanKurangSuka}
            onToggle={(v) => toggle(alasanKurangSuka, setAlasanKurangSuka, v)}
            teksLainnya={alasanKurangSukaLainnya}
            onTeksLainnyaChange={setAlasanKurangSukaLainnya}
          />
        </Pertanyaan>
      )}

      <Pertanyaan judul={t(PERTANYAAN_KONDISI_HABIS)}>
        <TombolEmoji opsi={OPSI_KONDISI_HABIS} value={kondisiHabis} onChange={pilih(setKondisiHabis)} label={t(PERTANYAAN_KONDISI_HABIS)} />
      </Pertanyaan>

      {tampilkanAlasanTidakHabis(kondisiHabis) && (
        <Pertanyaan judul={PERTANYAAN_ALASAN_TIDAK_HABIS}>
          <MultiSelectChips
            opsi={OPSI_ALASAN_TIDAK_HABIS}
            value={alasanTidakHabis}
            onToggle={(v) => toggle(alasanTidakHabis, setAlasanTidakHabis, v)}
            teksLainnya={alasanTidakHabisLainnya}
            onTeksLainnyaChange={setAlasanTidakHabisLainnya}
          />
        </Pertanyaan>
      )}

      <Pertanyaan judul={t(PERTANYAAN_KONDISI_KEMASAN)}>
        <TombolEmoji
          opsi={OPSI_KONDISI_KEMASAN}
          value={kondisiKemasan}
          onChange={pilih(setKondisiKemasan)}
          label={t(PERTANYAAN_KONDISI_KEMASAN)}
        />
      </Pertanyaan>

      <Pertanyaan judul={t(PERTANYAAN_PERBAIKAN)} petunjuk={PETUNJUK_PERBAIKAN}>
        <MultiSelectChips
          opsi={OPSI_PERBAIKAN}
          value={perbaikanDiinginkan}
          onToggle={(v) => toggle(perbaikanDiinginkan, setPerbaikanDiinginkan, v)}
          teksLainnya={catatanPerbaikan}
          onTeksLainnyaChange={setCatatanPerbaikan}
        />
      </Pertanyaan>

      {error && (
        <MessageBar layout="multiline" intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      )}

      <Button
        appearance="primary"
        size="large"
        disabled={!bisaKirim || busy}
        onClick={kirim}
        icon={busy ? <Spinner size="tiny" /> : <SendRegular />}
      >
        {busy ? "Mengirim..." : labelKirim}
      </Button>
      {penilaian === null || kondisiHabis === null || kondisiKemasan === null ? (
        <Caption1 className="-mt-5 text-center text-fg3">Jawab 3 pertanyaan bergambar dulu ya.</Caption1>
      ) : null}
    </div>
  );
}
