import type { Sql } from "@/lib/db";
import {
  CATEGORIES,
  audiencesOf,
  categoriesOf,
  type Jewellery,
  type Storefront,
} from "@/lib/types";
export const HERO_DEFAULT = [
  "/images/hero-1.jpg",
  "/images/hero-2.jpg",
  "/images/hero-3.jpg",
  "/images/hero-4.jpg",
  "/images/hero-5.jpg",
];

export const SEED: Jewellery[] = [
  {
    id: "j1",
    name: "Sona Temple Haar",
    metal: "gold",
    cat: "Necklaces",
    audience: "women",
    description: "Hand-finished temple necklace.",
    images: ["/images/gold-temple-necklace.jpg"],
    featured: true,
    sortOrder: 1,
  },
  {
    id: "j2",
    name: "Kundan Bridal Suite",
    metal: "gold",
    cat: "Bridal Jewellery",
    audience: "women",
    description: "Bridal set finished in the house workshop.",
    images: ["/images/gold-bridal-set.jpg"],
    featured: true,
    sortOrder: 2,
  },
  {
    id: "j3",
    name: "Chandbali Jhumkas",
    metal: "gold",
    cat: "Earrings",
    audience: "women",
    description: "Classic chandbali jhumkas.",
    images: ["/images/gold-jhumkas.jpg"],
    featured: true,
    sortOrder: 3,
  },
  {
    id: "j4",
    name: "Lakshmi Temple Bangles",
    metal: "gold",
    cat: "Bangles",
    audience: "women",
    description: "Temple-work bangles.",
    images: ["/images/gold-bangles.jpg"],
    featured: true,
    sortOrder: 4,
  },
  {
    id: "j5",
    name: "House Mangalsutra",
    metal: "gold",
    cat: "Necklaces",
    audience: "women",
    description: "Black-bead mangalsutra.",
    images: ["/images/gold-mangalsutra.jpg"],
    featured: true,
    sortOrder: 5,
  },
  {
    id: "j6",
    name: "Chandi Tribal Haar",
    metal: "silver",
    cat: "Necklaces",
    audience: "women",
    description: "Heavy silver haar.",
    images: ["/images/silver-necklace.jpg"],
    featured: true,
    sortOrder: 6,
  },
  {
    id: "j7",
    name: "Polki Halo Ring",
    metal: "gold",
    cat: "Rings",
    audience: "women",
    description: "Polki halo ring.",
    images: ["/images/gold-ring.jpg"],
    featured: false,
    sortOrder: 7,
  },
  {
    id: "j8",
    name: "Heritage Link Bracelet",
    metal: "gold",
    cat: "Bracelets",
    audience: "men",
    description: "Hand-linked bracelet.",
    images: ["/images/gold-bracelet.jpg"],
    featured: false,
    sortOrder: 8,
  },
  {
    id: "j9",
    name: "Teardrop Maang Tikka",
    metal: "gold",
    cat: "Bridal Jewellery",
    audience: "women",
    description: "Bridal maang tikka.",
    images: ["/images/gold-tikka.jpg"],
    featured: false,
    sortOrder: 9,
  },
  {
    id: "j10",
    name: "Handwoven Gold Chain",
    metal: "gold",
    cat: "Handcrafted Designs",
    audience: "men",
    description: "Woven chain.",
    images: ["/images/gold-chain.jpg"],
    featured: false,
    sortOrder: 10,
  },
  {
    id: "j11",
    name: "Diamond Bali Hoops",
    metal: "gold",
    cat: "Earrings",
    audience: "women",
    description: "Bali hoops.",
    images: ["/images/gold-bali.jpg"],
    featured: false,
    sortOrder: 11,
  },
  {
    id: "j12",
    name: "Ghungroo Silver Jhumkas",
    metal: "silver",
    cat: "Earrings",
    audience: "women",
    description: "Bell jhumkas.",
    images: ["/images/silver-jhumkas.jpg"],
    featured: false,
    sortOrder: 12,
  },
  {
    id: "j13",
    name: "Rajwada Silver Kada",
    metal: "silver",
    cat: "Bangles",
    audience: "men",
    description: "Heavy silver kada.",
    images: ["/images/silver-kada.jpg"],
    featured: false,
    sortOrder: 13,
  },
  {
    id: "j14",
    name: "Payal of Bells",
    metal: "silver",
    cat: "Anklets",
    audience: "kids",
    description: "Silver payal.",
    images: ["/images/silver-payal.jpg"],
    featured: false,
    sortOrder: 14,
  },
  {
    id: "j15",
    name: "Sterling Cocktail Ring",
    metal: "silver",
    cat: "Rings",
    audience: "women",
    description: "Silver cocktail ring.",
    images: ["/images/silver-ring.jpg"],
    featured: false,
    sortOrder: 15,
  },
];

