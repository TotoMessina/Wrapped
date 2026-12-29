import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReviewArticle } from "@/components/review-article";
import { getReview, signImages } from "@/lib/reviews";
import { getSharedCategory } from "@/lib/sharing";

type Props = PageProps<"/s/[token]/r/[id]">;

async function getSharedReview(token: string, id: string) {
  const category = await getSharedCategory(token);
  const review = category && (await getReview(id, token));
  return review?.category_id === category?.id ? review : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token, id } = await params;
  const review = await getSharedReview(token, id);
  return {
    title: review && `${review.title} (@${review.username})`,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function SharedReviewPage({ params }: Props) {
  const { token, id } = await params;
  const review = await getSharedReview(token, id);
  if (!review) notFound();
  return (
    <ReviewArticle
      review={review}
      images={await signImages(review.image_paths, token)}
      categoryHref={`/s/${token}`}
    />
  );
}
