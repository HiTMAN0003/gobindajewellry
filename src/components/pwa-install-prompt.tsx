import { useEffect, useState } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISSED_KEY = "gobinda-pwa-install-dismissed-v1";

function rememberInstall(value: string) {
  try {
    localStorage.setItem(DISMISSED_KEY, value);
  } catch {
    /* Storage can be disabled. */
  }
}

export function PwaInstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    if (
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone
    )
      return;
    try {
      if (localStorage.getItem(DISMISSED_KEY)) return;
    } catch {
      /* Use tab state. */
    }
    if (
      /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    )
      setVisible(true);
    const before = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
      setVisible(true);
    };
    const installed = () => {
      rememberInstall("installed");
      setVisible(false);
      setInstallEvent(null);
    };
    window.addEventListener("beforeinstallprompt", before);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", before);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  async function install() {
    if (!installEvent) return;
    setVisible(false);
    try {
      await installEvent.prompt();
      const { outcome } = await installEvent.userChoice;
      rememberInstall(outcome === "accepted" ? "installed" : "dismissed");
    } catch {
      /* Another page can consume the one-shot install event. */
    } finally {
      setInstallEvent(null);
    }
  }

  if (offline)
    return (
      <p role="status" className="offline-notice">
        Offline. Reconnect to check current rates and stock.
      </p>
    );
  if (!visible) return null;
  return (
    <aside
      aria-label="Install GJewels"
      className="wrap my-6 flex flex-wrap items-center justify-center gap-3"
    >
      <p className="text-sm">Add GJewels to your home screen</p>
      {installEvent ? (
        <button className="btn btn-gold" type="button" onClick={install}>
          Install
        </button>
      ) : (
        <a className="btn btn-gold" href="/?install=1&platform=ios">
          View installation steps
        </a>
      )}
      <button
        className="btn btn-outline"
        type="button"
        onClick={() => {
          rememberInstall("dismissed");
          setVisible(false);
          setInstallEvent(null);
        }}
      >
        Dismiss
      </button>
    </aside>
  );
}
