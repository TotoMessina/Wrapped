import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { logOut } from "@/actions/auth";
import { setBlock } from "@/actions/social";
import { Avatar } from "@/components/avatar";
import { CategoryGrid, SuggestedTiles } from "@/components/category-tiles";
import { DeleteButton } from "@/components/delete-button";
import { FollowButton } from "@/components/follow-button";
import { ReportButton } from "@/components/report-button";
import { buttonClass, EmptyState } from "@/components/ui";
import { getCategoriesOf } from "@/lib/reviews";
import { getSocial } from "@/lib/social";
import {
  avatarUrl,
  getCurrentUserId,
  getProfileByUsername,
} from "@/lib/profile";

type Props = PageProps<"/u/[username]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await getProfileByUsername((await params).username);
  if (!profile) return {};
  return {
    title: `${profile.display_name} (@${profile.username})`,
    description: profile.bio || undefined,
  };
}

async function unblock(profileId: string) {
  "use server";
  await setBlock(profileId, false);
}

export default async function ProfilePage({ params }: Props) {
  const profile = await getProfileByUsername((await params).username);
  if (!profile) notFound();
  const t = await getTranslations("profile");
  const userId = await getCurrentUserId();
  const isOwn = userId === profile.id;
  const [categories, social] = await Promise.all([
    getCategoriesOf(profile.id),
    getSocial(profile.id),
  ]);
  const bold = { b: (chunks: ReactNode) => <b>{chunks}</b> };

  return (
    <>
      <header className="px-5 py-6 md:px-0">
        <div className="flex items-center gap-5 sm:gap-8">
          <Avatar
            username={profile.username}
            src={avatarUrl(profile.avatar_path)}
            className="size-24 text-4xl sm:size-36 sm:text-6xl"
          />
          <div className="min-w-0">
            <h1 className="font-display text-2xl leading-tight font-extrabold tracking-tight break-words sm:text-4xl">
              {profile.display_name}
            </h1>
            <p className="break-words text-muted">@{profile.username}</p>
            {!isOwn && social.i_follow && social.follows_me && (
              <p className="mt-1 text-sm font-semibold">{t("friends")}</p>
            )}
          </div>
        </div>
        {profile.bio && (
          <p className="mt-4 max-w-prose break-words whitespace-pre-line">
            {profile.bio}
          </p>
        )}
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
          <li>{t.rich("reviewCount", { count: social.reviews, ...bold })}</li>
          <li>
            <Link
              href={`/u/${profile.username}/seguidores`}
              className="hover:underline"
            >
              {t.rich("followers", { count: social.followers, ...bold })}
            </Link>
          </li>
          <li>
            <Link
              href={`/u/${profile.username}/siguiendo`}
              className="hover:underline"
            >
              {t.rich("following", { count: social.following, ...bold })}
            </Link>
          </li>
        </ul>
        {!isOwn && !social.i_blocked && (
          <div className="mt-5 flex flex-wrap items-start gap-3">
            <FollowButton
              profileId={profile.id}
              username={profile.username}
              following={social.i_follow}
              followsMe={social.follows_me}
              signedIn={Boolean(userId)}
            />
            {userId && (
              <>
                <ReportButton type="profile" id={profile.id} />
                <DeleteButton
                  label={t("block")}
                  question={t("blockAsk", { username: profile.username })}
                  confirmLabel={t("blockYes")}
                  className={buttonClass.secondary}
                  action={setBlock.bind(null, profile.id, true)}
                />
              </>
            )}
          </div>
        )}
        {isOwn && (
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/c/nueva" className={buttonClass.primary}>
              {t("newCategory")}
            </Link>
            <Link href="/perfil/editar" className={buttonClass.secondary}>
              {t("edit")}
            </Link>
            <form action={logOut}>
              <button className={buttonClass.secondary}>{t("logout")}</button>
            </form>
          </div>
        )}
      </header>
      <div className="border-t border-line">
        <h2 className="sr-only">{t("categories")}</h2>
        {social.i_blocked ? (
          <EmptyState
            title={t("blockedTitle", { username: profile.username })}
            text={t("blockedText")}
          >
            <form action={unblock.bind(null, profile.id)}>
              <button className={buttonClass.secondary}>{t("unblock")}</button>
            </form>
          </EmptyState>
        ) : categories.length ? (
          <CategoryGrid
            categories={categories}
            href={(id) => `/c/${id}`}
            ownerId={profile.id}
          />
        ) : isOwn ? (
          <>
            <EmptyState title={t("emptyOwnTitle")} text={t("emptyOwnText")} />
            <SuggestedTiles link />
          </>
        ) : (
          <EmptyState
            title={t("emptyOtherTitle")}
            text={t("emptyOtherText", { username: profile.username })}
          />
        )}
      </div>
    </>
  );
}
