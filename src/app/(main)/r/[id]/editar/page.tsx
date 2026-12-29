import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { ReviewForm } from "@/components/review-form";
import { PageTitle } from "@/components/ui";
import { parseFields, parseValues } from "@/lib/fields";
import { getCurrentUserId } from "@/lib/profile";
import { getReview, signImages } from "@/lib/reviews";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("review"))("editTitle") };
}

export default async function EditReviewPage({
  params,
}: PageProps<"/r/[id]/editar">) {
  const review = await getReview((await params).id);
  if (!review || review.author_id !== (await getCurrentUserId())) notFound();
  const signed = await signImages(review.image_paths);
  const t = await getTranslations("review");
  return (
    <div className="mx-auto max-w-lg px-5 py-6 md:px-0">
      <PageTitle>{t("editTitle")}</PageTitle>
      <ReviewForm
        categoryId={review.category_id}
        topic={review.topic}
        fields={parseFields(review.fields)}
        isPrivate={review.visibility === "private"}
        date={review.reviewed_on}
        review={{
          id: review.id,
          title: review.title,
          rating: review.rating,
          body: review.body,
          values: parseValues(review.field_values),
          // Si un link falla se conserva la foto igual: solo no se ve.
          photos: review.image_paths.map((path) => ({
            path,
            url: signed[path] ?? `#${path}`,
          })),
        }}
      />
    </div>
  );
}
