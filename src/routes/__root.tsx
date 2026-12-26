import { useEffect } from "react";
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { PRIMARY_SITE_HOST, isGrokPlatformHost } from "@/lib/site-origin";
import appCss from "../styles.css?url";

const APP_NAME = "Gobinda Jewellers";

function publicShareHost(): string {
  const raw = String(import.meta.env.VITE_PUBLIC_HOSTNAME ?? "").trim();
  const host = raw.split(",")[0]?.trim().split(":")[0]?.toLowerCase() ?? "";
  if (host === PRIMARY_SITE_HOST || host === "www." + PRIMARY_SITE_HOST) return host;
  if (host && isGrokPlatformHost(host)) return PRIMARY_SITE_HOST;
  if (!host || !/^[a-z0-9.-]+$/.test(host) || !host.includes(".")) return PRIMARY_SITE_HOST;
  if (host === "vercel.app" || host.endsWith(".vercel.app")) return PRIMARY_SITE_HOST;
  if (host === "vercel.com" || host.endsWith(".vercel.com")) return PRIMARY_SITE_HOST;
  return host;
}

export const Route = createRootRoute({
  head: () => {
    const host = publicShareHost();
    const xBanner = host ? "https://" + host + "/x-banner.jpg" : undefined;
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
        { title: APP_NAME },
        {
          name: "description",
          content:
            "Explore gold and silver jewellery from Gobinda Jewellers in Baisi, Purnea. Browse our collection, see metal rates and contact the store.",
        },
        { name: "theme-color", content: "#f7f1eb" },
        { name: "application-name", content: "GJewels" },
        { name: "apple-mobile-web-app-title", content: "GJewels" },
        ...(xBanner ? [{ property: "x:game:image", content: xBanner }] : []),
      ],
      links: [
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        { rel: "stylesheet", href: appCss },
        { rel: "manifest", href: "/__grok/manifest.webmanifest" },
        { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
      ],
      scripts: [],
    };
  },
  component: RootDocument,
});

function RootDocument() {
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    const timer = window.setTimeout(() => {
      void navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => undefined);
    }, 700);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="bg-ink font-sans text-ivory antialiased">
        <PreviewHostBridge />
        <AuthProvider>
          <Outlet />
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  );
}
