import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { MarkRead } from "@/components/mark-read";
import { EmptyState, PageTitle } from "@/components/ui";
import { avatarUrl, getCurrentUserId } from "@/lib/profile";
import { getNotifications } from "@/lib/social";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("notifications"))("title") };
}

export default async function NotificationsPage() {
  if (!(await getCurrentUserId())) redirect("/ingresar");
  const t = await getTranslations("notifications");
  const format = await getFormatter();
  const notifications = await getNotifications();
  const now = new Date();
  return (
    <div className="mx-auto max-w-lg py-6">
      <div className="px-5 md:px-3">
        <PageTitle>{t("title")}</PageTitle>
      </div>
      {notifications.some((item) => item.unread) && <MarkRead />}
      {notifications.length ? (
        <ul>
          {notifications.map((item) => (
            <li key={item.id}>
              <Link
                href={
                  item.type === "follow"
                    ? `/u/${item.username}`
                    : item.category_id
                      ? `/c/${item.category_id}`
                    : `/r/${item.review_id}${item.type === "comment" ? "#comentarios" : ""}`
                }
                className="flex items-center gap-3 px-5 py-3 hover:bg-surface md:rounded-xl md:px-3"
              >
                <Avatar
                  username={item.username}
                  src={avatarUrl(item.avatar_path)}
                  className="size-12 text-xl"
                />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-3 [overflow-wrap:anywhere]">
                    {t.rich(item.type, {
                      name: item.username,
                      title: item.review_title ?? "",
                      body: item.comment_body ?? "",
                      category: item.category_name ?? "",
                      b: (chunks) => <b>{chunks}</b>,
                      i: (chunks) => <i>{chunks}</i>,
                    })}
                  </span>
                  <span className="text-sm text-muted">
                    {format.relativeTime(new Date(item.created_at), now)}
                  </span>
                </span>
                {item.unread && (
                  <span className="shrink-0 rounded-full bg-yellow px-2.5 py-0.5 text-sm font-semibold text-ink">
                    {t("new")}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={t("emptyTitle")} text={t("emptyText")} />
      )}
    </div>
  );
}
