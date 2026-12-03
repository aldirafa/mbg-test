"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Body1,
  Button,
  Caption1,
  Field,
  Input,
  Skeleton,
  SkeletonItem,
  Spinner,
  Text,
  Textarea,
  type BadgeProps,
} from "@fluentui/react-components";
import { EmojiRegular, MegaphoneRegular, SendRegular } from "@fluentui/react-icons";
import { SectionCard } from "@/components/ui/section-card";
import { Expandable } from "@/components/ui/expandable";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { useAppToast } from "@/components/ui/toast";
import { RingkasanAgregat } from "@/components/suara-anak/beranda";
import { formatTanggalPendek } from "@/lib/format";
import { AGREGAT_MIN, type RingkasanSuaraAnak } from "@/lib/suara-anak-agregat";

type Data = {
  perSekolah: { sekolah: { id: string; namaSekolah: string; modeSuaraAnak: string }; ringkasan: RingkasanSuaraAnak }[];
  perMenu: {
    id: string;
    waktuKirim: string | null;
    sekolah: { namaSekolah: string };
    menu: { nomorMenu: number | null; untukWaktu: string | null; items: { namaMenu: string }[] };
    ringkasan: RingkasanSuaraAnak;
  }[];
  pengumuman: {
    id: string;
    judul: string;
    isi: string;
    status: "menunggu" | "disetujui" | "ditolak";
    catatanDinas: string | null;
    createdAt: string;
    sekolah: { namaSekolah: string } | null;
  }[];
  sekolahList: { id: string; namaSekolah: string }[];
};

const STATUS_PENGUMUMAN: Record<string, { label: string; color: BadgeProps["color"] }> = {
  menunggu: { label: "Menunggu persetujuan Dinas", color: "warning" },
  disetujui: { label: "Tampil ke siswa", color: "success" },
  ditolak: { label: "Ditolak Dinas", color: "danger" },
};

const SEMUA = "__semua__";

// Tulis pengumuman tindak lanjut utk anak (UT Des 2026, Tema C) -- tampil di halaman Suara
// Anak setelah disetujui Dinas.
function FormPengumuman({ sekolahList, onTerkirim }: { sekolahList: Data["sekolahList"]; onTerkirim: () => void }) {
  const [sekolahId, setSekolahId] = useState<string>(SEMUA);
  const [judul, setJudul] = useState("");
  const [isi, setIsi] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useAppToast();

  async function kirim() {
    setBusy(true);
    const res = await fetch("/api/sppg/pengumuman", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sekolahId: sekolahId === SEMUA ? undefined : sekolahId, judul: judul.trim(), isi: isi.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      toast("Gagal mengirim pengumuman", { intent: "error", body: data.error });
      return;
    }
    toast("Pengumuman dikirim ke Dinas", { body: "Tampil ke siswa setelah disetujui." });
    setJudul("");
    setIsi("");
    onTerkirim();
  }

  return (
    <div className="flex flex-col gap-3">
      <Field label="Untuk sekolah">
        <Select
          value={sekolahId}
          onChange={setSekolahId}
          options={[{ value: SEMUA, label: "Semua sekolah yang dilayani" }, ...sekolahList.map((s) => ({ value: s.id, label: s.namaSekolah }))]}
          aria-label="Sekolah tujuan pengumuman"
        />
      </Field>
      <Field label="Judul" required>
        <Input value={judul} maxLength={120} onChange={(_, d) => setJudul(d.value)} placeholder="Contoh: Sambal sekarang dipisah" />
      </Field>
      <Field label="Isi (bahasa yang mudah dipahami anak)" required hint="Ceritakan perbaikan yang SUDAH dilakukan, bukan janji.">
        <Textarea
          resize="vertical"
          rows={3}
          maxLength={1000}
          value={isi}
          onChange={(_, d) => setIsi(d.value)}
          placeholder="Banyak dari kalian bilang terlalu pedas. Mulai minggu ini sambal disajikan terpisah, jadi bisa ambil sesuai selera."
        />
      </Field>
      <div>
        <Button
          appearance="primary"
          icon={busy ? <Spinner size="tiny" /> : <SendRegular />}
          disabled={busy || judul.trim().length < 3 || isi.trim().length < 10}
          onClick={kirim}
        >
          Kirim untuk disetujui Dinas
        </Button>
      </div>
    </div>
  );
}

