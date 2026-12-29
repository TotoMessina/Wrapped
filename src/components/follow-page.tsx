import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProfileByUsername } from "@/lib/profile";
import { getFollowList } from "@/lib/social";
import { PeopleList } from "./people-list";
import { EmptyState, PageTitle } from "./ui";

export async function FollowPage({
  username,
  kind,
}: {
  username: string;
  kind: "followers" | "following";
}) {
  const profile = await getProfileByUsername(username);
  if (!profile) notFound();
  const t = await getTranslations("profile");
  const people = await getFollowList(profile.id, kind);
  return (
    <div className="mx-auto max-w-lg py-6">
      <div className="px-5 md:px-3">
        <Link
          href={`/u/${profile.username}`}
          className="font-semibold text-muted underline underline-offset-4"
        >
          @{profile.username}
        </Link>
        <PageTitle>{t(`${kind}Title`)}</PageTitle>
      </div>
      {people.length ? (
        <PeopleList people={people} />
      ) : (
        <EmptyState title={t("nobody")} text={t("nobodyText")} />
      )}
    </div>
  );
}
