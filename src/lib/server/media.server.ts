import type { Sql } from "@/lib/db";
export async function readMedia(
  sql: Sql,
  id: string,
  thumb: boolean,
  url: (key: string) => string,
) {
  const missing = () =>
    new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!/^[a-z0-9_-]+$/i.test(id)) return missing();
  const [row] = await sql.query<{ key: string | null; mime: string; body: string | null }>(
    `select
 case when $2 then coalesce(nullif(thumb_object_key,''),object_key) else object_key end as key,
 case when $2 and nullif(thumb_body,'') is not null then coalesce(thumb_mime,'image/webp') else mime end as mime,
 case when nullif(object_key,'') is not null or ($2 and nullif(thumb_object_key,'') is not null) then null
 when $2 then coalesce(nullif(thumb_body,''),body) else body end as body from house_media where id=$1`,
    [id, thumb],
  );
  if (!row) return missing();
  const headers = new Headers({ "Cache-Control": "public, max-age=300, s-maxage=3600" });
  if (row.key) {
    headers.set("Location", url(row.key));
    return new Response(null, { status: 302, headers });
  }
  if (!row.body) return missing();
  headers.set("Content-Type", row.mime || "image/jpeg");
  return new Response(Buffer.from(row.body, "base64"), { headers });
}
