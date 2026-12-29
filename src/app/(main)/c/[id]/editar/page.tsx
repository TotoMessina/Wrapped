import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { deleteCategory } from "@/actions/categories";
import { CategoryForm } from "@/components/category-form";
import { DeleteButton } from "@/components/delete-button";
import { PageTitle } from "@/components/ui";
import { parseFields } from "@/lib/fields";
import { getCurrentUserId } from "@/lib/profile";
import { getCategory } from "@/lib/reviews";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("category"))("editTitle") };
}

export default async function EditCategoryPage({
  params,
}: PageProps<"/c/[id]/editar">) {
  const category = await getCategory((await params).id);
  if (!category || category.owner_id !== (await getCurrentUserId())) notFound();
  const t = await getTranslations("category");
  return (
    <div className="mx-auto max-w-lg px-5 py-6 md:px-0">
      <PageTitle>{t("editTitle")}</PageTitle>
      <CategoryForm
        id={category.id}
        name={category.name}
        color={category.color}
        visibility={category.visibility}
        fields={parseFields(category.fields)}
      />
      <section className="mt-12 border-t border-line pt-8">
        <DeleteButton
          label={t("delete")}
          question={t("deleteAsk", { count: category.review_count })}
          confirmLabel={t("deleteYes")}
          action={deleteCategory.bind(null, category.id)}
        />
      </section>
    </div>
  );
}
