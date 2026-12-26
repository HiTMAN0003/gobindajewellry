export const bucket = "gobinda-jewels-media";
export function getPublicImageUrl(key: string) {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  if (!endpoint) throw new Error("Neon Object Storage endpoint is missing.");
  return `${endpoint.replace(/\/+$/, "")}/${bucket}/${key
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}
