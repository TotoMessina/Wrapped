"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import type { FormResult } from "@/actions/categories";
import { buttonClass, FormError } from "./ui";

export function DeleteButton({
  label,
  question,
  confirmLabel,
  action,
  className = buttonClass.danger,
}: {
  label: string;
  question: string;
  confirmLabel: string;
  className?: string;
  /** Redirige si sale bien; si no, devuelve la clave del error. */
  action: () => Promise<FormResult | void>;
}) {
  const t = useTranslations("common");
  const tErrors = useTranslations("errors");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  if (!asking)
    return (
      <button
        type="button"
        className={className}
        onClick={() => setAsking(true)}
      >
        {label}
      </button>
    );
  return (
    <div className="space-y-4">
      <p role="status" className="font-semibold">
        {question}
      </p>
      <FormError>{error && tErrors(error)}</FormError>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          autoFocus
          disabled={pending}
          className={buttonClass.secondary}
          onClick={() => setAsking(false)}
        >
          {t("cancel")}
        </button>
        <button
          type="button"
          disabled={pending}
          className={buttonClass.danger}
          onClick={() =>
            startTransition(async () => {
              const result = await action();
              if (result?.error) setError(result.error);
              else setAsking(false);
            })
          }
        >
          {pending ? t("pending") : confirmLabel}
        </button>
      </div>
    </div>
  );
}
