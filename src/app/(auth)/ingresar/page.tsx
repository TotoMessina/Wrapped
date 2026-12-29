import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUserId } from "@/lib/profile";
import { safeReturn } from "@/lib/validation";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("auth"))("loginSubmit") };
}

export default async function Page({ searchParams }: PageProps<"/ingresar">) {
  const { error, volver } = await searchParams;
  const next = safeReturn(volver);
  if (await getCurrentUserId()) redirect(next);
  return (
    <AuthForm mode="login" next={next} initialError={error === "link" ? "link" : undefined} />
  );
}
