import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { removeMember, revokeLink } from "@/actions/sharing";
import { Avatar } from "@/components/avatar";
import { DeleteButton } from "@/components/delete-button";
import {
  CopyLink,
  CreateLinkButton,
  InviteForm,
} from "@/components/share-controls";
import { buttonClass, PageTitle } from "@/components/ui";
import { SITE_URL } from "@/config/site";
import { avatarUrl, getCurrentUserId } from "@/lib/profile";
import { getCategory } from "@/lib/reviews";
import { getLinks, getMembers } from "@/lib/sharing";
import { getFollowList } from "@/lib/social";
import type { LinkKind } from "@/lib/supabase/types";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("share"))("title") };
}

function Section({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 border-t border-line py-7">
      <div>
        <h2 className="font-display text-xl font-bold">{title}</h2>
        <p className="mt-1 text-muted">{text}</p>
      </div>
      {children}
    </section>
  );
}

export default async function SharePage({
  params,
}: PageProps<"/c/[id]/compartir">) {
  const category = await getCategory((await params).id);
  const userId = await getCurrentUserId();
  if (!category || !userId || category.owner_id !== userId) notFound();
  const [links, members, following] = await Promise.all([
    getLinks(category.id),
    getMembers(category.id),
    getFollowList(userId, "following"),
  ]);
  const t = await getTranslations("share");
  const isPublic = category.visibility === "public";
  const invited = new Set(members.map((member) => member.user_id));

  const secretLink = (kind: LinkKind, path: string, label: string) => {
    const token = links[kind];
    if (!token)
      return <CreateLinkButton categoryId={category.id} kind={kind} />;
    return (
      <>
        <CopyLink url={`${SITE_URL}/${path}/${token}`} label={label} />
        <DeleteButton
          label={t("revoke")}
          question={t("revokeAsk")}
          confirmLabel={t("revokeYes")}
          className={buttonClass.secondary}
          action={revokeLink.bind(null, category.id, kind)}
        />
      </>
    );
  };

  return (
    <div className="mx-auto max-w-lg px-5 py-6 md:px-0">
      <Link
        href={`/c/${category.id}`}
        className="font-semibold text-muted underline underline-offset-4 [overflow-wrap:anywhere]"
      >
        {category.name}
      </Link>
      <PageTitle>{t("title")}</PageTitle>

      {isPublic && (
        <Section title={t("publicTitle")} text={t("publicText")}>
          <CopyLink
            url={`${SITE_URL}/c/${category.id}`}
            label={t("publicTitle")}
          />
        </Section>
      )}
      {(!isPublic || links.view) && (
        <Section
          title={t("viewTitle")}
          text={t(isPublic ? "viewTextPublic" : "viewText")}
        >
          {secretLink("view", "s", t("viewTitle"))}
        </Section>
      )}

      <Section title={t("membersTitle")} text={t("membersText")}>
        {members.length > 0 && (
          <ul className="space-y-4">
            {members.map((member) => (
              <li key={member.user_id} className="flex items-start gap-3">
                <Avatar
                  username={member.username}
                  src={avatarUrl(member.avatar_path)}
                  className="size-11 text-lg"
                />
                <div className="min-w-0 flex-1 space-y-2 sm:flex sm:justify-between sm:gap-4">
                  <p className="leading-tight">
                    <Link
                      href={`/u/${member.username}`}
                      className="font-semibold"
                    >
                      {member.username}
                    </Link>
                    <span className="block text-sm text-muted">
                      {t(member.status)}
                    </span>
                  </p>
                  <DeleteButton
                    label={t(
                      member.status === "pending" ? "cancelInvite" : "remove",
                    )}
                    question={t("removeAsk", { username: member.username })}
                    confirmLabel={t("removeYes")}
                    className={buttonClass.secondary}
                    action={removeMember.bind(
                      null,
                      category.id,
                      member.user_id,
                    )}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        <InviteForm
          categoryId={category.id}
          suggestions={following
            .filter((person) => !invited.has(person.id))
            .map((person) => person.username)}
        />
      </Section>

      <Section title={t("templateTitle")} text={t("templateText")}>
        {secretLink("template", "p", t("templateTitle"))}
      </Section>
    </div>
  );
}
