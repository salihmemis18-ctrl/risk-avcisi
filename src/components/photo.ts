"use client";

/**
 * Fotoğrafı tarayıcıda küçültür (en uzun kenar `max` px, JPEG).
 * Sahadan 5 MB'lık fotoğraf yerine ~60 KB gider; zayıf bağlantıda da yüklenir.
 */
export async function shrinkPhoto(file: File, max = 640, quality = 0.7): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Lütfen bir fotoğraf seçin.");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Fotoğraf okunamadı."));
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}
