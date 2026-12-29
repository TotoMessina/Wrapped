import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { CategoryForm } from "@/components/category-form";
import { PageTitle } from "@/components/ui";
import { SUGGESTED_CATEGORIES, SUGGESTED_COLOR } from "@/config/categories";
import { getCurrentProfile } from "@/lib/profile";
import { getTemplate } from "@/lib/sharing";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("category"))("newTitle") };
}

export default async function NewCategoryPage({
  searchParams,
}: PageProps<"/c/nueva">) {
  if (!(await getCurrentProfile())) redirect("/ingresar");
  const { tema, plantilla } = await searchParams;
  const template =
    typeof plantilla === "string" ? await getTemplate(plantilla) : null;
  if (plantilla && !template) notFound();
  const suggested = SUGGESTED_CATEGORIES.find((key) => key === tema);
  const t = await getTranslations("category");
  const tShare = await getTranslations("share");
  const tCategories = await getTranslations("categories");
  return (
    <div className="mx-auto max-w-lg px-5 py-6 md:px-0">
      <PageTitle>{t("newTitle")}</PageTitle>
      {template && (
        <p className="-mt-3 mb-6 text-muted">
          {tShare("fromTemplate", { username: template.username })}
        </p>
      )}
      <CategoryForm
        name={
          template?.name ?? (suggested ? tCategories(suggested) : "")
        }
        color={
          template?.color ??
          (suggested ? SUGGESTED_COLOR[suggested] : "violet")
        }
        visibility="private"
        fields={template?.fields ?? []}
      />
    </div>
  );
}
