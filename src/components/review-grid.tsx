import { useFormatter } from "next-intl";
import Link from "next/link";
import { colorClass } from "@/config/categories";
import type { ReviewCard } from "@/lib/supabase/types";
import { Stars } from "./stars";

/** Grilla tipo Instagram: foto, o tarjeta de color cuando no hay. */
export function ReviewGrid({
  reviews,
  images,
  base = "/r",
  showAuthor,
}: {
  reviews: ReviewCard[];
  images: Record<string, string>;
  /** Dirección de cada reseña, sin el id. */
  base?: string;
  showAuthor?: boolean;
}) {
  const format = useFormatter();
  return (
    <ul className="grid grid-cols-2 gap-x-1 gap-y-5 sm:grid-cols-3">
      {reviews.map((review) => {
        const src = images[review.image_paths[0]];
        return (
          <li key={review.id}>
            <Link href={`${base}/${review.id}`} className="group block">
              {src ? (
                // eslint-disable-next-line @next/next/no-img-element -- link temporal
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  className="aspect-square w-full object-cover transition-opacity group-hover:opacity-85"
                />
              ) : (
                <span
                  aria-hidden
                  className={`flex aspect-square items-end p-3 transition-opacity group-hover:opacity-85 ${colorClass(review.color)}`}
                >
                  <span className="line-clamp-4 font-display text-xl leading-tight font-bold [overflow-wrap:anywhere] sm:text-2xl">
                    {review.title}
                  </span>
                </span>
              )}
              <span className="block px-3 pt-2 md:px-0">
                <span
                  className={
                    src
                      ? "line-clamp-2 leading-snug font-semibold [overflow-wrap:anywhere]"
                      : "sr-only"
                  }
                >
                  {review.title}
                </span>
                <Stars rating={review.rating} />
                {showAuthor && (
                  <span className="block truncate text-sm font-semibold">
                    @{review.username}
                  </span>
                )}
                <span className="block text-sm text-muted">
                  {format.dateTime(new Date(`${review.reviewed_on}T00:00:00Z`), {
                    dateStyle: "medium",
                    timeZone: "UTC",
                  })}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
