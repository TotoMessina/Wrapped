"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useActionState } from "react";
import {
  logIn,
  recover,
  resetPassword,
  signUp,
  type AuthState,
} from "@/actions/auth";
import { PASSWORD_MIN } from "@/lib/validation";
import { buttonClass, Field, FormError } from "./ui";

type Mode = "login" | "signup" | "recover" | "reset";

const ACTIONS = {
  login: logIn,
  signup: signUp,
  recover,
  reset: resetPassword,
};

const linkClass = "font-semibold underline underline-offset-4";

export function AuthForm({
  mode,
  initialError,
  next,
}: {
  mode: Mode;
  initialError?: string;
  /** Página a la que se vuelve después de ingresar. */
  next?: string;
}) {
  const t = useTranslations("auth");
  const tErrors = useTranslations("errors");
  const [state, action, pending] = useActionState<AuthState, FormData>(
    ACTIONS[mode],
    { error: initialError },
  );

  if (state.sentTo) {
    return (
      <div role="status">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          {t("checkEmailTitle")}
        </h1>
        <p className="mt-3 break-words text-muted">
          {t(mode === "signup" ? "signupSent" : "recoverSent", {
            email: state.sentTo,
          })}
        </p>
        <Link href="/ingresar" className={`mt-6 inline-block ${linkClass}`}>
          {t("backToLogin")}
        </Link>
      </div>
    );
  }

  const newPassword = mode === "signup" || mode === "reset";
  return (
    <>
      <h1 className="font-display text-3xl font-extrabold tracking-tight">
        {t(`${mode}Title`)}
      </h1>
      {mode === "recover" && (
        <p className="mt-2 text-muted">{t("recoverText")}</p>
      )}
      <form action={action} noValidate className="mt-6 space-y-5">
        {next && <input type="hidden" name="next" value={next} />}
        {mode === "signup" && (
          <Field
            label={t("username")}
            hint={t("usernameHint")}
            name="username"
            prefix="@"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={21}
            defaultValue={state.username}
          />
        )}
        {mode !== "reset" && (
          <Field
            label={t("email")}
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={state.email}
          />
        )}
        {mode !== "recover" && (
          <Field
            label={t(mode === "reset" ? "newPassword" : "password")}
            hint={
              newPassword ? t("passwordHint", { min: PASSWORD_MIN }) : undefined
            }
            name="password"
            type="password"
            autoComplete={newPassword ? "new-password" : "current-password"}
          />
        )}
        <FormError>{state.error && tErrors(state.error)}</FormError>
        <button
          disabled={pending}
          className={`${buttonClass.primary} w-full`}
        >
          {pending ? t("pending") : t(`${mode}Submit`)}
        </button>
      </form>
      <div className="mt-6 space-y-3 text-muted">
        {mode === "login" && (
          <>
            <p>
              <Link href="/recuperar" className={linkClass}>
                {t("forgot")}
              </Link>
            </p>
            <p>
              {t("noAccount")}{" "}
              <Link href="/registro" className={linkClass}>
                {t("goSignup")}
              </Link>
            </p>
          </>
        )}
        {mode === "signup" && (
          <>
            <p>
              {t("hasAccount")}{" "}
              <Link href="/ingresar" className={linkClass}>
                {t("goLogin")}
              </Link>
            </p>
            <p>
              <Link href="/privacidad" className={linkClass}>
                {t("privacy")}
              </Link>
            </p>
          </>
        )}
        {mode === "recover" && (
          <Link href="/ingresar" className={linkClass}>
            {t("backToLogin")}
          </Link>
        )}
      </div>
    </>
  );
}
