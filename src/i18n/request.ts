import { getRequestConfig } from "next-intl/server";
import { APP_TIME_ZONE } from "@/config/site";

// Para sumar inglés: agregar messages/en.json y elegir acá el idioma.
export default getRequestConfig(async () => ({
  locale: "es",
  timeZone: APP_TIME_ZONE,
  messages: (await import("../../messages/es.json")).default,
}));
