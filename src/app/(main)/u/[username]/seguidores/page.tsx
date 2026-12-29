import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { FollowPage } from "@/components/follow-page";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("profile"))("followersTitle") };
}

export default async function Page({
  params,
}: PageProps<"/u/[username]/seguidores">) {
  return <FollowPage username={(await params).username} kind="followers" />;
}
