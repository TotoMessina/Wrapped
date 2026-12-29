"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { COLOR_HEX, type Color } from "@/config/categories";
import { mosaic, tileOpacity } from "@/lib/mosaic";
import { activityBars, busiest, type Period } from "@/lib/periods";
import type { WrappedData, WrappedReview } from "@/lib/supabase/types";
import { Stars } from "./stars";

// Los tamaños en cqw siguen al ancho de la historia, no al de la pantalla.
const bigText =
  "font-display font-extrabold leading-[0.95] tracking-tight text-balance [overflow-wrap:anywhere]";
const smallText = "text-[5cqw] font-semibold leading-snug text-pretty";

const titleSize = (title: string) =>
  title.length > 45
    ? "text-[8cqw]"
    : title.length > 20
      ? "text-[11cqw]"
      : "text-[15cqw]";

const delay = (seconds: number) => ({ animationDelay: `${seconds}s` });

function Rise({
  after = 0,
  className = "",
  children,
}: {
  after?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`animate-rise ${className}`} style={delay(after)}>
      {children}
    </div>
  );
}

/** Nombre del período: "Noviembre" o "2026". */
export function usePeriodName() {
  const format = useFormatter();
  return (key: string, withYear = false) => {
    if (key.length === 4) return key;
    const month = format.dateTime(new Date(`${key.slice(0, 7)}-01T00:00:00Z`), {
      month: "long",
      timeZone: "UTC",
    });
    return withYear ? `${month} ${key.slice(0, 4)}` : month;
  };
}

export const capitalize = (text: string) =>
  text.charAt(0).toLocaleUpperCase() + text.slice(1);

export type SlideProps = { data: WrappedData; period: Period };

export function CoverSlide({
  period,
  username,
  category,
}: {
  period: Period;
  username: string;
  category?: string;
}) {
  const t = useTranslations("wrapped");
  const name = usePeriodName();
  const isYear = period.type === "year";
  const title = capitalize(name(period.key));
  return (
    <div className="flex h-full flex-col justify-end">
      <Rise className={smallText}>
        {category
          ? t("coverCategory", { username, category })
          : t("cover", { username })}
      </Rise>
      <h1 className={`mt-[4cqw] ${bigText}`}>
        <Rise after={0.15}>
          {/* El nombre más largo (septiembre) también entra en una línea. */}
          <span style={{ fontSize: `${Math.min(33, 140 / title.length)}cqw` }}>
            {title}
          </span>
        </Rise>
        {!isYear && (
          <Rise after={0.3} className="text-[33cqw]">
            {period.key.slice(0, 4)}
          </Rise>
        )}
      </h1>
    </div>
  );
}

/** Un mosaico por reseña, con el color de su categoría. */
export function CountSlide({ data, period }: SlideProps) {
  const t = useTranslations("wrapped");
  const format = useFormatter();
  const name = usePeriodName();
  const single = data.categories.length === 1;
  const count = format.number(data.count);
  return (
    <div className="flex h-full flex-col justify-end">
      <div className="absolute inset-x-0 top-0 h-[58cqh] animate-wipe">
        <svg
          aria-hidden
          viewBox="0 0 90 90"
          preserveAspectRatio="none"
          className="size-full"
        >
          {mosaic(data.tiles.length, 90, 90).map((rect, i) => (
            <rect
              key={i}
              x={rect.x}
              y={rect.y}
              width={rect.w}
              height={rect.h}
              fill={COLOR_HEX[data.tiles[i][0] as Color] ?? COLOR_HEX.violet}
              fillOpacity={tileOpacity(data.tiles[i][1], single)}
            />
          ))}
        </svg>
      </div>
      <h2>
        <Rise after={0.5} className={bigText}>
          <span style={{ fontSize: `${Math.min(36, 130 / count.length)}cqw` }}>
            {count}
          </span>
        </Rise>
        <Rise after={0.65} className={`${bigText} text-[11cqw]`}>
          {t("countLabel", { count: data.count, period: name(period.key) })}
        </Rise>
      </h2>
    </div>
  );
}

