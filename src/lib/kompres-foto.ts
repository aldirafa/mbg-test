// Kompres foto di browser sebelum diunggah (Tema D, UT Des 2026). Jawaban tim: foto
// dikompres otomatis maks. 300 KB per foto supaya gak membebani server. Resize sisi
// terpanjang lalu turunkan kualitas JPEG bertahap sampai <= target.

export const TARGET_FOTO_BYTES = 300 * 1024;

function muatGambar(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("File bukan gambar yang bisa dibaca"));
    };
    img.src = url;
  });
}

function keBlob(canvas: HTMLCanvasElement, kualitas: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Gagal mengompres foto"))), "image/jpeg", kualitas)
  );
}

export async function kompresFoto(file: File, target = TARGET_FOTO_BYTES): Promise<File> {
  if (!file.type.startsWith("image/")) throw new Error("File harus berupa gambar");
  if (file.size <= target && file.type === "image/jpeg") return file;
  const img = await muatGambar(file);
  let sisi = 1600;
  for (let percobaan = 0; percobaan < 6; percobaan++) {
    const skala = Math.min(1, sisi / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * skala));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * skala));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Browser tidak mendukung kompresi foto");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const q of [0.85, 0.75, 0.65, 0.55, 0.45]) {
      const blob = await keBlob(canvas, q);
      if (blob.size <= target) {
        const nama = file.name.replace(/\.[^.]+$/, "") + ".jpg";
        return new File([blob], nama, { type: "image/jpeg" });
      }
    }
    sisi = Math.round(sisi * 0.75);
  }
  throw new Error("Foto terlalu besar dan tidak bisa dikompres di bawah 300 KB");
}
