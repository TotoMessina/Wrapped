import "server-only";
import { cache } from "react";
import { isSupabaseConfigured, SUPABASE_URL } from "./supabase/env";
import { createClient } from "./supabase/server";
import type { Profile } from "./supabase/types";

export const getCurrentUserId = cache(async (): Promise<string | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
});

export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const id = await getCurrentUserId();
  if (!id) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer el perfil: ${error.message}`);
  return data;
});

export const getProfileByUsername = cache(
  async (username: string): Promise<Profile | null> => {
    if (!isSupabaseConfigured) return null;
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", username.toLowerCase())
      .maybeSingle();
    if (error) throw new Error(`No se pudo leer el perfil: ${error.message}`);
    return data;
  },
);

export function avatarUrl(path: string | null) {
  return path
    ? `${SUPABASE_URL}/storage/v1/object/public/avatars/${path}`
    : null;
}
