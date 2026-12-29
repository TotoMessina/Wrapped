import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { buttonClass, EmptyState } from "@/components/ui";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <EmptyState title={t("title")} text={t("text")}>
      <Link href="/" className={buttonClass.primary}>
        {t("back")}
      </Link>
    </EmptyState>
  );
}
