"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { loadFeed } from "@/actions/social";
import type { FeedItem, FeedPage } from "@/lib/social";
import { Avatar } from "./avatar";
import { ReviewActions } from "./like-button";
import { ReviewMedia } from "./review-media";
import { buttonClass } from "./ui";

function Post({ item, signedIn }: { item: FeedItem; signedIn: boolean }) {
  const t = useTranslations("feed");
  const href = `/r/${item.id}`;
  return (
    <article>
      <div className="flex items-center gap-3 px-5 py-3 md:px-0">
        <Avatar
          username={item.username}
          src={item.avatar}
          className="size-10 text-lg"
        />
        <div className="min-w-0 leading-tight">
          <Link href={`/u/${item.username}`} className="font-semibold">
            {item.username}
          </Link>
          <p className="text-sm text-muted">
            <Link
              href={`/c/${item.categoryId}`}
              className="underline underline-offset-2 [overflow-wrap:anywhere]"
            >
              {item.categoryName}
            </Link>{" "}
            · {item.when}
          </p>
        </div>
      </div>
      <ReviewMedia
        title={item.title}
        rating={item.rating}
        color={item.color}
        images={item.images}
        href={href}
      />
      <div className="px-5 pt-2 pb-8 md:px-0">
        {item.body && (
          <p className="line-clamp-3 whitespace-pre-line [overflow-wrap:anywhere]">
            {item.body}
          </p>
        )}
        {item.body.length > 140 && (
          <Link href={href} className="text-muted underline underline-offset-4">
            {t("readMore")}
          </Link>
        )}
        <ReviewActions
          reviewId={item.id}
          liked={item.liked}
          likes={item.likes}
          comments={item.comments}
          signedIn={signedIn}
          commentsHref={`${href}#comentarios`}
        />
      </div>
    </article>
  );
}

export function Feed({
  initial,
  signedIn,
}: {
  initial: FeedPage;
  signedIn: boolean;
}) {
  const t = useTranslations("feed");
  const [items, setItems] = useState(initial.items);
  const [next, setNext] = useState(initial.next);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const moreRef = useRef<HTMLButtonElement>(null);

  function more() {
    if (!next || pending) return;
    setFailed(false);
    startTransition(async () => {
      try {
        const page = await loadFeed(next);
        // Algo pudo cambiar de fase mientras tanto (por ejemplo, al seguir).
        setItems((list) => {
          const seen = new Set(list.map((item) => item.id));
          return [...list, ...page.items.filter((item) => !seen.has(item.id))];
        });
        setNext(page.next);
      } catch {
        setFailed(true);
      }
    });
  }

  // Carga sola al acercarse al final; el botón queda para teclado y errores.
  useEffect(() => {
    const button = moreRef.current;
    if (!button || failed) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && button.click(),
      { rootMargin: "600px" },
    );
    observer.observe(button);
    return () => observer.disconnect();
  }, [items, next, failed]);

  return (
    <div className="mx-auto max-w-xl">
      {items.map((item, i) => {
        const previous = items[i - 1]?.phase;
        const startsPhase = item.phase !== previous;
        return (
          <div key={item.id}>
            {startsPhase && previous === "following" && (
              <div className="mb-2 border-y border-line px-5 py-8 text-center">
                <Check
                  aria-hidden
                  strokeWidth={3}
                  className="mx-auto size-10 rounded-full bg-green p-2 text-ink"
                />
                <p className="mt-3 font-display text-2xl font-bold">
                  {t("caughtUp")}
                </p>
                <p className="text-muted">{t("caughtUpText")}</p>
              </div>
            )}
            {startsPhase && item.phase !== "following" && (
              <p className="px-5 pt-4 pb-1 font-display text-xl font-bold md:px-0">
                {t(signedIn ? item.phase : "latest")}
              </p>
            )}
            <Post item={item} signedIn={signedIn} />
          </div>
        );
      })}
      <div className="px-5 pb-8 text-center">
        {next ? (
          <button
            ref={moreRef}
            type="button"
            disabled={pending}
            onClick={more}
            className={buttonClass.secondary}
          >
            {t("more")}
          </button>
        ) : (
          <p className="text-muted">{t("end")}</p>
        )}
      </div>
    </div>
  );
}
