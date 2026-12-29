import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DeleteAccountForm, ProfileForm } from "@/components/profile-form";
import { InstallSection } from "@/components/install-app";
import { PeopleList } from "@/components/people-list";
import { avatarUrl, getCurrentProfile } from "@/lib/profile";
import { getBlocked } from "@/lib/social";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("profile"))("editTitle") };
}

export default async function EditProfilePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/ingresar");
  const t = await getTranslations("profile");
  const tPrivacy = await getTranslations("privacy");
  const blocked = await getBlocked();
  return (
    <div className="mx-auto max-w-lg px-5 py-6 md:px-0">
      <h1 className="mb-6 font-display text-3xl font-extrabold tracking-tight">
        {t("editTitle")}
      </h1>
      <ProfileForm
        username={profile.username}
        displayName={profile.display_name}
        bio={profile.bio}
        avatar={avatarUrl(profile.avatar_path)}
      />
      {blocked.length > 0 && (
        <section className="mt-12 border-t border-line pt-8">
          <h2 className="mb-2 font-display text-xl font-bold">
            {t("blockedList")}
          </h2>
          <PeopleList people={blocked} />
        </section>
      )}
      <InstallSection />
      <section className="mt-12 border-t border-line pt-8">
        <h2 className="font-display text-xl font-bold">{t("deleteTitle")}</h2>
        <p className="mt-1 mb-5 text-muted">{t("deleteText")}</p>
        <DeleteAccountForm username={profile.username} />
      </section>
      <Link
        href="/privacidad"
        className="mt-10 inline-block text-muted underline underline-offset-4"
      >
        {tPrivacy("title")}
      </Link>
    </div>
  );
}
