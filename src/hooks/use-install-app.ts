import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

// Chrome and Edge hand over this event when the site can be installed; Safari never does.
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let pending: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

// Registered at module load: the browser may fire the event before any component mounts.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    pending = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    pending = null;
    notify();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export type InstallHelp = "ios" | "other";

export function useInstallApp() {
  const prompt = useSyncExternalStore(
    subscribe,
    () => pending,
    () => null,
  );
  // Device facts are read after mount so the server and first client render agree.
  const [device, setDevice] = useState({ ready: false, installed: false, ios: false });

  useEffect(() => {
    const nav = window.navigator as Navigator & { standalone?: boolean };
    const ios =
      /iphone|ipad|ipod/i.test(nav.userAgent) ||
      (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
    const standalone = window.matchMedia("(display-mode: standalone)");
    const read = () =>
      setDevice({ ready: true, installed: standalone.matches || nav.standalone === true, ios });
    read();
    standalone.addEventListener("change", read);
    window.addEventListener("appinstalled", read);
    return () => {
      standalone.removeEventListener("change", read);
      window.removeEventListener("appinstalled", read);
    };
  }, []);

  // Resolves to the instructions to show when the browser has no install dialog of its own.
  const install = useCallback(async (): Promise<InstallHelp | null> => {
    if (!prompt) return device.ios ? "ios" : "other";
    await prompt.prompt();
    await prompt.userChoice;
    pending = null;
    notify();
    return null;
  }, [prompt, device.ios]);

  return { available: device.ready && !device.installed, install };
}
