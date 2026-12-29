import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteReview } from "@/actions/reviews";
import { CommentSection } from "@/components/comment-section";
import { DeleteButton } from "@/components/delete-button";
import { ReviewActions } from "@/components/like-button";
import { ReportButton } from "@/components/report-button";
import { ReviewArticle } from "@/components/review-article";
import { buttonClass } from "@/components/ui";
import { getCurrentUserId } from "@/lib/profile";
import { getReview, signImages } from "@/lib/reviews";

type Props = PageProps<"/r/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const review = await getReview((await params).id);
  return review ? { title: `${review.title} (@${review.username})` } : {};
}

export default async function ReviewPage({ params, searchParams }: Props) {
  const review = await getReview((await params).id);
  if (!review) notFound();
  const images = await signImages(review.image_paths);
  const userId = await getCurrentUserId();
  const isOwn = userId === review.author_id;
  const canDelete = isOwn || userId === review.category_owner_id;
  const commentPages = Math.min(
    Math.max(Math.trunc(Number((await searchParams).comentarios)) || 1, 1),
    30,
  );
  const t = await getTranslations("review");

  return (
    <ReviewArticle
      review={review}
      images={images}
      categoryHref={`/c/${review.category_id}`}
      footer={
        <CommentSection review={review} userId={userId} pages={commentPages} />
      }
    >
      <ReviewActions
        key={`${review.liked}-${review.like_count}`}
        reviewId={review.id}
        liked={review.liked}
        likes={review.like_count}
        comments={review.comment_count}
        signedIn={Boolean(userId)}
        commentsHref="#comentarios"
      />
      {userId && (
        <div className="flex flex-wrap items-start gap-3">
          {isOwn ? (
            <Link
              href={`/r/${review.id}/editar`}
              className={buttonClass.secondary}
            >
              {t("edit")}
            </Link>
          ) : (
            <ReportButton type="review" id={review.id} />
          )}
          {canDelete && (
            <DeleteButton
              label={t("delete")}
              question={t("deleteAsk")}
              confirmLabel={t("deleteYes")}
              action={deleteReview.bind(null, review.id)}
            />
          )}
        </div>
      )}
    </ReviewArticle>
  );
}
