import { COLOR_HEX, type Color } from "@/config/categories";
import { APP_NAME } from "@/config/site";
import { mosaic, tileOpacity } from "./mosaic";
import { STAR_PATH } from "./star";

const WIDTH = 1080;
const HEIGHT = 1920;
const MARGIN = 84;
const MOSAIC_HEIGHT = 600;

export type ImageContent = {
  title: string;
  subtitle: string;
  /** Cantidad y promedio, ya con formato. */
  stats: { value: string; label: string }[];
  listTitle: string;
  list: { title: string; rating: string }[];
  tiles: [string, number][];
  single: boolean;
};

/** Imagen vertical (9:16). Se dibuja en el dispositivo y no se sube. */
export async function drawWrapped(content: ImageContent): Promise<Blob> {
  const root = getComputedStyle(document.documentElement);
  const heading = root.getPropertyValue("--font-heading") || "sans-serif";
  const body = root.getPropertyValue("--font-body") || "sans-serif";
  await Promise.all([
    document.fonts.load(`800 100px ${heading}`),
    document.fonts.load(`600 40px ${body}`),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = COLOR_HEX.ink;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  mosaic(content.tiles.length, WIDTH, MOSAIC_HEIGHT).forEach((rect, i) => {
    const [color, rating] = content.tiles[i];
    ctx.globalAlpha = tileOpacity(rating, content.single);
    ctx.fillStyle = COLOR_HEX[color as Color] ?? COLOR_HEX.violet;
    // Bordes enteros: sin líneas finas entre mosaicos.
    const x = Math.round(rect.x);
    const y = Math.round(rect.y);
    ctx.fillRect(
      x,
      y,
      Math.round(rect.x + rect.w) - x,
      Math.round(rect.y + rect.h) - y,
    );
  });
  ctx.globalAlpha = 1;

  const write = (
    text: string,
    x: number,
    y: number,
    size: number,
    options: {
      width?: number;
      min?: number;
      font?: string;
      weight?: number;
      alpha?: number;
      align?: CanvasTextAlign;
    } = {},
  ) => {
    const { width = WIDTH - 2 * MARGIN, font = heading, weight = 800 } = options;
    const setSize = (value: number) => {
      ctx.font = `${weight} ${value}px ${font}`;
    };
    // Primero achica la letra; si todavía no entra, corta con puntos.
    let fitted = size;
    setSize(fitted);
    while (ctx.measureText(text).width > width && fitted > (options.min ?? size))
      setSize((fitted -= 2));
    let shown = text;
    const letters = [...text];
    while (ctx.measureText(shown).width > width && letters.length > 1) {
      letters.pop();
      shown = `${letters.join("").trimEnd()}…`;
    }
    ctx.globalAlpha = options.alpha ?? 1;
    ctx.textAlign = options.align ?? "left";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(shown, x, y);
    ctx.globalAlpha = 1;
  };

  write(content.title, MARGIN, 750, 128, { min: 76 });
  write(content.subtitle, MARGIN, 812, 40, {
    font: body,
    weight: 600,
    alpha: 0.75,
  });
  content.stats.forEach(({ value, label }, i) => {
    const x = MARGIN + i * 470;
    write(value, x, 968, 120, { width: 420, min: 60 });
    write(label, x, 1020, 38, { font: body, weight: 600, width: 420 });
  });

  write(content.listTitle, MARGIN, 1148, 38, {
    font: body,
    weight: 600,
    alpha: 0.75,
  });
  const star = new Path2D(STAR_PATH);
  content.list.forEach(({ title, rating }, i) => {
    const y = 1228 + i * 84;
    write(String(i + 1), MARGIN, y, 52);
    write(title, MARGIN + 66, y, 52, { width: 690, min: 42 });
    write(rating, WIDTH - MARGIN - 56, y, 46, { align: "right", width: 100 });
    ctx.save();
    ctx.translate(WIDTH - MARGIN - 44, y - 38);
    ctx.scale(44 / 24, 44 / 24);
    ctx.fillStyle = COLOR_HEX.yellow;
    ctx.fill(star);
    ctx.restore();
  });

  write(APP_NAME, MARGIN, 1722, 60);

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("No se pudo crear la imagen")),
      "image/png",
    ),
  );
}
