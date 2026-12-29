/** Mes ("2026-11") o año ("2026"). El año y el mes van en horario de la app. */
export type Period = {
  key: string;
  type: "month" | "year";
  /** Primer día, primer día del siguiente y primer día del anterior. */
  start: string;
  end: string;
  prev: string;
};

const pad = (value: number, size = 2) => String(value).padStart(size, "0");

const monthStart = (year: number, month: number) => {
  const index = year * 12 + month - 1;
  return `${pad(Math.floor(index / 12), 4)}-${pad((index % 12) + 1)}-01`;
};

export function parsePeriod(key: string): Period | null {
  const match = /^([12]\d{3})(?:-(0[1-9]|1[0-2]))?$/.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  if (!match[2])
    return {
      key,
      type: "year",
      start: monthStart(year, 1),
      end: monthStart(year + 1, 1),
      prev: monthStart(year - 1, 1),
    };
  const month = Number(match[2]);
  return {
    key,
    type: "month",
    start: monthStart(year, month),
    end: monthStart(year, month + 1),
    prev: monthStart(year, month - 1),
  };
}

/** Un Wrapped se abre cuando termina su período: el día 1 del siguiente. */
export const isOpen = (period: Period, today: string) => period.end <= today;

export type MonthCount = { month: string; count: number };

/** Suma los meses por año, del más reciente al más viejo. */
export function countYears(months: MonthCount[]) {
  const years = new Map<string, number>();
  for (const { month, count } of months) {
    const year = month.slice(0, 4);
    years.set(year, (years.get(year) ?? 0) + count);
  }
  return [...years].map(([year, count]) => ({ year, count }));
}

export type Bar = { key: string; count: number };

/** Reseñas por día (mes) o por mes (año), incluidos los que quedaron en cero. */
export function activityBars(
  period: Period,
  days: { on: string; count: number }[],
): Bar[] {
  const isYear = period.type === "year";
  const length = isYear
    ? 12
    : (Date.parse(period.end) - Date.parse(period.start)) / 86_400_000;
  const prefix = period.key;
  const bars = Array.from({ length }, (_, i) => ({
    key: `${prefix}-${pad(i + 1)}`,
    count: 0,
  }));
  for (const { on, count } of days)
    bars[Number(isYear ? on.slice(5, 7) : on.slice(8, 10)) - 1].count += count;
  return bars;
}

/** El de más reseñas; si empatan, el primero. */
export const busiest = <T extends { count: number }>(items: T[]) =>
  items.reduce<T | null>(
    (best, item) => (!best || item.count > best.count ? item : best),
    null,
  );
