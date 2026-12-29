"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import {
  COLORS,
  normalizeTopic,
  SUGGESTED_CATEGORIES,
  type Color,
} from "@/config/categories";
import { validateFields } from "@/lib/fields";
import { removePhotos, splitPhotos } from "@/lib/photos";
import { getCurrentProfile } from "@/lib/profile";
import { getCategory } from "@/lib/reviews";
import { createClient } from "@/lib/supabase/server";
import type { Visibility } from "@/lib/supabase/types";
import { CATEGORY_NAME_MAX, text } from "@/lib/validation";

export type FormResult = { error: string };

const VISIBILITIES: Visibility[] = ["private", "friends", "public"];

export async function saveCategory(form: FormData): Promise<FormResult> {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "session" };

  const id = text(form, "id");
  const name = text(form, "name").trim().replace(/\s+/g, " ");
  const color = text(form, "color") as Color;
  const visibility = text(form, "visibility") as Visibility;
  if (!name || name.length > CATEGORY_NAME_MAX)
    return { error: "categoryName" };
  if (!COLORS.includes(color) || !VISIBILITIES.includes(visibility))
    return { error: "unknown" };
  const result = validateFields(text(form, "fields"));
  if ("error" in result) return result;

  if (id) {
    const current = await getCategory(id);
    if (current?.owner_id !== profile.id) return { error: "gone" };
  }

  const t = await getTranslations("categories");
  const normalized = normalizeTopic(name);
  const topic =
    SUGGESTED_CATEGORIES.find((key) => normalizeTopic(t(key)) === normalized) ??
    (normalized || name);
  const values = { name, topic, color, visibility, fields: result.fields };

  const supabase = await createClient();
  const { data, error } = id
    ? await supabase
        .from("categories")
        .update(values)
        .eq("id", id)
        .select("id")
        .maybeSingle()
    : await supabase
        .from("categories")
        .insert(values)
        .select("id")
        .maybeSingle();
  if (error) {
    if (error.code === "23505") return { error: "categoryTaken" };
    console.error("Error al guardar la categoría:", error.message);
    return { error: "unknown" };
  }
  if (!data) return { error: "gone" };
  revalidatePath("/", "layout");
  redirect(`/c/${data.id}`);
}

export async function deleteCategory(id: string): Promise<FormResult> {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "session" };
  const category = await getCategory(id);
  if (category?.owner_id !== profile.id) return { error: "gone" };

  const supabase = await createClient();
  const { data: paths, error: readError } = await supabase.rpc(
    "my_category_photos",
    { target: id },
  );
  if (readError) {
    console.error("Error al leer las fotos:", readError.message);
    return { error: "unknown" };
  }
  const photos = splitPhotos(paths, profile.id);
  if (await removePhotos(supabase, photos.others)) return { error: "unknown" };
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    console.error("Error al eliminar la categoría:", error.message);
    return { error: "unknown" };
  }
  await removePhotos(supabase, photos.own);

  revalidatePath("/", "layout");
  redirect(`/u/${profile.username}`);
}
