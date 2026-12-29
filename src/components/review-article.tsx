import { getFormatter } from "next-intl/server";
import Link from "next/link";
import type { ReactNode } from "react";
import { isValidValue, parseFields, parseValues } from "@/lib/fields";
import { avatarUrl } from "@/lib/profile";
import type { ReviewCard } from "@/lib/supabase/types";
import { Avatar } from "./avatar";
import { VisibilityBadge } from "./category-tiles";
import { ReviewMedia } from "./review-media";

/** Reseña completa. `children` son las acciones; `footer`, los comentarios. */
export async function ReviewArticle({
  review,
  images: signed,
  categoryHref,
  children,
  footer,
}: {
  review: ReviewCard;
  images: Record<string, string>;
  categoryHref: string;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const images = review.image_paths.flatMap((path) => signed[path] ?? []);
  const format = await getFormatter();
  const formatDate = (date: string) =>
    format.dateTime(new Date(`${date}T00:00:00Z`), {
      dateStyle: "long",
      timeZone: "UTC",
    });

  const values = parseValues(review.field_values);
  const details = parseFields(review.fields).flatMap((field) => {
    const value = values[field.id];
    if (!value || !isValidValue(field, value, value)) return [];
    const shown =
      field.type === "number"
        ? format.number(Number(value), { maximumFractionDigits: 6 })
        : field.type === "date"
          ? formatDate(value)
          : value;
    return [{ id: field.id, name: field.name, shown }];
  });

  return (
    <article className="mx-auto max-w-xl">
      <div className="flex items-center gap-3 px-5 py-3 md:px-0">
        <Avatar
          username={review.username}
          src={avatarUrl(review.avatar_path)}
          className="size-10 text-lg"
        />
        <div className="min-w-0 leading-tight">
          <Link href={`/u/${review.username}`} className="font-semibold">
            {review.username}
          </Link>
          <p className="flex flex-wrap gap-x-3 text-sm text-muted">
            <Link
              href={categoryHref}
              className="underline underline-offset-2 [overflow-wrap:anywhere]"
            >
              {review.category_name}
            </Link>
            <VisibilityBadge visibility={review.visibility} />
          </p>
        </div>
      </div>
      <ReviewMedia
        title={review.title}
        rating={review.rating}
        color={review.color}
        images={images}
      />
      <div className="space-y-5 px-5 pt-3 pb-8 md:px-0">
        <p className="text-muted">{formatDate(review.reviewed_on)}</p>
        {review.body && (
          <p className="text-lg whitespace-pre-line [overflow-wrap:anywhere]">
            {review.body}
          </p>
        )}
        {details.length > 0 && (
          <dl className="divide-y divide-line border-y border-line">
            {details.map(({ id, name, shown }) => (
              <div key={id} className="flex justify-between gap-6 py-3">
                <dt className="text-muted">{name}</dt>
                <dd className="text-right font-semibold [overflow-wrap:anywhere]">
                  {shown}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {children}
      </div>
      {footer}
    </article>
  );
}
