"use server";

import type { AuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { SITE_URL } from "@/config/site";
import { getCurrentUserId } from "@/lib/profile";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  cleanUsername,
  isEmail,
  PASSWORD_MIN,
  safeReturn,
  text,
  USERNAME_PATTERN,
} from "@/lib/validation";

export type AuthState = {
  error?: string;
  sentTo?: string;
  email?: string;
  username?: string;
};

function errorKey(error: AuthError) {
  switch (error.code) {
    case "invalid_credentials":
      return "credentials";
    case "email_not_confirmed":
      return "notConfirmed";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "rateLimit";
    case "weak_password":
      return "passwordWeak";
    case "same_password":
      return "passwordSame";
    case "email_address_invalid":
      return "email";
    default:
      console.error("Error de autenticación:", error.code, error.message);
      return "unknown";
  }
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const email = text(form, "email").trim();
  const username = cleanUsername(text(form, "username"));
  const password = text(form, "password");
  const fail = (error: string) => ({ error, email, username });

  if (!isSupabaseConfigured) return fail("notConfigured");
  if (!USERNAME_PATTERN.test(username)) return fail("username");
  if (!isEmail(email)) return fail("email");
  if (password.length < PASSWORD_MIN) return fail("passwordShort");

  const supabase = await createClient();
  const isTaken = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", username)
      .maybeSingle();
    return Boolean(data);
  };
  if (await isTaken()) return fail("usernameTaken");

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username }, emailRedirectTo: `${SITE_URL}/auth/confirm` },
  });
  if (error) {
    // Alguien pudo tomar el nombre entre la consulta y el registro.
    return fail((await isTaken()) ? "usernameTaken" : errorKey(error));
  }
  if (data.session) redirect("/");
  return { sentTo: email };
}

export async function logIn(_: AuthState, form: FormData): Promise<AuthState> {
  const email = text(form, "email").trim();
  if (!isSupabaseConfigured) return { error: "notConfigured", email };
  if (!isEmail(email)) return { error: "email", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: text(form, "password"),
  });
  if (error) return { error: errorKey(error), email };
  redirect(safeReturn(text(form, "next")));
}

export async function recover(
  _: AuthState,
  form: FormData,
): Promise<AuthState> {
  const email = text(form, "email").trim();
  if (!isSupabaseConfigured) return { error: "notConfigured", email };
  if (!isEmail(email)) return { error: "email", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${SITE_URL}/auth/confirm?next=/nueva-contrasena`,
  });
  if (error) return { error: errorKey(error), email };
  return { sentTo: email };
}

export async function resetPassword(
  _: AuthState,
  form: FormData,
): Promise<AuthState> {
  const password = text(form, "password");
  if (!isSupabaseConfigured) return { error: "notConfigured" };
  if (password.length < PASSWORD_MIN) return { error: "passwordShort" };
  if (!(await getCurrentUserId())) return { error: "link" };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: errorKey(error) };
  redirect("/");
}

export async function logOut() {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });
  }
  redirect("/");
}
