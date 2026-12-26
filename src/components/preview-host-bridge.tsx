/**
 * Mount once in `__root.tsx` so the Grok preview chrome can drive navigation
 * (and later receive registered routes). Noops when the app is not embedded.
 */

import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
export function PreviewHostBridge() {
  const router = useRouter();

  useEffect(() => {
    if (window.parent === window) return;
    let disposed = false,
      cleanup: (() => void) | undefined;
    void import("@/lib/preview-host-bridge").then(
      ({ installPreviewHostBridge, collectRoutePathsFromTree }) => {
        if (disposed) return;
        cleanup = installPreviewHostBridge({
          navigate: (path) => {
            router.history.push(path);
          },
          getRoutePaths: () => collectRoutePathsFromTree(router.routeTree),
        });
      },
    );
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [router]);

  return null;
}
