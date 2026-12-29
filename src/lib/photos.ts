import "server-only";
import type { createClient } from "./supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * El permiso para borrar fotos ajenas depende de que la reseña exista, así que
 * esas se borran antes que la reseña. Las propias, después: si algo falla,
 * quedan privadas y sin uso en lugar de faltar.
 */
export const splitPhotos = (paths: string[], userId: string) => ({
  own: paths.filter((path) => path.startsWith(`${userId}/`)),
  others: paths.filter((path) => !path.startsWith(`${userId}/`)),
});

/** Devuelve true si algo falló. */
export async function removePhotos(supabase: Client, paths: string[]) {
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabase.storage
      .from("reviews")
      .remove(paths.slice(i, i + 100));
    if (error) {
      console.error("Error al borrar fotos:", error.message);
      return true;
    }
  }
  return false;
}
