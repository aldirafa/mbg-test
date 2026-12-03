"use client";

import { useState } from "react";
import { Badge, Body1, Button, Caption1, Field, Text, Textarea } from "@fluentui/react-components";
import { ChatRegular, SendRegular } from "@fluentui/react-icons";
import { Expandable } from "@/components/ui/expandable";
import { useAppToast } from "@/components/ui/toast";
import { formatTanggalPendek } from "@/lib/format";
import {
  OPSI_ALASAN_KURANG_SUKA,
  OPSI_ALASAN_SUKA,
  OPSI_ALASAN_TIDAK_HABIS,
  OPSI_KONDISI_HABIS,
  OPSI_KONDISI_KEMASAN,
  OPSI_PENILAIAN,
  OPSI_PERBAIKAN,
  LABEL_CARA_MENGISI,
  type CaraMengisi,
  type OpsiSuaraAnak,
} from "@/lib/suara-anak";

export type JawabanAnak = {
  id: string;
  createdAt: string;
  suka: boolean;
  habis: boolean;
  penilaian: string | null;
  alasanSuka: string[];
  alasanKurangSuka: string[];
  alasanKurangSukaLainnya: string | null;
  kondisiHabis: string | null;
  alasanTidakHabis: string[];
  alasanTidakHabisLainnya: string | null;
  kondisiKemasan: string | null;
  perbaikanDiinginkan: string[];
  catatanPerbaikan: string | null;
  caraMengisi: CaraMengisi;
  mode: "harian" | "mingguan";
  periodeMulai: string | null;
  // Null utk mode mingguan (UT Des 2026, Tema C).
  distribusi: { waktuKirim: string | null; menu: { items: { namaMenu: string }[] } } | null;
  klarifikasi: { id: string; isi: string; createdAt: string }[];
};

export type FeedbackAnakData = {
  siswa: { id: string; nama: string };
  jawaban: JawabanAnak[];
  agregat: {
    total: number;
    penilaian: { suka: number; biasa: number; tidak_suka: number };
    habis: number;
  } | null;
};

function label(opsi: OpsiSuaraAnak[], kode: string | null | undefined) {
  if (!kode) return null;
  return opsi.find((o) => o.value === kode)?.label ?? kode;
}

function labels(opsi: OpsiSuaraAnak[], kode: string[]) {
  return kode.map((k) => label(opsi, k)).filter(Boolean) as string[];
}

const persen = (n: number, total: number) => `${Math.round((n / total) * 100)}%`;

function BarisJawaban({ k, v }: { k: string; v: string | null }) {
  if (!v) return null;
  return (
    <div className="flex flex-col sm:flex-row sm:gap-2">
      <Caption1 className="shrink-0 text-fg3 sm:w-36">{k}</Caption1>
      <Caption1 className="text-fg1">{v}</Caption1>
    </div>
  );
}

