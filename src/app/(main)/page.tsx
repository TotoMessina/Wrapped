import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { SuggestedTiles } from "@/components/category-tiles";
import { Feed } from "@/components/feed";
import { buttonClass, EmptyState } from "@/components/ui";
import { getCurrentProfile } from "@/lib/profile";
import { getFeed } from "@/lib/social";

export default async function HomePage() {
  const t = await getTranslations("home");
  const [profile, feed] = await Promise.all([getCurrentProfile(), getFeed()]);
  return (
    <>
      {profile ? (
        <h1 className="sr-only">{t("feedTitle")}</h1>
      ) : (
        <section className="mb-8">
          <SuggestedTiles />
          <div className="px-5 pt-7 md:px-0">
            <h1 className="font-display text-4xl leading-none font-extrabold tracking-tight text-balance sm:text-5xl">
              {t("title")}
            </h1>
            <p className="mt-3 max-w-prose text-lg text-muted text-pretty">
              {t("intro")}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/registro" className={buttonClass.primary}>
                {t("signup")}
              </Link>
              <Link href="/ingresar" className={buttonClass.secondary}>
                {t("login")}
              </Link>
            </div>
          </div>
        </section>
      )}
      {feed.items.length ? (
        // La clave reinicia el muro cuando cambia lo primero que hay para ver.
        <Feed
          key={`${feed.items[0].id}-${feed.items[0].phase}`}
          initial={feed}
          signedIn={Boolean(profile)}
        />
      ) : (
        <EmptyState
          title={t("emptyTitle")}
          text={t(profile ? "emptyText" : "emptyGuestText")}
        >
          {profile && (
            <Link href="/explorar" className={buttonClass.primary}>
              {t("explore")}
            </Link>
          )}
        </EmptyState>
      )}
    </>
  );
}
