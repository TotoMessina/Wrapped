"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { STAR_PATH } from "@/lib/star";

const STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

/** Dibuja 5 estrellas con el color del texto; admite medias. */
function StarRow({ rating, className }: { rating: number; className: string }) {
  const row = (extra: string) => (
    <span className={`flex ${extra}`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className={`shrink-0 ${className}`}>
          <path d={STAR_PATH} fill="currentColor" />
        </svg>
      ))}
    </span>
  );
  return (
    <span aria-hidden className="relative inline-flex">
      {row("opacity-25")}
      <span
        className="absolute inset-y-0 left-0 overflow-hidden"
        style={{ width: `${rating * 20}%` }}
      >
        {row("w-max")}
      </span>
    </span>
  );
}

export function Stars({
  rating,
  className = "size-4",
}: {
  rating: number;
  className?: string;
}) {
  const t = useTranslations("common");
  const label = new Intl.NumberFormat(useLocale()).format(
    Math.round(rating * 10) / 10,
  );
  return (
    <span className="inline-flex align-middle">
      <span className="sr-only">{t("stars", { rating: label })}</span>
      <StarRow rating={rating} className={className} />
    </span>
  );
}

/** Diez opciones (media estrella cada una), también con las flechas. */
export function RatingInput({ defaultValue }: { defaultValue?: number }) {
  const t = useTranslations("common");
  const tReview = useTranslations("review");
  const format = new Intl.NumberFormat(useLocale());
  const [value, setValue] = useState(defaultValue ?? 0);
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{tReview("rating")}</legend>
      <div className="flex items-center gap-4">
        <div className="relative inline-flex rounded-lg has-focus-visible:outline-3 has-focus-visible:outline-blue">
          <StarRow rating={value} className="size-12 p-0.5" />
          <div className="absolute inset-0 flex">
            {STEPS.map((step) => (
              <label key={step} className="relative flex-1 cursor-pointer">
                <input
                  type="radio"
                  name="rating"
                  value={step}
                  checked={value === step}
                  onChange={() => setValue(step)}
                  aria-label={t("stars", { rating: format.format(step) })}
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                />
              </label>
            ))}
          </div>
        </div>
        <span
          aria-hidden
          className="font-display text-3xl font-extrabold tabular-nums"
        >
          {value ? format.format(value) : ""}
        </span>
      </div>
    </fieldset>
  );
}