function SatuJawaban({ j, onKlarifikasi }: { j: JawabanAnak; onKlarifikasi: () => void }) {
  const [buka, setBuka] = useState(false);
  const [isi, setIsi] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useAppToast();

  // Data lama (sebelum redesign 20 Sep) cuma punya boolean suka/habis.
  const penilaian = label(OPSI_PENILAIAN, j.penilaian) ?? (j.suka ? "Suka" : "Tidak suka");
  const habis = label(OPSI_KONDISI_HABIS, j.kondisiHabis) ?? (j.habis ? "Habis" : "Tidak habis");
  const alasanKurang = [...labels(OPSI_ALASAN_KURANG_SUKA, j.alasanKurangSuka), j.alasanKurangSukaLainnya]
    .filter(Boolean)
    .join(", ");
  const alasanSisa = [...labels(OPSI_ALASAN_TIDAK_HABIS, j.alasanTidakHabis), j.alasanTidakHabisLainnya]
    .filter(Boolean)
    .join(", ");
  const perbaikan = [...labels(OPSI_PERBAIKAN, j.perbaikanDiinginkan), j.catatanPerbaikan].filter(Boolean).join(", ");
  const menu = j.distribusi?.menu.items.map((i) => i.namaMenu).join(", ") ?? "";

  async function kirim() {
    setBusy(true);
    const res = await fetch("/api/orangtua/feedback-anak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedbackAnakId: j.id, isi: isi.trim() }),
    });
    setBusy(false);
    if (res.ok) {
      toast("Klarifikasi tersimpan", { body: "Jawaban asli anak tidak berubah." });
      setIsi("");
      setBuka(false);
      onKlarifikasi();
    } else {
      toast("Gagal menyimpan klarifikasi", { intent: "error" });
    }
  }

  return (
    <li className="flex flex-col gap-1.5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Text weight="semibold">
          {j.mode === "mingguan" && j.periodeMulai
            ? `Minggu ${formatTanggalPendek(j.periodeMulai)}`
            : formatTanggalPendek(j.distribusi?.waktuKirim ?? j.createdAt)}
        </Text>
        <span className="flex gap-1">
          <Badge appearance="tint" shape="rounded" color="brand">
            {penilaian}
          </Badge>
          <Badge appearance="tint" shape="rounded" color={j.habis ? "success" : "warning"}>
            {habis}
          </Badge>
        </span>
      </div>
      {menu && <Caption1 className="text-fg3">Menu: {menu}</Caption1>}
      {j.caraMengisi !== "sendiri" && (
        <Caption1 className="text-fg3">Cara mengisi: {LABEL_CARA_MENGISI[j.caraMengisi]}</Caption1>
      )}
      <BarisJawaban k="Yang disukai" v={labels(OPSI_ALASAN_SUKA, j.alasanSuka).join(", ") || null} />
      <BarisJawaban k="Yang kurang disukai" v={alasanKurang || null} />
      <BarisJawaban k="Alasan tidak habis" v={alasanSisa || null} />
      <BarisJawaban k="Kondisi makanan" v={label(OPSI_KONDISI_KEMASAN, j.kondisiKemasan)} />
      <BarisJawaban k="Ingin diperbaiki" v={perbaikan || null} />

      {j.klarifikasi.map((c) => (
        <div key={c.id} className="rounded-fluent-m border-l-4 border-stroke1 bg-bg2 px-3 py-1.5">
          <Caption1 className="block! font-semibold text-fg2">Klarifikasi Anda · {formatTanggalPendek(c.createdAt)}</Caption1>
          <Body1 className="block! break-words">{c.isi}</Body1>
        </div>
      ))}

      {buka ? (
        <div className="flex flex-col gap-2">
          <Field label="Klarifikasi (setelah bertanya ke anak)" hint="Jawaban asli anak tetap tersimpan apa adanya.">
            <Textarea resize="vertical" rows={2} value={isi} onChange={(_, d) => setIsi(d.value)} />
          </Field>
          <div className="flex gap-2">
            <Button size="small" onClick={() => setBuka(false)}>
              Batal
            </Button>
            <Button
              size="small"
              appearance="primary"
              icon={<SendRegular />}
              disabled={busy || !isi.trim()}
              onClick={kirim}
            >
              Simpan klarifikasi
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button size="small" appearance="subtle" icon={<ChatRegular />} onClick={() => setBuka(true)}>
            Tambah klarifikasi
          </Button>
        </div>
      )}
    </li>
  );
}

// Suara Anak di portal orang tua (UT Des 2026): jawaban anak sendiri + ringkasan sekolah.
export function FeedbackAnakRingkas({
  data,
  rentangHari,
  agregatMin,
  onBerubah,
}: {
  data: FeedbackAnakData;
  rentangHari: number;
  agregatMin: number;
  onBerubah: () => void;
}) {
  const { jawaban, agregat } = data;
  return (
    <Expandable summary={`Suara ${data.siswa.nama} (${jawaban.length} jawaban, ${rentangHari} hari terakhir)`}>
      <div className="flex flex-col gap-3">
        {agregat ? (
          <div className="rounded-fluent-m bg-bg2 p-3">
            <Caption1 className="font-semibold text-fg2">
              Ringkasan semua siswa di sekolah ({agregat.total} jawaban)
            </Caption1>
            <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ["Suka", agregat.penilaian.suka],
                ["Biasa saja", agregat.penilaian.biasa],
                ["Tidak suka", agregat.penilaian.tidak_suka],
                ["Dihabiskan", agregat.habis],
              ].map(([l, n]) => (
                <div key={l as string} className="flex flex-col">
                  <Caption1 className="text-fg3">{l}</Caption1>
                  <Text weight="semibold" className="tabular-nums">
                    {persen(n as number, agregat.total)}
                  </Text>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <Caption1 className="text-fg3">
            Ringkasan sekolah muncul setelah ada minimal {agregatMin} jawaban, supaya jawaban anak lain tidak bisa ditebak.
          </Caption1>
        )}
        {jawaban.length === 0 ? (
          <Caption1 className="text-fg3">{data.siswa.nama} belum mengisi Suara Anak dalam {rentangHari} hari terakhir.</Caption1>
        ) : (
          <ul className="flex flex-col divide-y divide-stroke2">
            {jawaban.map((j) => (
              <SatuJawaban key={j.id} j={j} onKlarifikasi={onBerubah} />
            ))}
          </ul>
        )}
      </div>
    </Expandable>
  );
}
