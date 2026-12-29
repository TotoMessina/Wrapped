import { APP_TIME_ZONE } from "@/config/site";

/** Fecha de hoy (AAAA-MM-DD) en la zona horaria de la app. */
export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIME_ZONE }).format();

/** Tope para no rechazar a quien ya está en el día siguiente. */
export const latestDate = () =>
  new Date(Date.now() + 14 * 3600 * 1000).toISOString().slice(0, 10);
