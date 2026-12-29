import type { MetadataRoute } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { APP_NAME } from "@/config/site";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const t = await getTranslations("meta");
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    description: t("description"),
    id: "/",
    start_url: "/",
    scope: "/",
    lang: await getLocale(),
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
