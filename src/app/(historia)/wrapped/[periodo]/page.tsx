import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { WrappedStory } from "@/components/wrapped-story";
import { today } from "@/lib/dates";
import { isOpen, parsePeriod } from "@/lib/periods";
import { getCurrentProfile } from "@/lib/profile";
import { getCategory } from "@/lib/reviews";
import { getWrapped } from "@/lib/wrapped";

type Props = PageProps<"/wrapped/[periodo]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const period = parsePeriod((await params).periodo);
  if (!period) return {};
  const t = await getTranslations("wrapped");
  const format = await getFormatter();
  return {
    title: t("storyTitle", {
      period:
        period.type === "year"
          ? period.key
          : format.dateTime(new Date(`${period.start}T00:00:00Z`), {
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            }),
    }),
  };
}

export default async function StoryPage({ params, searchParams }: Props) {
  const period = parsePeriod((await params).periodo);
  if (!period) notFound();
  const profile = await getCurrentProfile();
  if (!profile) redirect("/ingresar?volver=/wrapped");
  const { categoria } = await searchParams;
  const category = categoria ? await getCategory(String(categoria)) : null;
  if (categoria && !category) notFound();
  const closeHref = category
    ? `/wrapped?categoria=${category.id}`
    : "/wrapped";
  if (!isOpen(period, today())) redirect(closeHref);
  const data = await getWrapped(period, category?.id);
  if (!data.count) redirect(closeHref);
  return (
    <WrappedStory
      data={data}
      period={period}
      username={profile.username}
      category={category ? { name: category.name, color: category.color } : undefined}
      closeHref={closeHref}
    />
  );
}
