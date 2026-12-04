"use client";

import { useState } from "react";
import { Caption1, Spinner } from "@fluentui/react-components";
import { FileInput } from "@/components/ui/file-input";
import { kompresFoto } from "@/lib/kompres-foto";

// FileInput + kompresi otomatis di browser ke <= 300 KB (Tema D, UT Des 2026: foto
// dikompres otomatis supaya gak membebani server).
export function FotoInput({
  file,
  onChange,
  placeholder,
  disabled,
}: {
  file: File | null;
  onChange: (f: File | null) => void;
  placeholder: string;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ukuranAsli, setUkuranAsli] = useState<number | null>(null);

  async function pilih(f: File | null) {
    setError(null);
    if (!f) {
      setUkuranAsli(null);
      onChange(null);
      return;
    }
    setBusy(true);
    try {
      const hasil = await kompresFoto(f);
      setUkuranAsli(f.size);
      onChange(hasil);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memproses foto");
      onChange(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <FileInput file={file} onChange={pilih} placeholder={placeholder} disabled={disabled || busy} />
      {busy && (
        <Caption1 className="inline-flex items-center gap-1 text-fg3">
          <Spinner size="extra-tiny" /> Mengompres foto...
        </Caption1>
      )}
      {!busy && file && ukuranAsli != null && ukuranAsli > file.size && (
        <Caption1 className="text-fg3">
          Dikompres otomatis dari {Math.round(ukuranAsli / 1024)} KB menjadi {Math.round(file.size / 1024)} KB.
        </Caption1>
      )}
      {error && <Caption1 className="text-danger">{error}</Caption1>}
    </div>
  );
}
