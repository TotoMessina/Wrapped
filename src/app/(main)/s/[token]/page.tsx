import { Link2 } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryHeader } from "@/components/category-header";
import { ReviewGrid } from "@/components/review-grid";
import { buttonClass, EmptyState } from "@/components/ui";
import { getCurrentUserId } from "@/lib/profile";
import {
  getReviewsIn,
  MAX_PAGES,
  pageCount,
  REVIEWS_PAGE,
  signImages,
} from "@/lib/reviews";
import { getSharedCategory } from "@/lib/sharing";

type Props = PageProps<"/s/[token]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await getSharedCategory((await params).token);
  return {
    title: category && `${category.name} (@${category.username})`,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

/** Categoría abierta con un link secreto: solo para mirar. */
export default async function SharedPage({ params, searchParams }: Props) {
  const { token } = await params;
  const category = await getSharedCategory(token);
  if (!category) notFound();
  const pages = pageCount((await searchParams).paginas);
  const reviews = await getReviewsIn(category.id, pages * REVIEWS_PAGE, token);
  const images = await signImages(
    reviews.flatMap((review) => review.image_paths.slice(0, 1)),
    token,
  );
  const signedIn = Boolean(await getCurrentUserId());
  const t = await getTranslations("share");
  const tCategory = await getTranslations("category");
  return (
    <>
      <CategoryHeader category={category} members={[]} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 md:px-0">
        <Link
          href={
            signedIn
              ? `/c/nueva?plantilla=${token}`
              : `/ingresar?volver=/s/${token}`
          }
          className={buttonClass.secondary}
        >
          {t("useTemplate")}
        </Link>
        <p className="flex items-center gap-2 text-muted">
          <Link2 aria-hidden className="size-5 shrink-0" />
          {t("viaLink")}
        </p>
      </div>
      {reviews.length ? (
        <ReviewGrid
          reviews={reviews}
          images={images}
          base={`/s/${token}/r`}
          showAuthor={reviews.some((r) => r.author_id !== category.owner_id)}
        />
      ) : (
        <EmptyState
          title={tCategory("emptyTitle")}
          text={tCategory("emptyOther")}
        />
      )}
      {reviews.length < category.review_count && pages < MAX_PAGES && (
        <div className="py-8 text-center">
          <Link
            href={`/s/${token}?paginas=${pages + 1}`}
            scroll={false}
            className={buttonClass.secondary}
          >
            {tCategory("more")}
          </Link>
        </div>
      )}
    </>
  );
}
