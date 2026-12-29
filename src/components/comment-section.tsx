import { getFormatter, getTranslations } from "next-intl/server";
import Link from "next/link";
import { deleteComment } from "@/actions/social";
import { avatarUrl } from "@/lib/profile";
import { getComments } from "@/lib/social";
import type { ReviewCard } from "@/lib/supabase/types";
import { Avatar } from "./avatar";
import { CommentForm } from "./comments";
import { DeleteButton } from "./delete-button";
import { ReportButton } from "./report-button";
import { buttonClass } from "./ui";

const PAGE = 30;
const smallAction = "text-sm text-muted underline underline-offset-4";

export async function CommentSection({
  review,
  userId,
  pages,
}: {
  review: ReviewCard;
  userId: string | null;
  pages: number;
}) {
  const t = await getTranslations("comments");
  const format = await getFormatter();
  const comments = await getComments(review.id, pages * PAGE);
  const now = new Date();
  return (
    <section
      id="comentarios"
      className="scroll-mt-4 space-y-5 border-t border-line px-5 py-6 md:px-0"
    >
      <h2 className="font-display text-2xl font-bold">{t("title")}</h2>
      {comments.length < review.comment_count && pages < 30 && (
        <Link
          href={`/r/${review.id}?comentarios=${pages + 1}`}
          scroll={false}
          className="font-semibold underline underline-offset-4"
        >
          {t("older")}
        </Link>
      )}
      {comments.length === 0 && <p className="text-muted">{t("empty")}</p>}
      <ul className="space-y-5">
        {comments.map((comment) => (
          <li key={comment.id} className="flex gap-3">
            <Avatar
              username={comment.username}
              src={avatarUrl(comment.avatar_path)}
              className="size-9"
            />
            <div className="min-w-0 flex-1">
              <p>
                <Link href={`/u/${comment.username}`} className="font-semibold">
                  {comment.username}
                </Link>{" "}
                <span className="text-sm text-muted">
                  {format.relativeTime(new Date(comment.created_at), now)}
                </span>
              </p>
              <p className="whitespace-pre-line [overflow-wrap:anywhere]">
                {comment.body}
              </p>
              {userId && (
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-2">
                  {(comment.author_id === userId ||
                    review.author_id === userId) && (
                    <DeleteButton
                      label={t("delete")}
                      question={t("deleteAsk")}
                      confirmLabel={t("deleteYes")}
                      className={smallAction}
                      action={deleteComment.bind(null, comment.id, review.id)}
                    />
                  )}
                  {comment.author_id !== userId && (
                    <ReportButton
                      type="comment"
                      id={comment.id}
                      className={smallAction}
                    />
                  )}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
      {userId ? (
        <CommentForm reviewId={review.id} />
      ) : (
        <Link href="/ingresar" className={buttonClass.secondary}>
          {t("login")}
        </Link>
      )}
    </section>
  );
}
