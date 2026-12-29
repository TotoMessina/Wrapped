import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";

/** Cantidad de notificaciones sin leer, para el número del menú. */
export async function GET() {
  let unread = 0;
  if (await getCurrentUserId()) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("unread_notifications");
    if (error) console.error("Error al contar notificaciones:", error.message);
    unread = data ?? 0;
  }
  return NextResponse.json(
    { unread },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
