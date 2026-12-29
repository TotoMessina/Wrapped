import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";
import type { Database } from "./types";

/** Con `shareToken`, la base también deja ver lo que abre ese link secreto. */
export async function createClient(shareToken?: string) {
  const cookieStore = await cookies();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    global: shareToken ? { headers: { "x-share-token": shareToken } } : {},
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Los Server Components no pueden escribir cookies; lo hace proxy.ts.
        }
      },
    },
  });
}
