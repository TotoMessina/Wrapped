import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { SITE_URL } from "@/config/site";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/** Destino de los links que llegan por email. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  // Lista cerrada: evita que un link redirija a otro sitio.
  const next =
    params.get("next") === "/nueva-contrasena" || type === "recovery"
      ? "/nueva-contrasena"
      : "/";

  let ok = false;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    if (code) {
      ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
    } else if (tokenHash && type) {
      ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash }))
        .error;
    }
  }
  return NextResponse.redirect(
    `${SITE_URL}${ok ? next : "/ingresar?error=link"}`,
  );
}
