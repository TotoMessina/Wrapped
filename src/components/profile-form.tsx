"use client";

import { useTranslations } from "next-intl";
import { useActionState, useState, type ChangeEvent } from "react";
import {
  deleteAccount,
  updateProfile,
  type ProfileState,
} from "@/actions/profile";
import { toSquareJpeg } from "@/lib/compress-image";
import { BIO_MAX, DISPLAY_NAME_MAX } from "@/lib/validation";
import { Avatar } from "./avatar";
import { buttonClass, Field, FormError } from "./ui";

export function ProfileForm({
  username,
  displayName,
  bio,
  avatar,
}: {
  username: string;
  displayName: string;
  bio: string;
  avatar: string | null;
}) {
  const t = useTranslations("profile");
  const tAuth = useTranslations("auth");
  const tErrors = useTranslations("errors");
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [photoError, setPhotoError] = useState(false);
  const [state, action, pending] = useActionState(
    async (previous: ProfileState, form: FormData) => {
      if (photo) form.set("photo", photo.file);
      const result = await updateProfile(previous, form);
      if (result.saved) setPhoto(null);
      return result;
    },
    {},
  );
  const values = state.values ?? { username, displayName, bio };
  const error = photoError ? "photo" : state.error;

  async function pickPhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const compressed = await toSquareJpeg(file);
      if (photo) URL.revokeObjectURL(photo.url);
      setPhoto({ file: compressed, url: URL.createObjectURL(compressed) });
      setPhotoError(false);
    } catch {
      setPhotoError(true);
    }
    input.value = "";
  }

  return (
    <form action={action} noValidate className="space-y-5">
      <div className="flex items-center gap-5">
        <Avatar
          username={username}
          src={photo?.url ?? avatar}
          className="size-20 text-3xl"
        />
        <label
          className={`${buttonClass.secondary} cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-blue`}
        >
          {t("photo")}
          {/* Sin name: se envía la versión comprimida, no el original. */}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={pickPhoto}
          />
        </label>
      </div>
      <Field
        label={t("displayName")}
        name="displayName"
        autoComplete="name"
        maxLength={DISPLAY_NAME_MAX}
        defaultValue={values.displayName}
      />
      <Field
        label={tAuth("username")}
        hint={tAuth("usernameHint")}
        name="username"
        prefix="@"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={21}
        defaultValue={values.username}
      />
      <div>
        <label htmlFor="bio" className="mb-1.5 block font-semibold">
          {t("bio")}
        </label>
        <textarea
          id="bio"
          name="bio"
          rows={3}
          maxLength={BIO_MAX}
          aria-describedby="bio-hint"
          defaultValue={values.bio}
          className="block w-full rounded-xl border border-muted/60 bg-paper px-3.5 py-3 text-base"
        />
        <p id="bio-hint" className="mt-1.5 text-sm text-muted">
          {t("bioHint", { max: BIO_MAX })}
        </p>
      </div>
      <FormError>{error && tErrors(error)}</FormError>
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={pending} className={buttonClass.primary}>
          {pending ? tAuth("pending") : t("save")}
        </button>
        <p role="status">{state.saved && !pending && !photo && t("saved")}</p>
      </div>
    </form>
  );
}

export function DeleteAccountForm({ username }: { username: string }) {
  const t = useTranslations("profile");
  const tErrors = useTranslations("errors");
  const [state, action, pending] = useActionState(deleteAccount, {});
  return (
    <form action={action} className="space-y-4">
      <Field
        label={t("deleteConfirm", { username })}
        name="confirm"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
      />
      <FormError>{state.error && tErrors(state.error)}</FormError>
      <button disabled={pending} className={buttonClass.danger}>
        {t("deleteSubmit")}
      </button>
    </form>
  );
}
