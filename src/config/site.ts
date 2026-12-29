/** El nombre de la app vive solo acá. */
export const APP_NAME = "Wrapped";

/** Acepta la dirección sin https:// y con espacios o barras de más. */
function cleanUrl(value: string) {
  const url = value.trim().replace(/\/+$/, "");
  return !url || /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

/** Sin configurar, usa la dirección que da Vercel. */
export const SITE_URL =
  cleanUrl(process.env.NEXT_PUBLIC_SITE_URL ?? "") ||
  cleanUrl(process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL ?? "") ||
  "http://localhost:3000";

export const APP_TIME_ZONE = "America/Argentina/Buenos_Aires";
