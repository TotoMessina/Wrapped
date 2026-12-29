import "server-only";
import { getFormatter } from "next-intl/server";
import { avatarUrl, getCurrentUserId } from "./profile";
import { signImages } from "./reviews";
import { isSupabaseConfigured } from "./supabase/env";
import { createClient } from "./supabase/server";
import type {
  CategoryCard,
  CommentCard,
  FeedPhase,
  NotificationCard,
  Profile,
  ProfileSocial,
  ReviewCard,
} from "./supabase/types";

function check<T>(what: string, result: { data: T; error: unknown }) {
  if (result.error)
    throw new Error(
      `No se pudo leer ${what}: ${(result.error as { message?: string }).message}`,
    );
  return result.data as NonNullable<T>;
}

// ----------------------------------------------------------------------- Muro

export type FeedCursor = { phase: FeedPhase; at?: string; id?: string };

export type FeedItem = {
  id: string;
  phase: FeedPhase;
  title: string;
  rating: number;
  body: string;
  color: string;
  images: string[];
  username: string;
  avatar: string | null;
  categoryId: string;
  categoryName: string;
  when: string;
  likes: number;
  comments: number;
  liked: boolean;
};

export type FeedPage = { items: FeedItem[]; next: FeedCursor | null };

const PAGE = 10;
const PHASES: FeedPhase[] = ["following", "similar", "others"];

/** Una página del muro. Al agotarse una fase sigue con la próxima. */
export async function getFeed(cursor?: FeedCursor): Promise<FeedPage> {
  if (!isSupabaseConfigured) return { items: [], next: null };
  const signedIn = Boolean(await getCurrentUserId());
  const supabase = await createClient();
  let current: FeedCursor | null = cursor ?? {
    phase: signedIn ? "following" : "others",
  };
  const rows: (ReviewCard & { phase: FeedPhase })[] = [];
  while (current && rows.length < PAGE) {
    const { phase, at, id }: FeedCursor = current;
    const missing = PAGE - rows.length;
    const data: ReviewCard[] = check(
      "el muro",
      await supabase.rpc("feed", {
        phase,
        lim: missing,
        ...(at && id ? { before_at: at, before_id: id } : {}),
      }),
    );
    rows.push(...data.map((row) => ({ ...row, phase })));
    const last = data.at(-1);
    if (last && data.length === missing) {
      current = { phase, at: last.created_at, id: last.id };
    } else {
      const following: FeedPhase | undefined =
        PHASES[PHASES.indexOf(phase) + 1];
      current = following ? { phase: following } : null;
    }
  }
  const images = await signImages(rows.flatMap((row) => row.image_paths));
  const format = await getFormatter();
  return {
    next: current,
    items: rows.map((row) => ({
      id: row.id,
      phase: row.phase,
      title: row.title,
      rating: row.rating,
      body: row.body,
      color: row.color,
      images: row.image_paths.flatMap((path) => images[path] ?? []),
      username: row.username,
      avatar: avatarUrl(row.avatar_path),
      categoryId: row.category_id,
      categoryName: row.category_name,
      when: format.relativeTime(new Date(row.created_at), new Date()),
      likes: row.like_count,
      comments: row.comment_count,
      liked: row.liked,
    })),
  };
}

// ------------------------------------------------------------------- Personas

export async function getSocial(profileId: string): Promise<ProfileSocial> {
  const supabase = await createClient();
  return check(
    "el perfil",
    await supabase.rpc("profile_social", { target: profileId }),
  )[0];
}

export async function getFollowList(
  profileId: string,
  kind: "followers" | "following",
): Promise<Profile[]> {
  const supabase = await createClient();
  return check(
    "la lista",
    await supabase.rpc("follow_list", { target: profileId, kind }),
  );
}

export async function getBlocked(): Promise<Profile[]> {
  const supabase = await createClient();
  return check("los bloqueos", await supabase.rpc("blocked_profiles"));
}

export async function search(
  q: string,
): Promise<{ people: Profile[]; categories: CategoryCard[] }> {
  if (!isSupabaseConfigured) return { people: [], categories: [] };
  const supabase = await createClient();
  const [people, categories] = await Promise.all([
    q ? supabase.rpc("search_profiles", { q: q.replace(/^@/, "") }) : null,
    supabase.rpc("search_categories", { q }),
  ]);
  return {
    people: people ? check("la búsqueda", people) : [],
    categories: check("la búsqueda", categories),
  };
}

// ----------------------------------------------- Comentarios y notificaciones

/** Los últimos `limit`, del más viejo al más nuevo. */
export async function getComments(
  reviewId: string,
  limit: number,
): Promise<CommentCard[]> {
  const supabase = await createClient();
  return check(
    "los comentarios",
    await supabase
      .from("comment_cards")
      .select("*")
      .eq("review_id", reviewId)
      .order("created_at", { ascending: false })
      .limit(limit),
  ).reverse();
}

export async function getNotifications(): Promise<NotificationCard[]> {
  const supabase = await createClient();
  return check(
    "las notificaciones",
    await supabase
      .from("notification_cards")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
  );
}
