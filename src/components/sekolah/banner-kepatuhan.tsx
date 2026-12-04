"use client";

import { useEffect, useState } from "react";
import { Button, Caption1, MessageBar, MessageBarActions, MessageBarBody, MessageBarTitle } from "@fluentui/react-components";
import type { KepatuhanSekolah } from "@/lib/kepatuhan-server";
import { BATAS_KONFIRMASI_JAM, JAM_BATAS_REFLEKSI } from "@/lib/kepatuhan";

function teksBatas(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Banner pengingat kewajiban isi (Tema E). Muncul hanya bila ada yg belum/terlambat diisi.
// `muatUlangKey` berubah -> data dimuat ulang (mis. setelah konfirmasi tersimpan).
export function BannerKepatuhan({
  muatUlangKey,
  onBuka,
}: {
  muatUlangKey?: unknown;
  onBuka: (tujuan: "harian" | "refleksi") => void;
}) {
  const [data, setData] = useState<KepatuhanSekolah | null>(null);

  useEffect(() => {
    fetch("/api/sekolah/kepatuhan")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d?.kepatuhan ?? null))
      .catch(() => setData(null));
  }, [muatUlangKey]);

  if (!data || data.items.length === 0) return null;
  const terlambat = data.items.filter((i) => i.status === "terlambat");
  const intent = terlambat.length ? "warning" : "info";
  const adaRefleksi = data.items.some((i) => i.jenis === "refleksi");
  const adaKonfirmasi = data.items.some((i) => i.jenis === "konfirmasi");

  return (
    <MessageBar intent={intent} layout="multiline" aria-live="polite">
      <MessageBarBody>
        <MessageBarTitle>
          {terlambat.length
            ? `${terlambat.length} isian sudah melewati batas`
            : `${data.items.length} isian menunggu diisi`}
        </MessageBarTitle>
        <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5">
          {data.items.slice(0, 5).map((i) => (
            <li key={`${i.jenis}${i.refKey}`}>
              {i.label}
              {i.batas && (
                <Caption1 className={i.status === "terlambat" ? "text-warning" : "text-fg3"}>
                  {" "}
                  · {i.status === "terlambat" ? "batas lewat" : "batas"} {teksBatas(i.batas)}
                </Caption1>
              )}
            </li>
          ))}
          {data.items.length > 5 && <li>dan {data.items.length - 5} lainnya</li>}
        </ul>
        <Caption1 className="mt-1 block! text-fg3">
          Konfirmasi penerimaan paling lambat {BATAS_KONFIRMASI_JAM} jam setelah perkiraan tiba; refleksi mingguan paling
          lambat Senin {JAM_BATAS_REFLEKSI}. Lewat 24 jam kepala sekolah dikabari, lewat 48 jam Dinas.
        </Caption1>
      </MessageBarBody>
      <MessageBarActions>
        {adaKonfirmasi && (
          <Button size="small" onClick={() => onBuka("harian")}>
            Buka konfirmasi
          </Button>
        )}
        {adaRefleksi && (
          <Button size="small" onClick={() => onBuka("refleksi")}>
            Isi refleksi
          </Button>
        )}
      </MessageBarActions>
    </MessageBar>
  );
}
