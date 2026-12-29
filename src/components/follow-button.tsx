"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState, useTransition } from "react";
import { setFollow } from "@/actions/social";
import { buttonClass, FormError } from "./ui";

export function FollowButton({
  profileId,
  username,
  following,
  followsMe,
  signedIn,
}: {
  profileId: string;
  username: string;
  following: boolean;
  followsMe: boolean;
  signedIn: boolean;
}) {
  const t = useTranslations("profile");
  const tErrors = useTranslations("errors");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  if (!signedIn)
    return (
      <Link href="/ingresar" className={buttonClass.primary}>
        {t("follow")}
      </Link>
    );
  return (
    <>
      <button
        type="button"
        disabled={pending}
        aria-label={following ? t("unfollowHint", { username }) : undefined}
        className={following ? buttonClass.secondary : buttonClass.primary}
        onClick={() =>
          startTransition(async () => {
            setError((await setFollow(profileId, !following)).error);
          })
        }
      >
        {t(following ? "unfollow" : followsMe ? "followBack" : "follow")}
      </button>
      {error && <FormError>{tErrors(error)}</FormError>}
    </>
  );
}
