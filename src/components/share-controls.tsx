"use client";

import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";
import { acceptInvite, createLink, inviteMember } from "@/actions/sharing";
import type { LinkKind } from "@/lib/supabase/types";
import { buttonClass, controlClass, Field, FormError } from "./ui";

export function CopyLink({ url, label }: { url: string; label: string }) {
  const t = useTranslations("share");
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex gap-2">
      <input
        readOnly
        value={url}
        aria-label={label}
        onFocus={(event) => event.target.select()}
        className={`${controlClass} h-12 min-w-0 flex-1 text-muted`}
      />
      <button
        type="button"
        className={buttonClass.primary}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            // Sin permiso para copiar: el campo queda para hacerlo a mano.
          }
        }}
      >
        {copied ? (
          <Check aria-hidden className="size-5" />
        ) : (
          <Copy aria-hidden className="size-5" />
        )}
        <span role="status">{t(copied ? "copied" : "copy")}</span>
      </button>
    </div>
  );
}

export function CreateLinkButton({
  categoryId,
  kind,
}: {
  categoryId: string;
  kind: LinkKind;
}) {
  const t = useTranslations("share");
  const tErrors = useTranslations("errors");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <div className="space-y-3">
      <FormError>{error && tErrors(error)}</FormError>
      <button
        type="button"
        disabled={pending}
        className={buttonClass.secondary}
        onClick={() =>
          startTransition(async () => {
            setError((await createLink(categoryId, kind))?.error);
          })
        }
      >
        {t(kind === "view" ? "createView" : "createTemplate")}
      </button>
    </div>
  );
}

export function InviteForm({
  categoryId,
  suggestions,
}: {
  categoryId: string;
  suggestions: string[];
}) {
  const t = useTranslations("share");
  const tAuth = useTranslations("auth");
  const tErrors = useTranslations("errors");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending || !username.trim()) return;
    startTransition(async () => {
      const result = await inviteMember(categoryId, username);
      setError(result?.error);
      if (!result?.error) setUsername("");
    });
  }

  return (
    <form method="post" onSubmit={submit} className="space-y-3">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Field
            label={tAuth("username")}
            name="invite"
            prefix="@"
            list="invite-suggestions"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={21}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
          <datalist id="invite-suggestions">
            {suggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>
        <button
          disabled={pending || !username.trim()}
          className={`${buttonClass.primary} h-12.5`}
        >
          {t("invite")}
        </button>
      </div>
      <FormError>{error && tErrors(error)}</FormError>
    </form>
  );
}

export function AcceptButton({ categoryId }: { categoryId: string }) {
  const t = useTranslations("share");
  const tErrors = useTranslations("errors");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <>
      <button
        type="button"
        disabled={pending}
        className={buttonClass.primary}
        onClick={() =>
          startTransition(async () => {
            setError((await acceptInvite(categoryId))?.error);
          })
        }
      >
        {t("accept")}
      </button>
      {error && <FormError>{tErrors(error)}</FormError>}
    </>
  );
}
