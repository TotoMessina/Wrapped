"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";
import { addComment } from "@/actions/social";
import { COMMENT_MAX } from "@/lib/validation";
import { buttonClass, controlClass, FormError } from "./ui";

export function CommentForm({ reviewId }: { reviewId: string }) {
  const t = useTranslations("comments");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    startTransition(async () => {
      const result = await addComment(reviewId, body);
      setError(result.error);
      if (!result.error) setBody("");
    });
  }

  return (
    <form method="post" onSubmit={submit} className="space-y-3">
      <label htmlFor="comment" className="sr-only">
        {t("label")}
      </label>
      <textarea
        id="comment"
        rows={2}
        maxLength={COMMENT_MAX}
        placeholder={t("label")}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        className={`${controlClass} py-3 placeholder:text-muted`}
      />
      <FormError>{error && tErrors(error)}</FormError>
      <button
        disabled={pending || !body.trim()}
        className={buttonClass.primary}
      >
        {pending ? tCommon("pending") : t("send")}
      </button>
    </form>
  );
}
