import { IMAGE_MAX_BYTES } from "./validation";

async function draw(
  file: File,
  size: (width: number, height: number) => { width: number; height: number },
) {
  const bitmap = await createImageBitmap(file);
  const { width, height } = size(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  // Cubre el lienzo desde el centro; si la proporción coincide, no recorta.
  const scale = Math.max(width / bitmap.width, height / bitmap.height);
  const w = bitmap.width * scale;
  const h = bitmap.height * scale;
  context.drawImage(bitmap, (width - w) / 2, (height - h) / 2, w, h);
  bitmap.close();
  return canvas;
}

async function toJpeg(canvas: HTMLCanvasElement, quality: number) {
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error("toBlob"))),
      "image/jpeg",
      quality,
    ),
  );
  return new File([blob], "foto.jpg", { type: "image/jpeg" });
}

/** Foto de perfil: cuadrada, recortada al centro. */
export async function toSquareJpeg(file: File, max = 512): Promise<File> {
  const canvas = await draw(file, (width, height) => {
    const side = Math.min(width, height, max);
    return { width: side, height: side };
  });
  return toJpeg(canvas, 0.85);
}

/** Foto de reseña: entera, achicada hasta entrar en el límite de peso. */
export async function toReviewJpeg(file: File): Promise<File> {
  for (const [max, quality] of [
    [1600, 0.82],
    [1600, 0.65],
    [1200, 0.6],
    [900, 0.5],
  ]) {
    const canvas = await draw(file, (width, height) => {
      const scale = Math.min(1, max / Math.max(width, height));
      return {
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale)),
      };
    });
    const jpeg = await toJpeg(canvas, quality);
    if (jpeg.size <= IMAGE_MAX_BYTES) return jpeg;
  }
  throw new Error("La imagen no entra en el límite");
}
