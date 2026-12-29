"use client";

import { Download, Pause, Play, Share2, X } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { COLOR_CLASS, COLORS, type Color } from "@/config/categories";
import type { Period } from "@/lib/periods";
import type { WrappedData } from "@/lib/supabase/types";
import { drawWrapped } from "@/lib/wrapped-image";
import {
  ActivitySlide,
  AverageSlide,
  capitalize,
  CategorySlide,
  CompareSlide,
  CountSlide,
  CoverSlide,
  FavoriteSlide,
  TopSlide,
  usePeriodName,
  WorstSlide,
} from "./wrapped-slides";

/** A partir de este tiempo, mantener apretado es pausar y no avanzar. */
const HOLD_MS = 300;

type Props = {
  data: WrappedData;
  period: Period;
  username: string;
  category?: { name: string; color: string };
  closeHref: string;
};

type Slide = { id: string; color: string; content: ReactNode };

function useSlides({ data, period, username, category }: Props): Slide[] {
  const props = { data, period };
  const top = data.categories[0].color as Color;
  // El color de la categoría principal queda para su historia.
  const main = COLORS.includes(top) ? top : "violet";
  const palette = (
    ["yellow", "blue", "pink", "orange", "green", "violet", "lime"] as const
  ).filter((color) => color !== main);
  const next = () => COLOR_CLASS[palette.shift()!];
  const ink = "bg-ink text-white";

  const slides: Slide[] = [
    {
      id: "cover",
      color: category ? COLOR_CLASS[main] : next(),
      content: (
        <CoverSlide
          period={period}
          username={username}
          category={category?.name}
        />
      ),
    },
    { id: "count", color: ink, content: <CountSlide {...props} /> },
  ];
  if (!category)
    slides.push({
      id: "category",
      color: COLOR_CLASS[main],
      content: <CategorySlide {...props} />,
    });
  if (data.count > 1)
    slides.push(
      { id: "activity", color: next(), content: <ActivitySlide {...props} /> },
      { id: "average", color: next(), content: <AverageSlide {...props} /> },
    );
  // Si todo tiene el mismo puntaje no hay un peor.
  if (data.worst && data.worst.rating < data.top[0].rating)
    slides.push({
      id: "worst",
      color: ink,
      content: <WorstSlide {...props} />,
    });
  slides.push({
    id: "favorite",
    color: next(),
    content: <FavoriteSlide {...props} />,
  });
  if (data.top.length > 1)
    slides.push({
      id: "top",
      color: next(),
      content: <TopSlide {...props} />,
    });
  slides.push({
    id: "compare",
    color: next(),
    content: <CompareSlide {...props} />,
  });
  return slides;
}

type Image = { url: string; file: File; canShare: boolean };

