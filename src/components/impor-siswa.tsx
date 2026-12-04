"use client";

import { useState } from "react";
import { Button, Caption1, MessageBar, MessageBarBody, MessageBarTitle, Spinner, Text } from "@fluentui/react-components";
import { ArrowDownloadRegular, SaveRegular } from "@fluentui/react-icons";
import { FileInput } from "@/components/ui/file-input";
import { Expandable } from "@/components/ui/expandable";
import { useAppToast } from "@/components/ui/toast";
import { TEMPLATE_CSV, parseCsv, validasiBaris, type BarisImpor, type MasalahImpor } from "@/lib/impor-siswa";

type HasilServer = { disimpan: boolean; baru: number; diperbarui: number; tidakBerubah: number; masalah: MasalahImpor[] };

// Impor siswa dari Excel (.xlsx) / CSV ekspor Dapodik (Tema E). Alur: pilih file -> parsing
// & validasi di browser -> pratinjau ke server (cek NISN di database) -> laporan masalah ->
// simpan baris yg valid. Data orang tua tidak diimpor (diverifikasi sekolah lewat akun ortu).
export function ImporSiswa({ endpoint, disabled, onTersimpan }: { endpoint: string; disabled?: boolean; onTersimpan?: () => void }) {
  const toast = useAppToast();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<BarisImpor[]>([]);
  const [masalahFile, setMasalahFile] = useState<MasalahImpor[]>([]);
  const [hasil, setHasil] = useState<HasilServer | null>(null);

  function reset() {
    setError(null);
    setData([]);
    setMasalahFile([]);
    setHasil(null);
  }

  async function kirim(siswa: BarisImpor[], simpan: boolean) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ simpan, siswa }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error ?? "Gagal memproses impor");
    return d as HasilServer;
  }

  async function pilih(f: File | null) {
    setFile(f);
    reset();
    if (!f) return;
    setBusy(true);
    try {
      const nama = f.name.toLowerCase();
      let rows: (string | number | boolean | Date | null)[][];
      if (nama.endsWith(".csv")) rows = parseCsv(await f.text());
      else if (nama.endsWith(".xlsx")) {
        const { default: readXlsxFile } = await import("read-excel-file");
        try {
          rows = (await readXlsxFile(f)) as typeof rows;
        } catch {
          throw new Error("File Excel tidak bisa dibaca. Buka di Excel lalu simpan ulang sebagai .xlsx, atau simpan sebagai CSV.");
        }
      } else throw new Error("Format file harus .xlsx atau .csv. File .xls lama: simpan ulang sebagai .xlsx dulu.");
      const v = validasiBaris(rows);
      if (v.error) throw new Error(v.error);
      setData(v.data);
      setMasalahFile(v.masalah);
      if (v.data.length) setHasil(await kirim(v.data, false));
    } catch (e) {
      setError(e instanceof Error ? e.message : "File tidak bisa dibaca");
    } finally {
      setBusy(false);
    }
  }

  async function simpan() {
    setBusy(true);
    try {
      const h = await kirim(data, true);
      setHasil(h);
      toast("Data siswa tersimpan", { body: `${h.baru} baru, ${h.diperbarui} diperbarui.` });
      onTersimpan?.();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menyimpan", { intent: "error" });
    } finally {
      setBusy(false);
    }
  }

  function unduhTemplate() {
    const url = URL.createObjectURL(new Blob([TEMPLATE_CSV], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "template-impor-siswa.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const semuaMasalah = [...masalahFile, ...(hasil?.masalah ?? [])].sort((a, b) => a.baris - b.baris);
  const bisaSimpan = hasil && !hasil.disimpan && hasil.baru + hasil.diperbarui > 0;

  return (
    <div className="flex flex-col gap-3">
      <Caption1 className="text-fg3">
        Gunakan file ekspor peserta didik dari Dapodik (.xlsx) atau CSV dengan kolom <b>Nama</b>, <b>NISN</b> (atau NIPD), dan{" "}
        <b>Rombel Saat Ini</b>/Kelas. Kolom lain diabaikan. Data orang tua tidak diimpor: orang tua mendaftar sendiri lalu
        diverifikasi sekolah.
      </Caption1>
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <FileInput
            file={file}
            onChange={pilih}
            accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            icon="dokumen"
            placeholder="Pilih file Excel (.xlsx) atau CSV"
            disabled={disabled || busy}
          />
        </div>
        <Button appearance="subtle" icon={<ArrowDownloadRegular />} onClick={unduhTemplate}>
          Template CSV
        </Button>
      </div>

      {busy && <Spinner size="tiny" label="Memproses file..." />}
      {error && (
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      )}

      {hasil && (
        <MessageBar intent={hasil.disimpan ? "success" : semuaMasalah.length ? "warning" : "info"} layout="multiline">
          <MessageBarBody>
            <MessageBarTitle>{hasil.disimpan ? "Impor selesai" : "Pratinjau impor"}</MessageBarTitle>
            {hasil.disimpan ? "Tersimpan: " : "Akan disimpan: "}
            {hasil.baru} siswa baru, {hasil.diperbarui} diperbarui, {hasil.tidakBerubah} tidak berubah
            {semuaMasalah.length ? `, ${semuaMasalah.length} baris dilewati karena bermasalah.` : "."}
          </MessageBarBody>
        </MessageBar>
      )}

      {semuaMasalah.length > 0 && (
        <Expandable summary={`Baris bermasalah (${semuaMasalah.length})`} defaultOpen={semuaMasalah.length <= 10}>
          <ul className="flex max-h-60 flex-col gap-0.5 overflow-auto">
            {semuaMasalah.map((m, i) => (
              <li key={`${m.baris}-${i}`}>
                <Caption1>
                  <Text weight="semibold" size={200}>
                    Baris {m.baris}:
                  </Text>{" "}
                  {m.pesan}
                </Caption1>
              </li>
            ))}
          </ul>
        </Expandable>
      )}

      {data.length > 0 && !hasil?.disimpan && (
        <Expandable summary={`Pratinjau data (${data.length} baris valid)`}>
          <div className="max-h-64 overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-fg3">
                  <th className="py-1 font-normal">Baris</th>
                  <th className="py-1 font-normal">Nama</th>
                  <th className="py-1 font-normal">NISN/NIPD</th>
                  <th className="py-1 font-normal">Kelas</th>
                </tr>
              </thead>
              <tbody>
                {data.slice(0, 200).map((d) => (
                  <tr key={d.nisNisn} className="border-t border-stroke2">
                    <td className="py-1 tabular-nums text-fg3">{d.baris}</td>
                    <td className="py-1">{d.nama}</td>
                    <td className="py-1 tabular-nums">{d.nisNisn}</td>
                    <td className="py-1">{d.kelas ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.length > 200 && <Caption1 className="text-fg3">dan {data.length - 200} baris lainnya</Caption1>}
          </div>
        </Expandable>
      )}

      {bisaSimpan && (
        <div>
          <Button appearance="primary" icon={busy ? <Spinner size="extra-tiny" /> : <SaveRegular />} disabled={busy} onClick={simpan}>
            Simpan {hasil.baru + hasil.diperbarui} siswa
          </Button>
        </div>
      )}
    </div>
  );
}
