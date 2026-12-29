"use client";

import { Bell, CirclePlay, House, Plus, Search, User } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { APP_NAME } from "@/config/site";
import { Avatar } from "./avatar";

/** Se consulta al cambiar de página: el menú no se recarga al navegar. */
function useUnread(enabled: boolean, path: string) {
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    fetch("/api/avisos", { signal: controller.signal })
      .then((response) => response.json())
      .then((data: { unread: number }) => setUnread(data.unread))
      .catch(() => {});
    return () => controller.abort();
  }, [enabled, path]);
  return enabled && path !== "/notificaciones" ? unread : 0;
}

function BellIcon({ unread, active }: { unread: number; active: boolean }) {
  return (
    <span className="relative">
      <Bell
        aria-hidden
        className="size-7"
        strokeWidth={active ? 2.5 : 1.75}
      />
      {unread > 0 && (
        <span
          aria-hidden
          className="absolute -top-1.5 -right-2 min-w-5 rounded-full bg-tomato px-1 text-center text-xs leading-5 font-bold text-white"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </span>
  );
}

export function Nav({
  user,
}: {
  user: { username: string; avatar: string | null } | null;
}) {
  const t = useTranslations("nav");
  const path = usePathname();
  const unread = useUnread(Boolean(user), path);
  const onBell = path === "/notificaciones";
  const profileHref = user ? `/u/${user.username}` : "/ingresar";
  const items = [
    { href: "/", label: t("home"), icon: House },
    { href: "/explorar", label: t("explore"), icon: Search },
    { href: "/nueva", label: t("createShort"), icon: Plus, create: true },
    { href: "/wrapped", label: t("wrapped"), icon: CirclePlay },
    { href: profileHref, label: user ? t("profile") : t("login"), icon: User },
  ];

  return (
    <>
      <header className="flex h-14 items-center justify-between border-b border-line px-4 md:hidden">
        <Link
          href="/"
          className="font-display text-2xl font-extrabold tracking-tight"
        >
          {APP_NAME}
        </Link>
        {user && (
          <Link
            href="/notificaciones"
            aria-current={onBell ? "page" : undefined}
            aria-label={t("unread", { count: unread })}
            className="flex size-11 items-center justify-center"
          >
            <BellIcon unread={unread} active={onBell} />
          </Link>
        )}
      </header>
      <nav
        aria-label={t("label")}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-60 md:border-t-0 md:border-r md:px-3 md:py-6"
      >
        <Link
          href="/"
          className="mb-6 hidden px-3 font-display text-3xl font-extrabold tracking-tight md:block"
        >
          {APP_NAME}
        </Link>
        <ul className="flex md:flex-col md:gap-1">
          {items.map(({ href, label, icon: Icon, create }) => {
            const active = path === href;
            return (
              <li key={label} className="min-w-0 flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  aria-label={create ? t("create") : undefined}
                  className={`flex h-16 flex-col items-center justify-center gap-1 text-xs md:h-12 md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:text-base md:hover:bg-surface ${active ? "font-bold" : "font-medium"}`}
                >
                  {create ? (
                    <span className="flex h-7 w-11 items-center justify-center rounded-lg bg-yellow text-ink md:size-7">
                      <Icon aria-hidden className="size-5" strokeWidth={2.5} />
                    </span>
                  ) : user && href === profileHref ? (
                    <Avatar
                      username={user.username}
                      src={user.avatar}
                      className={`size-7 text-sm ${active ? "ring-2 ring-text ring-offset-2 ring-offset-paper" : ""}`}
                    />
                  ) : (
                    <Icon
                      aria-hidden
                      className="size-7"
                      strokeWidth={active ? 2.5 : 1.75}
                    />
                  )}
                  <span>{label}</span>
                </Link>
              </li>
            );
          })}
          {user && (
            <li className="hidden md:block">
              <Link
                href="/notificaciones"
                aria-current={onBell ? "page" : undefined}
                aria-label={t("unread", { count: unread })}
                className={`flex h-12 items-center gap-3 rounded-xl px-3 hover:bg-surface ${onBell ? "font-bold" : "font-medium"}`}
              >
                <BellIcon unread={unread} active={onBell} />
                <span>{t("notifications")}</span>
              </Link>
            </li>
          )}
        </ul>
      </nav>
    </>
  );
}