function useImage({ data, period, username, category }: Props) {
  const t = useTranslations("wrapped");
  const format = useFormatter();
  const name = usePeriodName();
  const [image, setImage] = useState<Image | "error">();
  const content = {
    title: capitalize(name(period.key, true)),
    subtitle: category ? `@${username} · ${category.name}` : `@${username}`,
    stats: [
      {
        value: format.number(data.count),
        label: t("imageCount", { count: data.count }),
      },
      {
        value: format.number(data.average!, { maximumFractionDigits: 1 }),
        label: t("imageAverage"),
      },
    ],
    listTitle: t(data.top.length > 1 ? "imageTop" : "imageFavorite"),
    list: data.top.map((review) => ({
      title: review.title,
      rating: format.number(review.rating),
    })),
    tiles: data.tiles,
    single: data.categories.length === 1,
  };
  const serialized = JSON.stringify(content);

  useEffect(() => {
    let url: string | undefined;
    let cancelled = false;
    drawWrapped(JSON.parse(serialized))
      .then((blob) => {
        if (cancelled) return;
        const file = new File([blob], `wrapped-${period.key}.png`, {
          type: "image/png",
        });
        url = URL.createObjectURL(blob);
        setImage({
          url,
          file,
          canShare: Boolean(navigator.canShare?.({ files: [file] })),
        });
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) setImage("error");
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [serialized, period.key]);
  return image;
}

function ShareSlide({ image }: { image: Image | "error" | undefined }) {
  const t = useTranslations("wrapped");
  const tCommon = useTranslations("common");
  const button =
    "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition-opacity hover:opacity-85";
  const ready = typeof image === "object" ? image : null;
  return (
    <div className="flex h-full flex-col items-center justify-end gap-4">
      <h2 className="sr-only">{t("shareTitle")}</h2>
      <div className="flex min-h-0 w-full flex-1 items-center justify-center">
        {ready ? (
          // eslint-disable-next-line @next/next/no-img-element -- creada acá
          <img
            src={ready.url}
            alt={t("imageAlt")}
            className="max-h-full max-w-full animate-rise border border-white/25"
          />
        ) : (
          <p role="status" className="text-center font-semibold">
            {image === "error" ? t("imageError") : tCommon("pending")}
          </p>
        )}
      </div>
      {ready && (
        <>
          <p className="text-center text-sm text-white/75 text-pretty">
            {t("shareHint")}
          </p>
          <div className="flex w-full gap-3">
            {ready.canShare && (
              <button
                type="button"
                className={`${button} bg-yellow text-ink`}
                onClick={() =>
                  // Cancelar también rechaza la promesa: no es un error.
                  navigator.share({ files: [ready.file] }).catch(() => {})
                }
              >
                <Share2 aria-hidden className="size-5" />
                {t("share")}
              </button>
            )}
            <a
              href={ready.url}
              download={ready.file.name}
              className={`${button} ${ready.canShare ? "bg-white/15 text-white" : "bg-yellow text-ink"}`}
            >
              <Download aria-hidden className="size-5" />
              {t("download")}
            </a>
          </div>
        </>
      )}
    </div>
  );
}

export function WrappedStory(props: Props) {
  const t = useTranslations("wrapped");
  const router = useRouter();
  const image = useImage(props);
  const slides: Slide[] = [
    ...useSlides(props),
    {
      id: "share",
      color: "bg-ink text-white",
      content: <ShareSlide image={image} />,
    },
  ];
  const last = slides.length - 1;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const pressedAt = useRef(0);
  const { closeHref } = props;

  const go = (step: number) =>
    setIndex((current) => Math.min(Math.max(current + step, 0), last));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowRight")
        setIndex((current) => Math.min(current + 1, last));
      else if (event.key === "ArrowLeft")
        setIndex((current) => Math.max(current - 1, 0));
      else if (event.key === "Escape") router.push(closeHref);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last, closeHref, router]);

  const hold = {
    onPointerDown: () => {
      pressedAt.current = performance.now();
      setHeld(true);
    },
    onPointerUp: () => setHeld(false),
    onPointerLeave: () => setHeld(false),
    onPointerCancel: () => setHeld(false),
    onContextMenu: (event: { preventDefault: () => void }) =>
      event.preventDefault(),
  };
  // Con el teclado no hay toque previo: detail es 0 y siempre avanza.
  const tap = (step: number) => (event: { detail: number }) => {
    if (event.detail && performance.now() - pressedAt.current > HOLD_MS) return;
    go(step);
  };

  const slide = slides[index];
  const stopped = paused || held;
  const iconButton = "flex size-11 items-center justify-center rounded-full";
  return (
    <main className="fixed inset-0 grid place-items-center bg-black">
      <div
        className={`relative h-dvh w-full touch-manipulation overflow-hidden select-none [container-type:size] sm:aspect-[9/16] sm:h-[min(100dvh,60rem)] sm:w-auto ${slide.color}`}
      >
        <section
          key={slide.id}
          aria-live="polite"
          className="absolute inset-0 px-[7cqw] pt-[calc(4.75rem+env(safe-area-inset-top))] pb-[calc(2rem+env(safe-area-inset-bottom))]"
        >
          {slide.content}
        </section>

        {index > 0 && (
          <button
            type="button"
            aria-label={t("previous")}
            onClick={tap(-1)}
            {...hold}
            className={`absolute left-0 z-10 w-1/3 -outline-offset-4 ${index === last ? "top-16 h-1/2" : "inset-y-0"}`}
          />
        )}
        {index < last && (
          <button
            type="button"
            aria-label={t("next")}
            onClick={tap(1)}
            {...hold}
            className={`absolute inset-y-0 right-0 z-10 -outline-offset-4 ${index ? "w-2/3" : "w-full"}`}
          />
        )}

        <div
          className={`absolute inset-x-0 top-0 z-20 px-3 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-1 ${slide.color} ${slide.id === "count" || (slide.id === "favorite" && props.data.top[0].photo) ? "" : "bg-transparent!"}`}
        >
          <div aria-hidden className="flex gap-1">
            {slides.map(({ id }, i) => (
              <span
                key={id}
                className="h-1 flex-1 overflow-hidden rounded-full bg-current/30"
              >
                {i <= index && (
                  <span
                    onAnimationEnd={() => go(1)}
                    style={{ animationPlayState: stopped ? "paused" : "running" }}
                    className={`block h-full origin-left bg-current ${i === index && i < last ? "animate-story" : ""}`}
                  />
                )}
              </span>
            ))}
          </div>
          <div className="flex items-center justify-end">
            <span className="sr-only">
              {t("position", { n: index + 1, total: slides.length })}
            </span>
            {index < last && (
              <button
                type="button"
                aria-label={t(paused ? "play" : "pause")}
                onClick={() => setPaused(!paused)}
                className={`${iconButton} motion-reduce:hidden`}
              >
                {paused ? (
                  <Play aria-hidden className="size-6" />
                ) : (
                  <Pause aria-hidden className="size-6" />
                )}
              </button>
            )}
            <Link
              href={closeHref}
              aria-label={t("close")}
              className={iconButton}
            >
              <X aria-hidden className="size-7" />
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
