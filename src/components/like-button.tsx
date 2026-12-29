"use client";

import { Heart, MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState, useTransition } from "react";
import { setLike } from "@/actions/social";

const itemClass =
  "inline-flex min-h-11 items-center gap-2 font-semibold hover:opacity-70";

/** Me gusta y acceso a los comentarios. */
export function ReviewActions({
  reviewId,
  liked: initialLiked,
  likes,
  comments,
  signedIn,
  commentsHref,
}: {
  reviewId: string;
  liked: boolean;
  likes: number;
  comments: number;
  signedIn: boolean;
  commentsHref: string;
}) {
  const t = useTranslations("feed");
  const [liked, setLiked] = useState(initialLiked);
  const [pending, startTransition] = useTransition();
  const count = likes + Number(liked) - Number(initialLiked);

  function toggle() {
    if (pending) return;
    const next = !liked;
    setLiked(next);
    startTransition(async () => {
      const failed = await setLike(reviewId, next).then(
        (result) => Boolean(result.error),
        () => true,
      );
      if (failed) setLiked(!next);
    });
  }

  const label = count ? t("likes", { count }) : t("like");
  return (
    <div className="flex gap-6">
      {signedIn ? (
        <button
          type="button"
          aria-pressed={liked}
          aria-label={`${t(liked ? "unlike" : "like")}, ${t("likes", { count })}`}
          onClick={toggle}
          className={itemClass}
        >
          <Heart
            aria-hidden
            className={`size-6 ${liked ? "fill-tomato text-tomato" : ""}`}
          />
          {label}
        </button>
      ) : (
        <Link href="/ingresar" title={t("likeLogin")} className={itemClass}>
          <Heart aria-hidden className="size-6" />
          {label}
        </Link>
      )}
      <Link href={commentsHref} className={itemClass}>
        <MessageCircle aria-hidden className="size-6" />
        {t("comments", { count: comments })}
      </Link>
    </div>
  );
}
