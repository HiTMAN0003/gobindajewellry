import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";
import { getPublicImageUrl } from "@/lib/server/public-image.server";
import { readMedia } from "@/lib/server/media.server";
export const Route = createFileRoute("/api/media/$id")({
  server: {
    handlers: {
      GET: async ({ params, request }) =>
        readMedia(
          await getSql(),
          params.id,
          new URL(request.url).searchParams.get("size") === "thumb",
          getPublicImageUrl,
        ),
    },
  },
});