export function parseImages(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.filter((x): x is string => typeof x === "string");
  if (typeof raw === "string") {
    try {
      const v = JSON.parse(raw) as unknown;
      return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function mapItem(row: Record<string, unknown>): Jewellery {
  const cat = String(row.cat ?? "");
  const cats = categoriesOf({ cat, cats: parseImages(row.cats) });
  const audiences = audiencesOf({
    audience: String(row.audience ?? ""),
    audiences: parseImages(row.audiences),
  });
  return {
    id: String(row.id),
    name: String(row.name),
    metal: row.metal === "silver" ? "silver" : "gold",
    cat: cats[0] ?? cat,
    cats,
    audience: audiences[0] ?? "women",
    audiences,
    description: String(row.description ?? ""),
    images: parseImages(row.images),
    featured: Boolean(row.featured),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

export async function seedCategories(sql: Sql) {
  const existing = await sql.query<{ name: string; sort_order: number }>(
    "select name, sort_order from house_categories",
  );
  const pieceCats = await sql.query<{ cat: string }>(
    `select distinct cat from house_pieces where coalesce(trim(cat), '') <> ''`,
  );
  if (!existing.length) {
    const names: string[] = [];
    for (const name of CATEGORIES) {
      if (!names.some((n) => n.toLowerCase() === name.toLowerCase())) names.push(name);
    }
    for (const row of pieceCats) {
      const name = String(row.cat ?? "").trim();
      if (name && !names.some((n) => n.toLowerCase() === name.toLowerCase())) names.push(name);
    }
    for (let i = 0; i < names.length; i += 1) {
      await sql.query(
        `insert into house_categories (name, sort_order) values ($1, $2) on conflict (name) do nothing`,
        [names[i], i + 1],
      );
    }
    return;
  }
  const known = new Set(existing.map((r) => r.name.toLowerCase()));
  let next = existing.reduce((n, r) => Math.max(n, r.sort_order), 0) + 1;
  for (const row of pieceCats) {
    const name = String(row.cat ?? "").trim();
    if (!name || known.has(name.toLowerCase())) continue;
    known.add(name.toLowerCase());
    await sql.query(
      `insert into house_categories (name, sort_order) values ($1, $2) on conflict (name) do nothing`,
      [name, next],
    );
    next += 1;
  }
}

type Snapshot = {
  pieces: Record<string, unknown>[] | null;
  old_pieces: Record<string, unknown>[] | null;
  old_profile: Record<string, unknown> | null;
  profile: Record<string, unknown> | null;
  rates: { gold_per_tola: number; silver_per_kg: number; as_of: string | null } | null;
  categories: { name: string; icon: string; shown: boolean; icon_key: string | null }[] | null;
};
// One consistent read. Avoid schema changes, seed writes and inline image bytes.
export async function readStorefront(
  sql: Sql,
  publicImage?: (key: string) => string,
): Promise<Storefront> {
  const [snap] = await sql.query<Snapshot>(`select
 (select json_agg(p order by p.featured desc,p.sort_order,p.name,p.id)
 from (select j.id,j.name,j.metal,j.cat,j.cats,j.audience,j.audiences,j.description,j.images,j.featured,j.sort_order,
 coalesce(nullif(m.thumb_object_key,''),m.object_key) as cover_key
 from house_pieces j left join house_media m on m.id=substring(j.images->>0 from '^/api/media/([a-zA-Z0-9_-]+)(?:[?]|$)')) p) as pieces,
 coalesce((select row_to_json(r) from house_rates r where id=1),(select row_to_json(r) from metal_rates r where id=1)) as rates,
 (select row_to_json(h) from house_profile h where id=1) as profile,
 case when not exists(select 1 from house_profile where id=1) and not exists(select 1 from house_pieces)
 then (select json_agg(j order by j.featured desc,j.sort_order,j.name,j.id) from jewellery j) end as old_pieces,
 case when not exists(select 1 from house_profile where id=1 and hero_images <> '[]'::jsonb)
 then (select row_to_json(s) from store_settings s where id=1) end as old_profile,
 (select json_agg(c order by c.sort_order,c.name) from
 (select a.name,a.icon,a.shown,a.sort_order,m.object_key as icon_key from house_categories a
 left join house_media m on m.id=substring(a.icon from '^/api/media/([a-zA-Z0-9_-]+)(?:[?]|$)')) c) as categories`);
  const { rates, old_pieces } = snap,
    rows = snap.categories ?? [],
    profile = snap.old_profile ?? snap.profile;
  const pieces =
    snap.pieces ?? (old_pieces?.some((r) => parseImages(r.images).length) ? old_pieces : null);
  const heroes = parseImages(profile?.hero_images);
  const items =
    pieces?.map((row) => {
      const item = mapItem(row);
      if (publicImage && typeof row.cover_key === "string" && row.cover_key)
        item.coverUrl = publicImage(row.cover_key);
      return item;
    }) ??
    (!snap.profile ? SEED.map((item) => mapItem({ ...item, sort_order: item.sortOrder })) : []);
  return {
    items,
    rates: {
      goldPerTola: Number(rates?.gold_per_tola ?? 0),
      silverPerKg: Number(rates?.silver_per_kg ?? 0),
      asOf: rates?.as_of ?? null,
    },
    settings: {
      founderName: String(profile?.founder_name || "Gobinda"),
      founderImage: String(profile?.founder_image || "/images/founder.jpg"),
      heroImages: heroes.length ? heroes : HERO_DEFAULT,
    },
    categories: rows.length ? rows.map((r) => r.name) : [...CATEGORIES],
    categoryIcons: Object.fromEntries(
      rows
        .filter((r) => r.icon)
        .map((r) => [r.name, publicImage && r.icon_key ? publicImage(r.icon_key) : r.icon]),
    ),
    categoryShown: Object.fromEntries(rows.map((r) => [r.name, r.shown !== false])),
  };
}
