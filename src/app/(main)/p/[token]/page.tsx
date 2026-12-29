import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/ui";
import { colorClass } from "@/config/categories";
import { getCurrentUserId } from "@/lib/profile";
import { getTemplate } from "@/lib/sharing";

type Props = PageProps<"/p/[token]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const template = await getTemplate((await params).token);
  const t = await getTranslations("share");
  return {
    title: template && t("templateOf", { name: template.name }),
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function TemplatePage({ params }: Props) {
  const { token } = await params;
  const template = await getTemplate(token);
  if (!template) notFound();
  const signedIn = Boolean(await getCurrentUserId());
  const t = await getTranslations("share");
  const tCategory = await getTranslations("category");
  return (
    <>
      <header
        className={`px-5 pt-16 pb-5 md:px-6 ${colorClass(template.color)}`}
      >
        <h1 className="font-display text-4xl leading-none font-extrabold tracking-tight [overflow-wrap:anywhere] sm:text-6xl">
          {template.name}
        </h1>
        <p className="mt-3 font-medium">
          {t("templateBy", { username: template.username })}
        </p>
      </header>
      <div className="space-y-5 px-5 py-6 md:px-0">
        <p className="text-lg">{t("templateIntro")}</p>
        {template.fields.length > 0 && (
          <section>
            <h2 className="font-display text-xl font-bold">
              {tCategory("fieldsTitle")}
            </h2>
            <dl className="mt-2 divide-y divide-line border-y border-line">
              {template.fields.map((field) => (
                <div key={field.id} className="flex justify-between gap-6 py-3">
                  <dt className="font-semibold [overflow-wrap:anywhere]">
                    {field.name}
                  </dt>
                  <dd className="text-right text-muted [overflow-wrap:anywhere]">
                    {field.type === "options"
                      ? field.options.join(", ")
                      : tCategory(`types.${field.type}`)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        <Link
          href={
            signedIn
              ? `/c/nueva?plantilla=${token}`
              : `/ingresar?volver=/p/${token}`
          }
          className={buttonClass.primary}
        >
          {t("useTemplate")}
        </Link>
      </div>
    </>
  );
}
