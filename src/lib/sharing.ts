import "server-only";
import { cache } from "react";
import { parseFields, type CategoryField } from "./fields";
import { getCategory } from "./reviews";
import { isSupabaseConfigured } from "./supabase/env";
import { createClient } from "./supabase/server";
import type { CategoryCard, LinkKind, MemberCard } from "./supabase/types";
import { isToken, isUuid } from "./validation";

/** Categoría que abre un link secreto. Null si no existe o se anuló. */
export const getSharedCategory = cache(
  async (token: string): Promise<CategoryCard | null> => {
    if (!isSupabaseConfigured || !isToken(token)) return null;
    const supabase = await createClient(token);
    const { data, error } = await supabase.rpc("shared_category");
    if (error) throw new Error(`No se pudo abrir el link: ${error.message}`);
    return data[0] ?? null;
  },
);

/** Links de una categoría propia: { view?: token, template?: token }. */
export async function getLinks(
  categoryId: string,
): Promise<Partial<Record<LinkKind, string>>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("category_links")
    .select("*")
    .eq("category_id", categoryId);
  if (error) throw new Error(`No se pudieron leer los links: ${error.message}`);
  return Object.fromEntries(data.map((link) => [link.kind, link.token]));
}

export async function getMembers(categoryId: string): Promise<MemberCard[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("member_cards")
    .select("*")
    .eq("category_id", categoryId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(`No se pudo leer quién colabora: ${error.message}`);
  return data;
}

export type Template = {
  name: string;
  color: string;
  fields: CategoryField[];
  username: string;
};

/** `ref` es el id de una categoría visible o el código de un link. */
export async function getTemplate(ref: string): Promise<Template | null> {
  if (!isSupabaseConfigured) return null;
  let source: Omit<Template, "fields"> & { fields: unknown };
  if (isUuid(ref)) {
    const category = await getCategory(ref);
    if (!category) return null;
    source = category;
  } else if (isToken(ref)) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("template_by_token", {
      link: ref,
    });
    if (error) throw new Error(`No se pudo abrir la plantilla: ${error.message}`);
    if (!data[0]) return null;
    source = data[0];
  } else return null;
  return {
    name: source.name,
    color: source.color,
    username: source.username,
    fields: parseFields(source.fields),
  };
}
