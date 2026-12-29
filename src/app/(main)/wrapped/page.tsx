import { Play } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import Link from "next/link";
import { buttonClass, EmptyState, PageTitle } from "@/components/ui";
import { COLORS, COLOR_CLASS } from "@/config/categories";
import { today } from "@/lib/dates";
import { countYears, isOpen, parsePeriod } from "@/lib/periods";
import { getCurrentProfile } from "@/lib/profile";
import { getCategoriesOf } from "@/lib/reviews";
import { getWrappedMonths } from "@/lib/wrapped";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("wrapped"))("title") };
}

const capitalize = (text: string) =>
  text.charAt(0).toLocaleUpperCase() + text.slice(1);

export default async function WrappedPage({
  searchParams,
}: PageProps<"/wrapped">) {
  const t = await getTranslations("wrapped");
  const tNav = await getTranslations("nav");
  const tCommon = await getTranslations("common");
  const format = await getFormatter();
  const profile = await getCurrentProfile();
  if (!profile)
    return (
      <EmptyState title={t("signedOutTitle")} text={t("signedOutText")}>
        <Link href="/ingresar?volver=/wrapped" className={buttonClass.primary}>
          {tNav("login")}
        </Link>
      </EmptyState>
    );

  const { categoria } = await searchParams;
  const categories = await getCategoriesOf(profile.id);
  const category = categories.find(({ id }) => id === categoria);
  const counts = await getWrappedMonths(category?.id);
  const now = today();
  const date = (key: string) =>
    new Date(`${parsePeriod(key)!.start}T00:00:00Z`);
  const monthName = (key: string) =>
    capitalize(
      format.dateTime(date(key), { month: "long", timeZone: "UTC" }),
    );
  const open = (key: string) => isOpen(parsePeriod(key)!, now);

  const months = counts.filter(({ month }) => open(month));
  const allYears = countYears(counts);
  const years = allYears.filter(({ year }) => open(year));
  const groups = Map.groupBy(months, ({ month }) => month.slice(0, 4));
  const href = (key: string) =>
    `/wrapped/${key}${category ? `?categoria=${category.id}` : ""}`;

  const month = now.slice(0, 7);
  const year = now.slice(0, 4);
  const coming = [
    {
      key: month,
      name: monthName(month),
      count: counts.find((item) => item.month === month)?.count ?? 0,
    },
    {
      key: year,
      name: year,
      count: allYears.find((item) => item.year === year)?.count ?? 0,
    },
  ].map((item) => ({
    ...item,
    opens: format.dateTime(
      new Date(`${parsePeriod(item.key)!.end}T00:00:00Z`),
      { day: "numeric", month: "long", timeZone: "UTC" },
    ),
  }));

  const chip = (active: boolean) =>
    `inline-flex min-h-11 max-w-60 items-center rounded-full px-4 font-semibold whitespace-nowrap ${active ? "bg-text text-paper" : "bg-surface"}`;
  const tile = (key: string, color: string, name: string, count: number) => (
    <Link
      href={href(key)}
      className={`flex h-full flex-col justify-end p-4 transition-opacity hover:opacity-85 ${color}`}
    >
      <Play aria-hidden className="mb-auto size-6 fill-current" />
      <span className="font-display text-2xl leading-none font-extrabold tracking-tight sm:text-3xl">
        {name}
      </span>
      <span className="mt-2 text-sm font-medium">
        {tCommon("reviews", { count })}
      </span>
    </Link>
  );

  return (
    <div className="py-6 md:py-0">
      <div className="px-5 md:px-0">
        <PageTitle>{t("title")}</PageTitle>
      </div>
      {categories.length > 0 && (
        <nav
          aria-label={t("filter")}
          className="mb-6 flex gap-2 overflow-x-auto px-5 pb-2 md:flex-wrap md:px-0"
        >
          <Link
            href="/wrapped"
            aria-current={category ? undefined : "page"}
            className={chip(!category)}
          >
            {t("all")}
          </Link>
          {categories.map(({ id, name }) => (
            <Link
              key={id}
              href={`/wrapped?categoria=${id}`}
              aria-current={id === category?.id ? "page" : undefined}
              className={chip(id === category?.id)}
            >
              <span className="truncate">{name}</span>
            </Link>
          ))}
        </nav>
      )}

      <section className="px-5 md:px-0">
        <h2 className="font-display text-xl font-bold">{t("comingTitle")}</h2>
        <ul className="mt-2 divide-y divide-line border-y border-line">
          {coming.map(({ key, name, count, opens }) => (
            <li key={key} className="flex justify-between gap-4 py-3">
              <span>
                <span className="block font-semibold">{name}</span>
                <span className="text-muted">
                  {t("opens", { date: opens })}
                </span>
              </span>
              <span className="self-center text-right">
                {tCommon("reviews", { count })}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {!months.length && !years.length && (
        <EmptyState title={t("emptyTitle")} text={t("emptyText")} />
      )}
      {years.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 px-5 font-display text-xl font-bold md:px-0">
            {t("years")}
          </h2>
          <ul className="grid grid-cols-2 gap-1">
            {years.map(({ year, count }) => (
              <li key={year} className="aspect-[4/3] sm:aspect-[2/1]">
                {tile(year, "bg-ink text-white dark:bg-surface", year, count)}
              </li>
            ))}
          </ul>
        </section>
      )}
      {[...groups].map(([year, items]) => (
        <section key={year} className="mt-8">
          <h2 className="mb-3 px-5 font-display text-xl font-bold md:px-0">
            {t("monthsOf", { year })}
          </h2>
          <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3">
            {items.map(({ month, count }) => (
              <li key={month} className="aspect-square">
                {tile(
                  month,
                  COLOR_CLASS[COLORS[Number(month.slice(5)) % COLORS.length]],
                  monthName(month),
                  count,
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
