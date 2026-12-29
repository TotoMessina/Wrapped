export type Rect = { x: number; y: number; w: number; h: number };

/**
 * Reparte `count` mosaicos en filas que llenan todo el rectángulo, con una
 * separación fina para que se distingan los vecinos del mismo color.
 */
export function mosaic(count: number, width: number, height: number): Rect[] {
  const rows = Math.min(
    count,
    Math.max(1, Math.round(Math.sqrt((count * height) / width))),
  );
  const h = height / rows;
  return Array.from({ length: rows }, (_, row) => {
    const first = Math.floor((row * count) / rows);
    const inRow = Math.floor(((row + 1) * count) / rows) - first;
    const w = width / inRow;
    const gap = Math.min(width / 180, w / 10, h / 10);
    return Array.from({ length: inRow }, (_, i) => ({
      x: i * w,
      y: row * h,
      w: i < inRow - 1 ? w - gap : w,
      h: h - gap,
    }));
  }).flat();
}

/** Con una sola categoría, las reseñas de menor puntaje se ven más apagadas. */
export const tileOpacity = (rating: number, single: boolean) =>
  single ? 0.3 + 0.14 * rating : 1;
