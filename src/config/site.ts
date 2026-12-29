/** El nombre de la app vive solo acá. */
export const APP_NAME = "Wrapped";

const vercelHost = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;

/** Sin configurar, usa la dirección que da Vercel. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (vercelHost ? `https://${vercelHost}` : "http://localhost:3000")
).replace(/\/$/, "");

export const APP_TIME_ZONE = "America/Argentina/Buenos_Aires";
