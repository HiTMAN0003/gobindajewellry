import { createServerFn } from "@tanstack/react-start";
import { getSql } from "@/lib/db";
import { readStorefront } from "./catalog.server";
import { getPublicImageUrl } from "./public-image.server";
export const getStorefront = createServerFn({ method: "GET" }).handler(async () =>
  readStorefront(await getSql(), process.env.AWS_ENDPOINT_URL_S3 ? getPublicImageUrl : undefined),
);
