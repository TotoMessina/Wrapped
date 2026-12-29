"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { colorClass } from "@/config/categories";
import { Stars } from "./stars";

/** Fotos con título y estrellas, o tarjeta de color si no hay fotos. */
export function ReviewMedia({
  title,
  rating,
  color,
  images,
  href,
}: {
  title: string;
  rating: number;
  color: string;
  images: string[];
  /** En el muro el título lleva a la reseña; en su página es el h1. */
  href?: string;
}) {
  const t = useTranslations("review");
  const Heading = href ? "h2" : "h1";
  const content = href ? (
    <Link href={href} className="hover:underline">
      {title}
    </Link>
  ) : (
    title
  );
  if (!images.length)
    return (
      <div
        className={`flex min-h-72 flex-col justify-end p-5 ${colorClass(color)}`}
      >
        <Heading className="font-display text-4xl leading-none font-extrabold tracking-tight [overflow-wrap:anywhere] sm:text-5xl">
          {content}
        </Heading>
        <div className="mt-4">
          <Stars rating={rating} className="size-9" />
        </div>
      </div>
    );
  return (
    <>
      <ul className="flex snap-x snap-mandatory overflow-x-auto">
        {images.map((src, i) => (
          <li key={src} className="w-full shrink-0 snap-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- link temporal */}
            <img
              src={src}
              alt={t("photoAlt", { n: i + 1, title })}
              loading={href ? "lazy" : undefined}
              className="aspect-square w-full bg-surface object-contain"
            />
          </li>
        ))}
      </ul>
      <div className="px-5 pt-4 md:px-0">
        <Heading className="font-display text-3xl leading-tight font-extrabold tracking-tight [overflow-wrap:anywhere]">
          {content}
        </Heading>
        <div className="mt-2">
          <Stars rating={rating} className="size-7" />
        </div>
      </div>
    </>
  );
}
