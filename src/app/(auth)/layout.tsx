import { getTranslations } from "next-intl/server";
import Link from "next/link";
import {
  COLOR_CLASS,
  SUGGESTED_CATEGORIES,
  SUGGESTED_COLOR,
} from "@/config/categories";
import { APP_NAME } from "@/config/site";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const t = await getTranslations("auth");
  const tc = await getTranslations("categories");
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2">
      <div aria-hidden className="flex h-3 lg:h-auto lg:flex-col">
        {SUGGESTED_CATEGORIES.map((key) => (
          <div
            key={key}
            className={`flex flex-1 items-center overflow-hidden lg:px-10 ${COLOR_CLASS[SUGGESTED_COLOR[key]]}`}
          >
            <span className="hidden font-display text-[min(4vw,9vh)] leading-none font-extrabold tracking-tight lg:block">
              {tc(key)}
            </span>
          </div>
        ))}
      </div>
      <div className="mx-auto flex w-full max-w-md flex-col px-5 py-8 lg:justify-center">
        <div className="mb-10 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="font-display text-2xl font-extrabold tracking-tight"
          >
            {APP_NAME}
          </Link>
          <Link href="/" className="text-muted underline underline-offset-4">
            {t("browse")}
          </Link>
        </div>
        <main>{children}</main>
      </div>
    </div>
  );
}
