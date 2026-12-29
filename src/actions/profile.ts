"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { removePhotos, splitPhotos } from "@/lib/photos";
import { getCurrentProfile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import {
  AVATAR_MAX_BYTES,
  BIO_MAX,
  cleanUsername,
  DISPLAY_NAME_MAX,
  text,
  USERNAME_PATTERN,
} from "@/lib/validation";

export type ProfileState = {
  error?: string;
  saved?: boolean;
  values?: { username: string; displayName: string; bio: string };
};

export async function updateProfile(
  _: ProfileState,
  form: FormData,
): Promise<ProfileState> {
  const values = {
    username: cleanUsername(text(form, "username")),
    displayName: text(form, "displayName").trim(),
    bio: text(form, "bio").replace(/\r\n/g, "\n").trim(),
  };
  const fail = (error: string) => ({ error, values });

  const profile = await getCurrentProfile();
  if (!profile) return fail("session");
  if (!USERNAME_PATTERN.test(values.username)) return fail("username");
  if (!values.displayName || values.displayName.length > DISPLAY_NAME_MAX)
    return fail("displayName");
  if (values.bio.length > BIO_MAX) return fail("bio");

  const supabase = await createClient();
  const bucket = supabase.storage.from("avatars");
  let avatarPath = profile.avatar_path;

  const photo = form.get("photo");
  if (photo instanceof File && photo.size > 0) {
    if (photo.type !== "image/jpeg" || photo.size > AVATAR_MAX_BYTES)
      return fail("photo");
    avatarPath = `${profile.id}/${crypto.randomUUID()}.jpg`;
    const { error } = await bucket.upload(avatarPath, photo, {
      contentType: "image/jpeg",
      cacheControl: "31536000",
    });
    if (error) {
      console.error("Error al subir la foto:", error.message);
      return fail("photo");
    }
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      username: values.username,
      display_name: values.displayName,
      bio: values.bio,
      avatar_path: avatarPath,
    })
    .eq("id", profile.id);

  // Queda una sola foto: la nueva si se guardó, la anterior si falló.
  if (avatarPath !== profile.avatar_path) {
    const unused = error ? avatarPath : profile.avatar_path;
    if (unused) await bucket.remove([unused]);
  }
  if (error) {
    if (error.code === "23505") return fail("usernameTaken");
    console.error("Error al guardar el perfil:", error.message);
    return fail("unknown");
  }

  revalidatePath("/", "layout");
  return { saved: true, values };
}

export async function deleteAccount(
  _: ProfileState,
  form: FormData,
): Promise<ProfileState> {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "session" };
  if (cleanUsername(text(form, "confirm")) !== profile.username)
    return { error: "deleteConfirm" };

  const supabase = await createClient();
  // Fotos que otras personas cargaron en mis categorías.
  const { data: paths, error: readError } =
    await supabase.rpc("my_category_photos");
  if (readError) {
    console.error("Error al leer las fotos:", readError.message);
    return { error: "unknown" };
  }
  if (await removePhotos(supabase, splitPhotos(paths, profile.id).others))
    return { error: "unknown" };
  for (const name of ["avatars", "reviews"]) {
    const bucket = supabase.storage.from(name);
    // Se listan de a tandas y se borran hasta vaciar la carpeta propia.
    for (let round = 0; round < 100; round++) {
      const { data, error } = await bucket.list(profile.id, { limit: 100 });
      const failed =
        error ??
        (data.length
          ? (await bucket.remove(data.map((f) => `${profile.id}/${f.name}`)))
              .error
          : null);
      if (failed) {
        console.error("Error al borrar las fotos:", failed.message);
        return { error: "unknown" };
      }
      if (data!.length < 100) break;
    }
  }
  const { error } = await supabase.rpc("delete_own_account");
  if (error) {
    console.error("Error al eliminar la cuenta:", error.message);
    return { error: "unknown" };
  }
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