// Tab Suara Anak di portal SPPG (UT Des 2026, Tema C).
export function SuaraAnakSppg() {
  const [data, setData] = useState<Data | null>(null);
  const load = useCallback(() => fetch("/api/sppg/suara-anak").then((r) => r.json()).then(setData), []);
  useEffect(() => {
    load();
  }, [load]);

  if (!data) {
    return (
      <SectionCard>
        <Skeleton aria-label="Memuat Suara Anak">
          <SkeletonItem size={48} />
        </Skeleton>
      </SectionCard>
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <SectionCard
          title="Suara Anak per sekolah"
          icon={<EmojiRegular />}
          description="30 hari terakhir. Tanpa identitas siswa; ringkasan muncul setelah minimal 5 jawaban."
        >
          {data.perSekolah.length === 0 && <EmptyState icon={<EmojiRegular />} title="Belum ada sekolah" />}
          {data.perSekolah.map((p) => (
            <div key={p.sekolah.id} className="flex flex-col gap-2 rounded-fluent-m border border-stroke2 p-3">
              <Text weight="semibold">
                {p.sekolah.namaSekolah} <Caption1 className="text-fg3">· mode {p.sekolah.modeSuaraAnak}</Caption1>
              </Text>
              <RingkasanAgregat r={p.ringkasan} periode="30 hari terakhir" />
            </div>
          ))}
        </SectionCard>

        <SectionCard title="Suara Anak per menu" description="10 pengiriman terakhir (mode harian).">
          {data.perMenu.length === 0 && <EmptyState icon={<EmojiRegular />} title="Belum ada pengiriman" />}
          <ul className="flex flex-col divide-y divide-stroke2">
            {data.perMenu.map((d) => (
              <li key={d.id} className="py-2">
                <Expandable
                  summary={
                    <span className="flex w-full flex-wrap items-center justify-between gap-2">
                      <span>
                        {d.waktuKirim ? formatTanggalPendek(d.waktuKirim) : "-"} · {d.sekolah.namaSekolah} ·{" "}
                        {d.menu.items.map((i) => i.namaMenu).join(", ") || `Menu ${d.menu.nomorMenu ?? ""}`}
                      </span>
                      {d.ringkasan.cukup ? (
                        <Badge appearance="tint" shape="rounded" color="brand">
                          😊 {d.ringkasan.penilaian.suka}% · 🍽️ {d.ringkasan.habis.habis}%
                        </Badge>
                      ) : (
                        <Caption1 className="text-fg3">
                          {d.ringkasan.total} jawaban (&lt; {AGREGAT_MIN})
                        </Caption1>
                      )}
                    </span>
                  }
                >
                  <RingkasanAgregat r={d.ringkasan} periode="menu ini" />
                </Expandable>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <SectionCard
        title="Kabari siswa: tindak lanjut"
        icon={<MegaphoneRegular />}
        description="Siswa ingin tahu suaranya didengar. Pengumuman tampil di halaman Suara Anak setelah disetujui Dinas."
      >
        <FormPengumuman sekolahList={data.sekolahList} onTerkirim={load} />
        {data.pengumuman.length > 0 && (
          <ul className="flex flex-col gap-2 border-t border-stroke2 pt-3">
            {data.pengumuman.map((p) => {
              const st = STATUS_PENGUMUMAN[p.status];
              return (
                <li key={p.id} className="flex flex-col gap-1 rounded-fluent-m bg-bg2 px-3 py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Text weight="semibold">{p.judul}</Text>
                    <Badge appearance="tint" shape="rounded" color={st.color}>
                      {st.label}
                    </Badge>
                  </div>
                  <Body1 className="block!">{p.isi}</Body1>
                  <Caption1 className="text-fg3">
                    {formatTanggalPendek(p.createdAt)} · {p.sekolah?.namaSekolah ?? "Semua sekolah"}
                    {p.catatanDinas ? ` · Catatan Dinas: ${p.catatanDinas}` : ""}
                  </Caption1>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
