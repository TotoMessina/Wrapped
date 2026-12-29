import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "./supabase/env";
import { createClient } from "./supabase/server";
import type { CategoryCard, ReviewCard } from "./supabase/types";
import { isUuid } from "./validation";

export const REVIEWS_PAGE = 30;
export const MAX_PAGES = 30;

/** Lee ?paginas= y lo limita a un rango razonable. */
export const pageCount = (value: unknown) =>
  Math.min(Math.max(Math.trunc(Number(value)) || 1, 1), MAX_PAGES);

// Los permisos los aplica la base: lo que no se puede ver, no llega.

export const getCategory = cache(
  async (id: string): Promise<CategoryCard | null> => {
    if (!isSupabaseConfigured || !isUuid(id)) return null;
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("category_cards")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(`No se pudo leer la categoría: ${error.message}`);
    return data;
  },
);

/** Categorías propias y en las que colabora, las que pueda ver quien mira. */
export async function getCategoriesOf(
  profileId: string,
): Promise<CategoryCard[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("profile_categories", {
    target: profileId,
  });
  if (error) throw new Error(`No se pudieron leer categorías: ${error.message}`);
  return data;
}

export const getReview = cache(
  async (id: string, shareToken?: string): Promise<ReviewCard | null> => {
    if (!isSupabaseConfigured || !isUuid(id)) return null;
    const supabase = await createClient(shareToken);
    const { data, error } = await supabase
      .from("review_cards")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(`No se pudo leer la reseña: ${error.message}`);
    return data;
  },
);

export async function getReviewsIn(
  categoryId: string,
  limit: number,
  shareToken?: string,
): Promise<ReviewCard[]> {
  const supabase = await createClient(shareToken);
  const { data, error } = await supabase
    .from("review_cards")
    .select("*")
    .eq("category_id", categoryId)
    .order("reviewed_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`No se pudieron leer reseñas: ${error.message}`);
  return data;
}

/** Links temporales (1 hora) para fotos del bucket privado. */
export async function signImages(
  paths: string[],
  shareToken?: string,
): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const supabase = await createClient(shareToken);
  const { data, error } = await supabase.storage
    .from("reviews")
    .createSignedUrls(paths, 3600);
  if (error) {
    console.error("Error al firmar fotos:", error.message);
    return {};
  }
  return Object.fromEntries(
    data.flatMap((item) =>
      item.path && item.signedUrl ? [[item.path, item.signedUrl]] : [],
    ),
  );
}
