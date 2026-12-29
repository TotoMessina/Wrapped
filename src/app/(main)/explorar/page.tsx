import { Search } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CategoryGrid } from "@/components/category-tiles";
import { PeopleList } from "@/components/people-list";
import { buttonClass, controlClass, EmptyState } from "@/components/ui";
import { search } from "@/lib/social";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("explore"))("title") };
}

const headingClass = "px-5 pt-6 pb-2 font-display text-xl font-bold md:px-0";

export default async function ExplorePage({
  searchParams,
}: PageProps<"/explorar">) {
  const raw = (await searchParams).q;
  const q = typeof raw === "string" ? raw.trim().slice(0, 40) : "";
  const { people, categories } = await search(q);
  const t = await getTranslations("explore");
  return (
    <>
      <h1 className="sr-only">{t("title")}</h1>
      <form
        action="/explorar"
        role="search"
        className="flex gap-2 px-5 pt-5 md:px-0"
      >
        <div className="relative flex-1">
          <Search
            aria-hidden
            className="absolute top-3.5 left-3.5 size-5 text-muted"
          />
          <input
            key={q}
            type="search"
            name="q"
            defaultValue={q}
            maxLength={40}
            aria-label={t("label")}
            placeholder={t("placeholder")}
            autoCapitalize="none"
            className={`${controlClass} h-12 pl-11 placeholder:text-muted`}
          />
        </div>
        <button className={buttonClass.primary}>{t("submit")}</button>
      </form>
      {people.length > 0 && (
        <section>
          <h2 className={headingClass}>{t("people")}</h2>
          <PeopleList people={people} />
        </section>
      )}
      {categories.length > 0 && (
        <section>
          <h2 className={headingClass}>{t(q ? "categories" : "recent")}</h2>
          <CategoryGrid categories={categories} href={(id) => `/c/${id}`} byline />
        </section>
      )}
      {!people.length && !categories.length && (
        <EmptyState
          title={q ? t("noneTitle", { q }) : t("emptyTitle")}
          text={t(q ? "noneText" : "emptyText")}
        />
      )}
    </>
  );
}
