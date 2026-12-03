"use client";

import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { Badge, Button, Caption1, Field, Input, Skeleton, SkeletonItem, Text } from "@fluentui/react-components";
import { ArrowDownloadRegular, CopyRegular, EditRegular, EmojiRegular, QrCodeRegular, SearchRegular } from "@fluentui/react-icons";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyState } from "@/components/ui/empty-state";
import { useAppToast } from "@/components/ui/toast";
import { PapanKelas, RingkasanAgregat } from "@/components/suara-anak/beranda";
import { IsiSuaraAnakPendamping } from "@/components/suara-anak/isi-pendamping";
import type { RingkasanSuaraAnak } from "@/lib/suara-anak-agregat";
import type { BarisPapanKelas } from "@/lib/gamifikasi";

type Data = {
  mode: "harian" | "mingguan";
  adaYangDinilai: boolean;
  ringkasan: RingkasanSuaraAnak;
  papanKelas: BarisPapanKelas[];
  siswa: { id: string; nama: string; kelas: string | null; sudahMengisi: boolean }[];
  medianDurasiDetik: number | null;
};

// QR & tautan resmi Suara Anak (anak: "QR ditempel di kelas & tautan dibagikan lewat grup
// kelas/ketua kelas"; hindari titik pindai yg bikin antre).
function BagikanTautan() {
  // Tab ini cuma dirender di klien (setelah tab dipilih), jadi window aman diakses di sini.
  const [url] = useState(() => (typeof window === "undefined" ? "/suara-anak" : `${window.location.origin}/suara-anak`));
  const [qr, setQr] = useState("");
  const toast = useAppToast();

  useEffect(() => {
    QRCode.toDataURL(url, { width: 320, margin: 1 }).then(setQr).catch(() => {});
  }, [url]);

  async function salin() {
    try {
      await navigator.clipboard.writeText(url);
      toast("Tautan disalin", { body: "Bagikan lewat grup kelas atau ketua kelas." });
    } catch {
      toast("Gagal menyalin, salin manual tautannya ya", { intent: "warning" });
    }
  }

  return (
    <SectionCard
      title="Bagikan ke kelas"
      icon={<QrCodeRegular />}
      description="Tempel QR di kelas dan bagikan tautannya lewat grup kelas. Isi setelah makan, bisa dari HP atau perangkat bersama sekolah."
    >
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt={`QR Suara Anak: ${url}`} className="size-40 rounded-fluent-m border border-stroke2 bg-white p-1" />
        ) : (
          <Skeleton aria-label="Membuat QR">
            <SkeletonItem shape="square" size={128} />
          </Skeleton>
        )}
        <div className="flex w-full min-w-0 flex-col gap-2">
          <Input value={url} readOnly aria-label="Tautan Suara Anak" />
          <div className="flex flex-wrap gap-2">
            <Button icon={<CopyRegular />} onClick={salin}>
              Salin tautan
            </Button>
            {qr && (
              <Button as="a" href={qr} download="qr-suara-anak.png" icon={<ArrowDownloadRegular />}>
                Unduh QR
              </Button>
            )}
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

// Tab Suara Anak di portal Sekolah (UT Des 2026, Tema C).
export function SuaraAnakSekolah() {
  const [data, setData] = useState<Data | null>(null);
  const [cari, setCari] = useState("");
  const [catatUntuk, setCatatUntuk] = useState<string | null>(null);

  const load = useCallback(() => {
    return fetch("/api/sekolah/suara-anak")
      .then((r) => r.json())
      .then(setData);
  }, []);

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

  const belum = data.siswa.filter((s) => !s.sudahMengisi);
  const tampil = belum.filter((s) => `${s.nama} ${s.kelas ?? ""}`.toLowerCase().includes(cari.toLowerCase()));
  const siswaDicatat = data.siswa.find((s) => s.id === catatUntuk);

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <SectionCard
          title="Suara Anak sekolahmu"
          icon={<EmojiRegular />}
          description="Ringkasan tanpa identitas siswa. Detail per anak hanya bisa dilihat orang tuanya."
          action={
            <Badge appearance="outline" shape="rounded" color="informative">
              Mode {data.mode}
            </Badge>
          }
        >
          <RingkasanAgregat r={data.ringkasan} periode="14 hari terakhir" />
          {data.medianDurasiDetik != null && (
            <Caption1 className="text-fg3">
              Median lama pengisian:{" "}
              {data.medianDurasiDetik < 60
                ? `${data.medianDurasiDetik} detik`
                : `${Math.round(data.medianDurasiDetik / 6) / 10} menit`}{" "}
              (target ≤ 5 menit)
            </Caption1>
          )}
        </SectionCard>
        <PapanKelas papan={data.papanKelas} judul="Partisipasi per kelas minggu ini" />
        <BagikanTautan />
      </div>

      <SectionCard
        title="Catat jawaban luring"
        icon={<EditRegular />}
        description="Untuk siswa tanpa HP atau saat HP dikumpulkan: jawaban dari kertas/wawancara dicatat di sini dan ditandai “dicatat sekolah”."
      >
        {siswaDicatat && catatUntuk ? (
          <IsiSuaraAnakPendamping
            endpoint="/api/sekolah/suara-anak/luring"
            siswaId={catatUntuk}
            namaAnak={siswaDicatat.nama}
            mode={data.mode}
            keterangan="Ditandai “dicatat sekolah (luring)”. Tulis jawaban anak apa adanya."
            onBatal={() => setCatatUntuk(null)}
            onSelesai={() => {
              setCatatUntuk(null);
              load();
            }}
          />
        ) : !data.adaYangDinilai ? (
          <EmptyState icon={<EmojiRegular />} title="Belum ada menu yang bisa dinilai" />
        ) : (
          <>
            <Caption1 className="text-fg2">
              {belum.length} dari {data.siswa.length} siswa belum bersuara {data.mode === "mingguan" ? "minggu ini" : "untuk menu terakhir"}.
            </Caption1>
            <Field>
              <Input contentBefore={<SearchRegular />} placeholder="Cari nama atau kelas" value={cari} onChange={(_, d) => setCari(d.value)} />
            </Field>
            {tampil.length === 0 ? (
              <EmptyState icon={<EmojiRegular />} title="Semua siswa sudah bersuara" />
            ) : (
              <ul className="flex max-h-96 flex-col divide-y divide-stroke2 overflow-y-auto">
                {tampil.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 py-2">
                    <Text>
                      {s.nama}
                      {s.kelas ? <Caption1 className="text-fg3"> · {s.kelas}</Caption1> : null}
                    </Text>
                    <Button size="small" icon={<EditRegular />} onClick={() => setCatatUntuk(s.id)}>
                      Catat
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </SectionCard>
    </div>
  );
}
