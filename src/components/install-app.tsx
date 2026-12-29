"use client";

import { useTranslations } from "next-intl";
import { useEffect, useSyncExternalStore } from "react";
import { buttonClass } from "./ui";

type InstallEvent = Event & { prompt: () => Promise<unknown> };

// El navegador avisa una sola vez, a veces antes de abrir la página que tiene
// el botón: se guarda acá y se comparte.
let installEvent: InstallEvent | null = null;
const listeners = new Set<() => void>();
function setInstallEvent(event: InstallEvent | null) {
  installEvent = event;
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Va en toda la app: activa la pantalla sin conexión y espera el aviso. */
export function AppSetup() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .catch((error) => console.error("Sin pantalla sin conexión:", error));
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallEvent);
    };
    const onInstalled = () => setInstallEvent(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return null;
}

type Mode = "installed" | "prompt" | "ios" | "manual";

function getMode(): Mode {
  if (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone
  )
    return "installed";
  if (installEvent) return "prompt";
  // Los iPad se presentan como Mac, pero con pantalla táctil.
  const isIos =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return isIos ? "ios" : "manual";
}

export function InstallSection() {
  const t = useTranslations("install");
  const mode = useSyncExternalStore(subscribe, getMode, () => "installed");
  if (mode === "installed") return null;
  return (
    <section className="mt-12 border-t border-line pt-8">
      <h2 className="font-display text-xl font-bold">{t("title")}</h2>
      <p className="mt-1 text-muted">{t(mode)}</p>
      {mode === "prompt" && (
        <button
          type="button"
          className={`mt-4 ${buttonClass.secondary}`}
          onClick={() => {
            // Cada aviso sirve una sola vez.
            void installEvent?.prompt();
            setInstallEvent(null);
          }}
        >
          {t("button")}
        </button>
      )}
    </section>
  );
}
