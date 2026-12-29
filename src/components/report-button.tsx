"use client";

import { useTranslations } from "next-intl";
import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { sendReport } from "@/actions/social";
import type { ReportTarget } from "@/lib/supabase/types";
import { REPORT_NOTE_MAX, REPORT_REASONS } from "@/lib/validation";
import { buttonClass, controlClass, FormError } from "./ui";

export function ReportButton({
  type,
  id,
  className = buttonClass.secondary,
}: {
  type: ReportTarget;
  id: string;
  className?: string;
}) {
  const t = useTranslations("report");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const noteId = useId();
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await sendReport(type, id, form);
      setError(result.error);
      if (!result.error) {
        setSent(true);
        dialog.current?.close();
      }
    });
  }

  if (sent)
    return (
      <p role="status" className="self-center text-muted">
        {t("sent")}
      </p>
    );
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => dialog.current?.showModal()}
      >
        {t("open")}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-paper p-6 text-text backdrop:bg-ink/60"
      >
        <form method="post" onSubmit={submit} className="space-y-5">
          <div>
            <h2 id={titleId} className="font-display text-2xl font-bold">
              {t("title")}
            </h2>
            <p className="mt-1 text-muted">{t("text")}</p>
          </div>
          <div className="divide-y divide-line">
            {REPORT_REASONS.map((reason) => (
              <label
                key={reason}
                className="flex min-h-11 cursor-pointer items-center gap-3"
              >
                <input
                  type="radio"
                  name="reason"
                  value={reason}
                  className="size-4 accent-text"
                />
                {t(reason)}
              </label>
            ))}
          </div>
          <div>
            <label htmlFor={noteId} className="mb-1.5 block font-semibold">
              {t("note")}
            </label>
            <textarea
              id={noteId}
              name="note"
              rows={3}
              maxLength={REPORT_NOTE_MAX}
              className={`${controlClass} py-3`}
            />
          </div>
          <FormError>{error && tErrors(error)}</FormError>
          <div className="flex flex-wrap gap-3">
            <button disabled={pending} className={buttonClass.primary}>
              {pending ? tCommon("pending") : t("send")}
            </button>
            <button
              type="button"
              className={buttonClass.secondary}
              onClick={() => dialog.current?.close()}
            >
              {tCommon("cancel")}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
