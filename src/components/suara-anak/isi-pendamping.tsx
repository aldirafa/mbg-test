"use client";

import { useState } from "react";
import { Button, Caption1, Subtitle2 } from "@fluentui/react-components";
import { DismissRegular } from "@fluentui/react-icons";
import { useAppToast } from "@/components/ui/toast";
import { PanduanPendamping } from "@/components/suara-anak/pendamping";
import { PertanyaanSuaraAnak, type JawabanForm } from "@/components/suara-anak/pertanyaan";

// Form Suara Anak yg diisi PENDAMPING atas nama anak (UT Des 2026, Tema C):
// - portal ortu (/api/orangtua/suara-anak, ditandai "dibantu orang tua"),
// - input luring sekolah (/api/sekolah/suara-anak/luring, ditandai "dicatat sekolah").
// Pendamping wajib mencentang pernyataan tidak mengarahkan jawaban dulu.
export function IsiSuaraAnakPendamping({
  endpoint,
  siswaId,
  namaAnak,
  mode,
  keterangan,
  onSelesai,
  onBatal,
}: {
  endpoint: string;
  siswaId: string;
  namaAnak: string;
  mode: "harian" | "mingguan";
  keterangan: string;
  onSelesai: () => void;
  onBatal: () => void;
}) {
  const [setuju, setSetuju] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toast = useAppToast();

  async function kirim(jawaban: JawabanForm) {
    setBusy(true);
    setError("");
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ siswaId, pernyataanPendamping: true, ...jawaban }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Gagal mengirim");
      return;
    }
    toast(`Suara ${namaAnak} tersimpan`, { body: keterangan });
    onSelesai();
  }

  return (
    <div className="flex flex-col gap-4 rounded-fluent-l border border-stroke2 p-3 mbg-rise">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col">
          <Subtitle2>Suara {namaAnak}</Subtitle2>
          <Caption1 className="text-fg3">{keterangan}</Caption1>
        </div>
        <Button appearance="subtle" icon={<DismissRegular />} aria-label="Tutup" onClick={onBatal} />
      </div>
      <PanduanPendamping setuju={setuju} onSetuju={setSetuju} />
      <PertanyaanSuaraAnak
        mode={mode}
        onKirim={kirim}
        busy={busy}
        error={error}
        kirimDinonaktifkan={!setuju}
        labelKirim="Simpan jawaban anak"
      />
    </div>
  );
}
