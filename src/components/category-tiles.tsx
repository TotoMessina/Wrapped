import { Globe, Lock, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import {
  COLOR_CLASS,
  colorClass,
  SUGGESTED_CATEGORIES,
  SUGGESTED_COLOR,
} from "@/config/categories";
import type { CategoryCard, Visibility } from "@/lib/supabase/types";

const gridClass = "grid grid-cols-2 gap-1 sm:grid-cols-4";
const tileClass =
  "flex h-full flex-col justify-end p-3 font-display leading-none font-bold";

/** Mosaico de categorías sugeridas. Con `link`, cada una abre su creación. */
export function SuggestedTiles({ link }: { link?: boolean }) {
  const t = useTranslations("categories");
  return (
    <ul className={gridClass}>
      {SUGGESTED_CATEGORIES.map((key) => {
        const className = `${tileClass} text-lg ${COLOR_CLASS[SUGGESTED_COLOR[key]]}`;
        return (
          <li key={key} className="aspect-[2/1] sm:aspect-square">
            {link ? (
              <Link
                href={`/c/nueva?tema=${key}`}
                className={`${className} transition-opacity hover:opacity-85`}
              >
                {t(key)}
              </Link>
            ) : (
              <span className={className}>{t(key)}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const ICONS = { private: Lock, friends: Users, public: Globe };

export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  const t = useTranslations("visibility");
  const Icon = ICONS[visibility];
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon aria-hidden className="size-4 shrink-0" />
      {t(visibility)}
    </span>
  );
}

/** Mosaico de categorías reales. */
export function CategoryGrid({
  categories,
  href,
  byline,
  ownerId,
}: {
  categories: CategoryCard[];
  href: (id: string) => string;
  /** Muestra de quién es en lugar de quién puede verla. */
  byline?: boolean;
  /** En un perfil: aclara de quién son las categorías de otras personas. */
  ownerId?: string;
}) {
  const t = useTranslations("common");
  return (
    <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3">
      {categories.map((category) => (
        <li key={category.id} className="aspect-square">
          <Link
            href={href(category.id)}
            className={`${tileClass} transition-opacity hover:opacity-85 ${colorClass(category.color)}`}
          >
            <span className="mb-auto font-sans text-sm font-medium">
              {byline || (ownerId && ownerId !== category.owner_id) ? (
                `@${category.username}`
              ) : (
                <VisibilityBadge visibility={category.visibility} />
              )}
            </span>
            <span className="line-clamp-3 text-xl [overflow-wrap:anywhere] sm:text-2xl">
              {category.name}
            </span>
            <span className="mt-2 font-sans text-sm font-medium">
              {t("reviews", { count: category.review_count })}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
