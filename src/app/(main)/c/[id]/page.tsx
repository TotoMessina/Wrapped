import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { leaveCategory } from "@/actions/sharing";
import { CategoryHeader } from "@/components/category-header";
import { DeleteButton } from "@/components/delete-button";
import { ReviewGrid } from "@/components/review-grid";
import { AcceptButton } from "@/components/share-controls";
import { buttonClass, EmptyState } from "@/components/ui";
import { getCurrentUserId } from "@/lib/profile";
import {
  getCategory,
  getReviewsIn,
  MAX_PAGES,
  pageCount,
  REVIEWS_PAGE,
  signImages,
} from "@/lib/reviews";
import { getMembers } from "@/lib/sharing";

type Props = PageProps<"/c/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await getCategory((await params).id);
  return category ? { title: `${category.name} (@${category.username})` } : {};
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const category = await getCategory((await params).id);
  if (!category) notFound();
  const pages = pageCount((await searchParams).paginas);
  const [reviews, members, userId] = await Promise.all([
    getReviewsIn(category.id, pages * REVIEWS_PAGE),
    getMembers(category.id),
    getCurrentUserId(),
  ]);
  const images = await signImages(
    reviews.flatMap((review) => review.image_paths.slice(0, 1)),
  );
  const isOwn = userId === category.owner_id;
  const t = await getTranslations("category");
  const tShare = await getTranslations("share");

  return (
    <>
      <CategoryHeader category={category} members={members} />
      {category.my_status === "pending" && (
        <section className="border-b border-line px-5 py-5 md:px-0">
          <h2 className="font-display text-xl font-bold">
            {tShare("invitedTitle", { username: category.username })}
          </h2>
          <p className="mt-1 mb-4 text-muted">{tShare("invitedText", { username: category.username })}</p>
          <div className="flex flex-wrap items-start gap-3">
            <AcceptButton categoryId={category.id} />
            <DeleteButton
              label={tShare("decline")}
              question={tShare("declineAsk")}
              confirmLabel={tShare("declineYes")}
              className={buttonClass.secondary}
              action={leaveCategory.bind(null, category.id)}
            />
          </div>
        </section>
      )}
      <div className="flex flex-wrap items-start gap-3 px-5 py-4 md:px-0">
        {category.can_write && (
          <Link
            href={`/nueva?categoria=${category.id}`}
            className={buttonClass.primary}
          >
            {t("addReview")}
          </Link>
        )}
        {isOwn ? (
          <>
            <Link
              href={`/c/${category.id}/compartir`}
              className={buttonClass.secondary}
            >
              {tShare("open")}
            </Link>
            <Link
              href={`/c/${category.id}/editar`}
              className={buttonClass.secondary}
            >
              {t("edit")}
            </Link>
          </>
        ) : (
          <Link
            href={
              userId
                ? `/c/nueva?plantilla=${category.id}`
                : `/ingresar?volver=/c/${category.id}`
            }
            className={buttonClass.secondary}
          >
            {tShare("useTemplate")}
          </Link>
        )}
        {category.my_status === "accepted" && (
          <DeleteButton
            label={tShare("leave")}
            question={tShare("leaveAsk")}
            confirmLabel={tShare("leaveYes")}
            className={buttonClass.secondary}
            action={leaveCategory.bind(null, category.id)}
          />
        )}
      </div>
      {reviews.length ? (
        <ReviewGrid
          reviews={reviews}
          images={images}
          showAuthor={category.member_count > 0}
        />
      ) : (
        <EmptyState
          title={t("emptyTitle")}
          text={t(category.can_write ? "emptyOwn" : "emptyOther")}
        />
      )}
      {reviews.length < category.review_count && pages < MAX_PAGES && (
        <div className="py-8 text-center">
          <Link
            href={`/c/${category.id}?paginas=${pages + 1}`}
            scroll={false}
            className={buttonClass.secondary}
          >
            {t("more")}
          </Link>
        </div>
      )}
    </>
  );
}
