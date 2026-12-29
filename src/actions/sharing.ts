"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUserId, getProfileByUsername } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import type { LinkKind } from "@/lib/supabase/types";
import { cleanUsername, isUuid } from "@/lib/validation";
import type { FormResult } from "./categories";

type Result = FormResult | void;
type DbError = { code?: string; message: string } | null;

async function start(...ids: unknown[]) {
  const userId = await getCurrentUserId();
  if (!userId) return { error: "session" } as const;
  if (!ids.every((id) => typeof id === "string" && isUuid(id)))
    return { error: "unknown" } as const;
  return { userId, supabase: await createClient() };
}

function finish(what: string, error: DbError): Result {
  if (error) {
    if (error.code === "42501") return { error: "gone" };
    console.error(`Error al ${what}:`, error.message);
    return { error: "unknown" };
  }
  revalidatePath("/", "layout");
}

export async function createLink(
  categoryId: string,
  kind: LinkKind,
): Promise<Result> {
  const context = await start(categoryId);
  if ("error" in context) return { error: context.error! };
  const { error } = await context.supabase
    .from("category_links")
    .insert({ category_id: categoryId, kind });
  // Si ya existía (por ejemplo, por un doble clic), sirve el que está.
  return finish("crear el link", error?.code === "23505" ? null : error);
}

export async function revokeLink(
  categoryId: string,
  kind: LinkKind,
): Promise<Result> {
  const context = await start(categoryId);
  if ("error" in context) return { error: context.error! };
  const { error } = await context.supabase
    .from("category_links")
    .delete()
    .eq("category_id", categoryId)
    .eq("kind", kind);
  return finish("anular el link", error);
}

export async function inviteMember(
  categoryId: string,
  username: string,
): Promise<Result> {
  const context = await start(categoryId);
  if ("error" in context) return { error: context.error! };
  const person = await getProfileByUsername(cleanUsername(String(username)));
  if (!person) return { error: "noUser" };
  if (person.id === context.userId) return { error: "inviteSelf" };
  const { error } = await context.supabase
    .from("category_members")
    .insert({ category_id: categoryId, user_id: person.id });
  if (error?.code === "23505") return { error: "alreadyInvited" };
  if (error?.code === "42501") return { error: "notAllowed" };
  return finish("invitar", error);
}

export async function removeMember(
  categoryId: string,
  memberId: string,
): Promise<Result> {
  const context = await start(categoryId, memberId);
  if ("error" in context) return { error: context.error! };
  const { error } = await context.supabase
    .from("category_members")
    .delete()
    .eq("category_id", categoryId)
    .eq("user_id", memberId);
  return finish("quitar a la persona", error);
}

export async function acceptInvite(categoryId: string): Promise<Result> {
  const context = await start(categoryId);
  if ("error" in context) return { error: context.error! };
  const { error } = await context.supabase
    .from("category_members")
    .update({ status: "accepted" })
    .eq("category_id", categoryId)
    .eq("user_id", context.userId);
  return finish("aceptar", error);
}

/** Rechaza la invitación o deja de colaborar. */
export async function leaveCategory(categoryId: string): Promise<Result> {
  const context = await start(categoryId);
  if ("error" in context) return { error: context.error! };
  const result = await removeMember(categoryId, context.userId);
  // La categoría puede dejar de ser visible: se vuelve al inicio.
  return result ?? redirect("/");
}
