import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CategoryGrid, SuggestedTiles } from "@/components/category-tiles";
import { ReviewForm } from "@/components/review-form";
import { buttonClass, EmptyState, PageTitle } from "@/components/ui";
import { today } from "@/lib/dates";
import { parseFields } from "@/lib/fields";
import { getCurrentProfile } from "@/lib/profile";
import { getCategoriesOf, getCategory } from "@/lib/reviews";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("review"))("newTitle") };
}

export default async function NewReviewPage({
  searchParams,
}: PageProps<"/nueva">) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/ingresar");
  const t = await getTranslations("review");
  const { categoria } = await searchParams;

  if (typeof categoria === "string") {
    const category = await getCategory(categoria);
    if (!category?.can_write) notFound();
    return (
      <div className="mx-auto max-w-lg px-5 py-6 md:px-0">
        <Link
          href="/nueva"
          className="font-semibold text-muted underline underline-offset-4 [overflow-wrap:anywhere]"
        >
          {category.name}
        </Link>
        <PageTitle>{t("newTitle")}</PageTitle>
        <ReviewForm
          key={category.id}
          categoryId={category.id}
          topic={category.topic}
          fields={parseFields(category.fields)}
          isPrivate={category.visibility === "private"}
          date={today()}
        />
      </div>
    );
  }

  const categories = await getCategoriesOf(profile.id);
  const tProfile = await getTranslations("profile");
  const tCategory = await getTranslations("category");
  const create = (
    <Link href="/c/nueva" className={buttonClass.secondary}>
      <Plus aria-hidden className="size-5" />
      {tCategory("newTitle")}
    </Link>
  );
  return categories.length ? (
    <>
      <div className="px-5 pt-6 md:px-0">
        <PageTitle>{t("choose")}</PageTitle>
      </div>
      <CategoryGrid
        categories={categories}
        href={(id) => `/nueva?categoria=${id}`}
        ownerId={profile.id}
      />
      <div className="px-5 py-5 md:px-0">{create}</div>
    </>
  ) : (
    <>
      <EmptyState
        title={tProfile("emptyOwnTitle")}
        text={tProfile("emptyOwnText")}
      >
        {create}
      </EmptyState>
      <SuggestedTiles link />
    </>
  );
}
