"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUserId } from "@/lib/profile";
import { getFeed, type FeedCursor, type FeedPage } from "@/lib/social";
import { createClient } from "@/lib/supabase/server";
import type { ReportTarget } from "@/lib/supabase/types";
import {
  COMMENT_MAX,
  isUuid,
  REPORT_NOTE_MAX,
  REPORT_REASONS,
  text,
} from "@/lib/validation";

type Result = { error?: string };
type DbError = { code?: string; message: string } | null;

/** Repetir algo ya hecho no es un error; lo prohibido por permisos, sí. */
function toResult(what: string, error: DbError): Result {
  if (!error || error.code === "23505") return {};
  if (error.code === "42501" || error.code === "23503")
    return { error: "notAllowed" };
  console.error(`Error al ${what}:`, error.message);
  return { error: "unknown" };
}

/** Los argumentos llegan del navegador: se validan aunque estén tipados. */
async function start(id: unknown) {
  const userId = await getCurrentUserId();
  if (!userId) return { error: "session" } as const;
  if (typeof id !== "string" || !isUuid(id))
    return { error: "unknown" } as const;
  return { userId, supabase: await createClient() };
}

export async function loadFeed(cursor: FeedCursor): Promise<FeedPage> {
  const { phase, at, id } = cursor ?? {};
  const valid =
    ["following", "similar", "others"].includes(phase) &&
    ((at === undefined && id === undefined) ||
      (typeof at === "string" &&
        !isNaN(Date.parse(at)) &&
        typeof id === "string" &&
        isUuid(id)));
  return valid ? getFeed({ phase, at, id }) : { items: [], next: null };
}

export async function setLike(
  reviewId: string,
  liked: boolean,
): Promise<Result> {
  const context = await start(reviewId);
  if ("error" in context) return { error: context.error };
  const { supabase, userId } = context;
  const { error } = liked
    ? await supabase.from("likes").insert({ review_id: reviewId })
    : await supabase
        .from("likes")
        .delete()
        .eq("review_id", reviewId)
        .eq("user_id", userId);
  return toResult("guardar el me gusta", error);
}

export async function setFollow(
  profileId: string,
  follow: boolean,
): Promise<Result> {
  const context = await start(profileId);
  if ("error" in context) return { error: context.error };
  const { supabase, userId } = context;
  const { error } = follow
    ? await supabase.from("follows").insert({ following_id: profileId })
    : await supabase
        .from("follows")
        .delete()
        .eq("follower_id", userId)
        .eq("following_id", profileId);
  revalidatePath("/", "layout");
  return toResult("seguir", error);
}

export async function setBlock(
  profileId: string,
  block: boolean,
): Promise<{ error: string } | void> {
  const context = await start(profileId);
  if ("error" in context) return { error: context.error! };
  const { supabase, userId } = context;
  const { error } = block
    ? await supabase.from("blocks").insert({ blocked_id: profileId })
    : await supabase
        .from("blocks")
        .delete()
        .eq("blocker_id", userId)
        .eq("blocked_id", profileId);
  const result = toResult("bloquear", error);
  if (result.error) return { error: result.error };
  revalidatePath("/", "layout");
}

export async function addComment(
  reviewId: string,
  body: string,
): Promise<Result> {
  const context = await start(reviewId);
  if ("error" in context) return { error: context.error };
  const clean = typeof body === "string" ? body.trim() : "";
  if (!clean || clean.length > COMMENT_MAX) return { error: "comment" };
  const { error } = await context.supabase
    .from("comments")
    .insert({ review_id: reviewId, body: clean });
  if (!error) revalidatePath(`/r/${reviewId}`);
  return toResult("comentar", error);
}

export async function deleteComment(
  commentId: string,
  reviewId: string,
): Promise<{ error: string } | void> {
  const context = await start(commentId);
  if ("error" in context) return { error: context.error! };
  const { error } = await context.supabase
    .from("comments")
    .delete()
    .eq("id", commentId);
  if (error) return { error: toResult("borrar", error).error ?? "unknown" };
  if (isUuid(reviewId)) revalidatePath(`/r/${reviewId}`);
}

export async function sendReport(
  type: ReportTarget,
  id: string,
  form: FormData,
): Promise<Result> {
  const context = await start(id);
  if ("error" in context) return { error: context.error };
  const reason = text(form, "reason");
  if (!REPORT_REASONS.some((item) => item === reason))
    return { error: "reason" };
  if (!["profile", "review", "comment"].includes(type))
    return { error: "unknown" };
  const { error } = await context.supabase.from("reports").insert({
    target_type: type,
    target_id: id,
    reason,
    note: text(form, "note").trim().slice(0, REPORT_NOTE_MAX),
  });
  return toResult("reportar", error);
}

export async function markNotificationsRead() {
  if (!(await getCurrentUserId())) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_notifications_read");
  if (error) console.error("Error al marcar como leído:", error.message);
}
