"use client";

import { useEffect, useState } from "react";
import { Field } from "@fluentui/react-components";
import { PeopleAddRegular } from "@fluentui/react-icons";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import { Select } from "@/components/ui/select";
import { ImporSiswa } from "@/components/impor-siswa";

type SekolahOpsi = { id: string; namaSekolah: string; kabupatenKota: string | null };

function Isi() {
  const [list, setList] = useState<SekolahOpsi[]>([]);
  const [sekolahId, setSekolahId] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/dinas/sekolah")
      .then((r) => r.json())
      .then((d) => setList(d.sekolahList ?? []));
  }, []);
  return (
    <div className="flex flex-col gap-3">
      <Field label="Sekolah tujuan" required>
        <Select
          value={sekolahId}
          onChange={setSekolahId}
          options={list.map((s) => ({ value: s.id, label: s.namaSekolah, description: s.kabupatenKota ?? undefined }))}
          placeholder="Pilih sekolah..."
          aria-label="Sekolah tujuan impor"
        />
      </Field>
      {/* key: ganti sekolah -> mulai dari awal */}
      <ImporSiswa key={sekolahId ?? "-"} endpoint={`/api/dinas/sekolah/${sekolahId}/siswa-impor`} disabled={!sekolahId} />
    </div>
  );
}

// Dinas mengimpor data siswa per sekolah (Tema E) -- mis. saat sekolah baru bergabung.
export function ImporSiswaDinas() {
  return (
    <CollapsibleCard title="Impor Data Siswa" description="Excel/CSV ekspor Dapodik, per sekolah" icon={<PeopleAddRegular />}>
      <Isi />
    </CollapsibleCard>
  );
}