export function CategorySlide({ data }: SlideProps) {
  const t = useTranslations("wrapped");
  const tCommon = useTranslations("common");
  const [first, ...others] = data.categories;
  return (
    <div className="flex h-full flex-col justify-end">
      <Rise className={smallText}>{t("categoryTitle")}</Rise>
      <h2 className="mt-[3cqw]">
        <Rise after={0.15} className={`${bigText} ${titleSize(first.name)}`}>
          {first.name}
        </Rise>
      </h2>
      <Rise after={0.3} className={`mt-[4cqw] ${smallText}`}>
        {others.length
          ? t("categoryShare", { count: first.count, total: data.count })
          : t("categoryAll")}
      </Rise>
      {others.length > 0 && (
        <ol className="mt-[8cqw] space-y-[2.5cqw]">
          {others.slice(0, 4).map((category, i) => (
            <li
              key={`${category.name}-${i}`}
              className="flex animate-rise items-baseline justify-between gap-[4cqw] border-t border-current/30 pt-[2.5cqw] text-[5cqw] font-semibold"
              style={delay(0.45 + i * 0.1)}
            >
              <span className="truncate">{category.name}</span>
              <span className="shrink-0">
                {tCommon("reviews", { count: category.count })}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function ActivitySlide({ data, period }: SlideProps) {
  const t = useTranslations("wrapped");
  const tCommon = useTranslations("common");
  const format = useFormatter();
  const name = usePeriodName();
  const bars = activityBars(period, data.days);
  const max = busiest(bars)!;
  const day = busiest(data.days)!;
  const isYear = period.type === "year";
  const dayName = format.dateTime(new Date(`${day.on}T00:00:00Z`), {
    weekday: isYear ? undefined : "long",
    day: "numeric",
    month: isYear ? "long" : undefined,
    timeZone: "UTC",
  });
  return (
    <div className="flex h-full flex-col justify-end">
      <Rise className={smallText}>
        {t(day.count > 1 ? "dayTitle" : "daysTitle")}
      </Rise>
      <h2 className="mt-[3cqw]">
        <Rise after={0.15} className={`${bigText} text-[14cqw]`}>
          {day.count > 1
            ? capitalize(dayName)
            : t("daysText", { count: data.days.length })}
        </Rise>
      </h2>
      <Rise after={0.3} className={`mt-[4cqw] ${smallText}`}>
        {day.count > 1 && tCommon("reviews", { count: day.count })}
        {isYear && (
          <span className="block">
            {t("monthText", { month: name(max.key), count: max.count })}
          </span>
        )}
      </Rise>
      <div
        aria-hidden
        className="mt-[10cqw] flex h-[32cqh] items-end gap-[0.8cqw]"
      >
        {bars.map((bar, i) => (
          <div
            key={bar.key}
            className={`min-w-0 flex-1 origin-bottom animate-grow bg-current ${bar === max ? "" : "opacity-45"}`}
            style={{
              height: bar.count ? `${(bar.count / max.count) * 100}%` : "2px",
              ...delay(0.4 + (i / bars.length) * 0.5),
            }}
          />
        ))}
      </div>
      <div
        aria-hidden
        className="mt-[2cqw] flex justify-between text-[4cqw] font-semibold"
      >
        <span>{isYear ? capitalize(name(bars[0].key)) : 1}</span>
        <span>
          {isYear ? capitalize(name(bars[11].key)) : bars.length}
        </span>
      </div>
    </div>
  );
}

export function AverageSlide({ data }: SlideProps) {
  const t = useTranslations("wrapped");
  const format = useFormatter();
  return (
    <div className="flex h-full flex-col justify-end">
      <Rise className={smallText}>{t("averageTitle")}</Rise>
      <h2>
        <Rise after={0.15} className={`${bigText} text-[48cqw]`}>
          {format.number(data.average!, { maximumFractionDigits: 1 })}
        </Rise>
      </h2>
      <Rise after={0.35} className="mt-[4cqw]">
        <Stars rating={data.average!} className="size-[15cqw]" />
      </Rise>
    </div>
  );
}

function ReviewLine({ review }: { review: WrappedReview }) {
  return (
    <>
      <h2 className="mt-[3cqw]">
        <Rise after={0.15} className={`${bigText} ${titleSize(review.title)}`}>
          {review.title}
        </Rise>
      </h2>
      <Rise after={0.3} className="mt-[5cqw]">
        <Stars rating={review.rating} className="size-[11cqw]" />
      </Rise>
      <Rise after={0.4} className={`mt-[3cqw] ${smallText}`}>
        {review.category}
      </Rise>
    </>
  );
}

export function WorstSlide({ data }: SlideProps) {
  const t = useTranslations("wrapped");
  return (
    <div className="flex h-full flex-col justify-end">
      <Rise className={smallText}>{t("worstTitle")}</Rise>
      <ReviewLine review={data.worst!} />
    </div>
  );
}

export function FavoriteSlide({ data }: SlideProps) {
  const t = useTranslations("wrapped");
  const favorite = data.top[0];
  return (
    <div className="flex h-full flex-col justify-end">
      {favorite.photo && (
        // eslint-disable-next-line @next/next/no-img-element -- link temporal
        <img
          src={favorite.photo}
          alt=""
          className="absolute inset-x-0 top-0 h-[52cqh] w-full animate-wipe object-cover"
        />
      )}
      <Rise className={smallText}>{t("favoriteTitle")}</Rise>
      <ReviewLine review={favorite} />
    </div>
  );
}

/** Se revela del último al primero. */
export function TopSlide({ data }: SlideProps) {
  const t = useTranslations("wrapped");
  const count = data.top.length;
  return (
    <div className="flex h-full flex-col justify-end">
      <h2 className={`${bigText} text-[14cqw]`}>
        {t("topTitle", { count })}
      </h2>
      <ol className="mt-[8cqw]">
        {data.top.map((review, i) => (
          <li
            key={i}
            className="flex animate-rise items-center gap-[4cqw] border-t border-current/30 py-[3cqw]"
            style={delay(0.3 + (count - 1 - i) * 0.35)}
          >
            <span className={`${bigText} w-[9cqw] shrink-0 text-[13cqw]`}>
              {i + 1}
            </span>
            <span className="min-w-0">
              <span className="line-clamp-2 text-[5.6cqw] leading-tight font-bold [overflow-wrap:anywhere]">
                {review.title}
              </span>
              <Stars rating={review.rating} className="size-[4.5cqw]" />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function CompareSlide({ data, period }: SlideProps) {
  const t = useTranslations("wrapped");
  const format = useFormatter();
  const name = usePeriodName();
  const type = period.type;
  const before = type === "year" ? period.prev.slice(0, 4) : period.prev;
  const difference = data.count - data.prev_count;
  const max = Math.max(data.count, data.prev_count);
  const rating = (value: number) =>
    format.number(value, { maximumFractionDigits: 1 });
  return (
    <div className="flex h-full flex-col justify-end">
      <h2>
        <Rise className={`${bigText} text-[12cqw]`}>
          {!data.prev_count
            ? t("compareNone", { period: name(before) })
            : t(
                difference > 0
                  ? "compareMore"
                  : difference < 0
                    ? "compareLess"
                    : "compareSame",
                { count: Math.abs(difference), period: name(before) },
              )}
        </Rise>
      </h2>
      {data.prev_average !== null && (
        <Rise after={0.2} className={`mt-[4cqw] ${smallText}`}>
          {rating(data.prev_average) === rating(data.average!)
            ? t("averageSame", { rating: rating(data.average!) })
            : t("averageChange", {
                before: rating(data.prev_average),
                now: rating(data.average!),
              })}
        </Rise>
      )}
      <div className="mt-[10cqw] flex h-[38cqh] items-end gap-[4cqw]">
        {[
          { key: before, count: data.prev_count },
          { key: period.key, count: data.count },
        ].map((bar, i) => (
          <div key={bar.key} className="flex h-full flex-1 flex-col justify-end">
            <span className={`${bigText} text-[11cqw]`}>
              {format.number(bar.count)}
            </span>
            <span
              aria-hidden
              className={`mt-[2cqw] block origin-bottom animate-grow bg-current ${i ? "" : "opacity-45"}`}
              style={{
                height: `${Math.max((bar.count / max) * 68, 1)}%`,
                ...delay(0.3 + i * 0.2),
              }}
            />
            <span className="mt-[2cqw] text-[4.5cqw] font-semibold">
              {capitalize(name(bar.key))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
