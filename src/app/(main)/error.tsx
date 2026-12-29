"use client";

import { useTranslations } from "next-intl";
import { buttonClass, EmptyState } from "@/components/ui";

export default function ErrorPage({ retry }: { retry: () => void }) {
  const t = useTranslations("crash");
  return (
    <EmptyState title={t("title")} text={t("text")}>
      <button
        type="button"
        onClick={() => retry()}
        className={buttonClass.primary}
      >
        {t("retry")}
      </button>
    </EmptyState>
  );
}
