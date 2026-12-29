import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageTitle } from "@/components/ui";

const SECTIONS = ["data", "who", "providers", "cookies", "delete"] as const;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("privacy"))("title") };
}

export default async function PrivacyPage() {
  const t = await getTranslations("privacy");
  return (
    <div className="mx-auto max-w-lg px-5 py-6 md:px-0">
      <PageTitle>{t("title")}</PageTitle>
      <div className="space-y-7">
        {SECTIONS.map((key) => (
          <section key={key}>
            <h2 className="font-display text-xl font-bold">
              {t(`${key}Title`)}
            </h2>
            <p className="mt-1 whitespace-pre-line text-pretty">
              {t(`${key}Text`)}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
