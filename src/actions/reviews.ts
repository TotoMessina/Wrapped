"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { latestDate } from "@/lib/dates";
import { isValidValue, parseFields, parseValues } from "@/lib/fields";
import { getCurrentUserId } from "@/lib/profile";
import { removePhotos, splitPhotos } from "@/lib/photos";
import { getCategory, getReview } from "@/lib/reviews";
import { createClient } from "@/lib/supabase/server";
import {
  BODY_MAX,
  IMAGE_MAX_BYTES,
  IMAGES_MAX,
  isDate,
  text,
  TITLE_MAX,
} from "@/lib/validation";
import type { FormResult } from "./categories";

export async function saveReview(form: FormData): Promise<FormResult> {
  const userId = await getCurrentUserId();
  if (!userId) return { error: "session" };

  const id = text(form, "id");
  const current = id ? await getReview(id) : null;
  if (id && current?.author_id !== userId) return { error: "gone" };
  const category = await getCategory(
    current?.category_id ?? text(form, "categoryId"),
  );
  if (!category?.can_write) return { error: "gone" };

  const title = text(form, "title").trim();
  const rating = Number(text(form, "rating"));
  const reviewedOn = text(form, "reviewedOn");
  const body = text(form, "body").replace(/\r\n/g, "\n").trim();
  if (!title || title.length > TITLE_MAX) return { error: "title" };
  if (!(rating >= 0.5 && rating <= 5 && Number.isInteger(rating * 2)))
    return { error: "rating" };
  if (
    !isDate(reviewedOn) ||
    reviewedOn < "1900-01-01" ||
    reviewedOn > latestDate()
  )
    return { error: "date" };
  if (body.length > BODY_MAX) return { error: "body" };

  const previous = parseValues(current?.field_values);
  const values: Record<string, string> = {};
  for (const field of parseFields(category.fields)) {
    const value = text(form, `field-${field.id}`).trim();
    if (!value) continue;
    if (!isValidValue(field, value, previous[field.id]))
      return { error: "fieldValue" };
    values[field.id] = value;
  }

  const before = current?.image_paths ?? [];
  const requested = form.getAll("keep");
  const kept = before.filter((path) => requested.includes(path));
  const photos = form
    .getAll("photos")
    .filter((item): item is File => item instanceof File && item.size > 0);
  if (
    kept.length + photos.length > IMAGES_MAX ||
    photos.some((p) => p.type !== "image/jpeg" || p.size > IMAGE_MAX_BYTES)
  )
    return { error: "photos" };

  const supabase = await createClient();
  const bucket = supabase.storage.from("reviews");
  const uploaded: string[] = [];
  for (const photo of photos) {
    const path = `${userId}/${crypto.randomUUID()}.jpg`;
    const { error } = await bucket.upload(path, photo, {
      contentType: "image/jpeg",
    });
    if (error) {
      console.error("Error al subir una foto:", error.message);
      if (uploaded.length) await bucket.remove(uploaded);
      return { error: "photos" };
    }
    uploaded.push(path);
  }

  const row = {
    title,
    rating,
    reviewed_on: reviewedOn,
    body,
    field_values: values,
    image_paths: [...kept, ...uploaded],
  };
  const { data, error } = current
    ? await supabase
        .from("reviews")
        .update(row)
        .eq("id", current.id)
        .select("id")
        .maybeSingle()
    : await supabase
        .from("reviews")
        .insert({ ...row, category_id: category.id })
        .select("id")
        .maybeSingle();

  if (error || !data) {
    if (error) console.error("Error al guardar la reseña:", error.message);
    if (uploaded.length) await bucket.remove(uploaded);
    return { error: error ? "unknown" : "gone" };
  }
  const dropped = before.filter((path) => !kept.includes(path));
  if (dropped.length) await bucket.remove(dropped);

  revalidatePath("/", "layout");
  redirect(`/r/${data.id}`);
}

export async function deleteReview(id: string): Promise<FormResult> {
  const userId = await getCurrentUserId();
  if (!userId) return { error: "session" };
  const review = await getReview(id);
  if (
    !review ||
    (review.author_id !== userId && review.category_owner_id !== userId)
  )
    return { error: "gone" };

  const supabase = await createClient();
  const photos = splitPhotos(review.image_paths, userId);
  if (await removePhotos(supabase, photos.others)) return { error: "unknown" };
  const { error } = await supabase.from("reviews").delete().eq("id", id);
  if (error) {
    console.error("Error al eliminar la reseña:", error.message);
    return { error: "unknown" };
  }
  await removePhotos(supabase, photos.own);

  revalidatePath("/", "layout");
  redirect(`/c/${review.category_id}`);
}
