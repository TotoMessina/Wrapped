import { getFormatter, getTranslations } from "next-intl/server";
import Link from "next/link";
import { colorClass } from "@/config/categories";
import type { CategoryCard, MemberCard } from "@/lib/supabase/types";
import { VisibilityBadge } from "./category-tiles";

export async function CategoryHeader({
  category,
  members,
}: {
  category: CategoryCard;
  members: MemberCard[];
}) {
  const t = await getTranslations("common");
  const tShare = await getTranslations("share");
  const format = await getFormatter();
  const accepted = members.filter((member) => member.status === "accepted");
  return (
    <header className={`px-5 pt-16 pb-5 md:px-6 ${colorClass(category.color)}`}>
      <h1 className="font-display text-4xl leading-none font-extrabold tracking-tight [overflow-wrap:anywhere] sm:text-6xl">
        {category.name}
      </h1>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-medium">
        <Link
          href={`/u/${category.username}`}
          className="underline underline-offset-4"
        >
          @{category.username}
        </Link>
        <span>{t("reviews", { count: category.review_count })}</span>
        {category.average !== null && (
          <span>
            {t("average", {
              rating: format.number(category.average, {
                maximumFractionDigits: 1,
              }),
            })}
          </span>
        )}
        <VisibilityBadge visibility={category.visibility} />
      </p>
      {accepted.length > 0 && (
        <p className="mt-1 flex flex-wrap gap-x-2 font-medium">
          <span>{tShare("with")}</span>
          {accepted.map((member) => (
            <Link
              key={member.user_id}
              href={`/u/${member.username}`}
              className="underline underline-offset-4"
            >
              @{member.username}
            </Link>
          ))}
        </p>
      )}
    </header>
  );
}
