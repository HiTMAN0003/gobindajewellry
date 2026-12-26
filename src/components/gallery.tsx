import { memo, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import {
  audiencesOf,
  categoriesOf,
  type Audience,
  type Jewellery,
  type Metal,
  type Storefront,
} from "@/lib/types";
import { iconFor } from "@/lib/category-icon";
import { browsingOrder, categoryChoices } from "@/lib/gallery";
import { searchJewellery } from "@/lib/smart-search";
import { Cover } from "./cover";
const audiences = [
  ["all", "All"],
  ["men", "Men"],
  ["women", "Women"],
  ["kids", "Kids"],
  ["others", "Others"],
] as const;
const metals = [
  ["all", "All"],
  ["silver", "Silver"],
  ["gold", "Gold"],
] as const;
const BATCH_SIZE = 14;
type Props = Pick<Storefront, "items" | "categories" | "categoryIcons" | "categoryShown"> & {
  onOpen: (item: Jewellery) => void;
};
// Reserve the uploaded photo's proportions before its thumbnail arrives.
// Bundled previews are padded for transport. Display the original crop.
function photoRatio(src = "") {
  const params = new URLSearchParams(src.split("?")[1] ?? "");
  const w = Number(params.get("w"));
  const h = Number(params.get("h"));
  if (w > 0 && h > 0 && Number.isFinite(w / h)) return w / h;
  if (/^\/images\/(gold|silver)-/.test(src)) {
    return /-(ring|bali|jhumkas)\.jpg$/.test(src) ? 1 : 3 / 4;
  }
}

const Card = memo(function Card({
  item,
  onOpen,
  immediate,
}: Pick<Props, "onOpen"> & { item: Jewellery; immediate: boolean }) {
  const ratio = photoRatio(item.images[0]);
  const ref = useRef<HTMLButtonElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const button = ref.current;
    if (!button || immediate || near) return;
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "360px 0px" },
    );
    io.observe(button);
    return () => io.disconnect();
  }, [immediate, near]);
  return (
    <button type="button" onClick={() => onOpen(item)} className="jewel-card" ref={ref}>
      <span className="cover" style={{ aspectRatio: ratio }}>
        {(immediate || near) && <Cover item={item} />}
      </span>
      <span className="piece-caption">
        <span className="piece-info">
          {item.metal === "gold" ? "Gold" : "Silver"} · {item.cat}
        </span>
        <span className="piece-title">{item.name}</span>
      </span>
    </button>
  );
});
export const Gallery = memo(function Gallery({
  items,
  categories,
  categoryIcons,
  categoryShown,
  onOpen,
}: Props) {
  const [audience, setAudience] = useState<"all" | Audience>("all");
  const [metal, setMetal] = useState<"all" | Metal>("all");
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [selected, setSelected] = useState(-1);
  const [count, setCount] = useState(BATCH_SIZE);
  const more = useRef<HTMLButtonElement>(null),
    input = useRef<HTMLInputElement>(null);
  const hasQuery = Boolean(query.trim());
  const filtered = useMemo(
    () =>
      items.filter(
        (it) =>
          (audience === "all" || audiencesOf(it).includes(audience)) &&
          (metal === "all" || it.metal === metal),
      ),
    [items, audience, metal],
  );
  const choices = useMemo(
    () => categoryChoices(filtered, categories, categoryShown),
    [filtered, categories, categoryShown],
  );
  const active = choices.includes(category) ? category : "";
  const pool = useMemo(
    () =>
      searchJewellery(
        active
          ? filtered.filter((it) =>
              categoriesOf(it).some((c) => c.toLowerCase() === active.toLowerCase()),
            )
          : filtered,
        query,
      ),
    [filtered, active, query],
  );
  const results = useMemo(
    () => (hasQuery ? pool.items : browsingOrder(pool.items)),
    [pool, hasQuery],
  );
  // Appending a batch keeps earlier cards in place, including the focused card.
  const columns = useMemo(() => {
    const lanes: { item: Jewellery; immediate: boolean }[][] = [[], []];
    const heights = [0, 0];
    results.slice(0, count).forEach((item, i) => {
      const side = heights[0] <= heights[1] ? 0 : 1;
      lanes[side].push({ item, immediate: i < 4 });
      heights[side] += 1 / (photoRatio(item.images[0]) ?? 0.8);
    });
    return lanes;
  }, [results, count]);
  const suggestions = hasQuery && suggestOpen ? results.slice(0, 6) : [];
  const open = suggestions.length > 0;
  const hasFilters = hasQuery || audience !== "all" || metal !== "all" || Boolean(active);
  const total = results.length;
  function resetPage() {
    setSelected(-1);
    setCount(BATCH_SIZE);
  }
  function reset() {
    setQuery("");
    setCategory("");
    setAudience("all");
    setMetal("all");
    setSuggestOpen(false);
    resetPage();
  }
  function choose(item: Jewellery) {
    setSuggestOpen(false);
    setSelected(-1);
    onOpen(item);
  }
  useEffect(() => {
    const button = more.current;
    if (!button || count >= total || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          observer.disconnect();
          setCount((n) => Math.min(n + BATCH_SIZE, total));
        }
      },
      { rootMargin: "240px 0px" },
    );
    observer.observe(button);
    return () => observer.disconnect();
  }, [count, total]);
  useEffect(() => {
    if (open && selected >= 0)
      document
        .getElementById("suggestion-" + selected)
        ?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [selected, open]);
  return (
    <section id="gallery" className="scroll-mt-24" aria-labelledby="collection-title">
      <div className="wrap">
        <div className="gallery-head">
          <h2 id="collection-title" className="font-display text-section leading-none">
            Gallery
          </h2>
          <form
            className="jewel-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (open && suggestions[selected]) choose(suggestions[selected]);
              else {
                setSuggestOpen(false);
                input.current?.blur();
                document.getElementById("gallery-panel")?.scrollIntoView({ block: "start" });
              }
            }}
          >
            <span className="jewel-search-mark" aria-hidden="true">
              <Search className="size-4" />
            </span>
            <input
              ref={input}
              type="search"
              role="combobox"
              value={query}
              maxLength={160}
              placeholder="Search jewellery"
              aria-label="Search jewellery"
              aria-autocomplete="list"
              aria-expanded={open}
              aria-controls={open ? "suggestions" : undefined}
              aria-activedescendant={open && selected >= 0 ? "suggestion-" + selected : undefined}
              onChange={(e) => {
                setQuery(e.target.value);
                setSuggestOpen(true);
                resetPage();
              }}
              onFocus={() => setSuggestOpen(true)}
              onClick={() => setSuggestOpen(true)}
              onBlur={() => {
                setSuggestOpen(false);
                setSelected(-1);
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === "Escape" && open) {
                  e.preventDefault();
                  setSuggestOpen(false);
                  setSelected(-1);
                } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && hasQuery && total) {
                  e.preventDefault();
                  setSuggestOpen(true);
                  const n = Math.min(6, total);
                  setSelected((i) => (e.key === "ArrowDown" ? (i + 1) % n : i < 1 ? n - 1 : i - 1));
                }
              }}
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                className="jewel-search-go"
                onClick={() => {
                  setQuery("");
                  resetPage();
                  input.current?.focus();
                }}
              >
                <X className="size-4" />
              </button>
            ) : null}
            <button type="submit" className="jewel-search-go" aria-label="Search">
              <ArrowRight className="size-4" />
            </button>
            {open && (
              <div className="jewel-suggest">
                {pool.interpreted.toLowerCase() !== query.trim().toLowerCase() && (
                  <p className="jewel-suggest-note">{pool.interpreted}</p>
                )}
                <ul role="listbox" id="suggestions" aria-label="Suggested jewellery">
                  {suggestions.map((item, i) => (
                    <li
                      key={item.id}
                      role="option"
                      id={"suggestion-" + i}
                      aria-selected={selected === i}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => choose(item)}
                    >
                      <Cover item={item} eager />
                      <span>
                        <strong>{item.name}</strong>
                        <small>{item.cat}</small>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </form>
        </div>
        <div className="filter-groups">
          <div className="aud-pills" role="group" aria-label="Audience">
            {audiences.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={audience === key ? "aud-pill is-on" : "aud-pill"}
                aria-pressed={audience === key}
                onClick={() => {
                  const next = audience === key ? "all" : key;
                  setAudience(next);
                  if (next === "others") setCategory("");
                  resetPage();
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="metals" role="group" aria-label="Metal">
            {metals.map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={metal === key}
                onClick={() => {
                  setMetal(key);
                  resetPage();
                }}
                className={metal === key ? "chip is-on" : "chip"}
              >
                {label}
              </button>
            ))}
          </div>
          {audience !== "others" && choices.length > 0 && (
            <div className="cat-strip" role="group" aria-label="Categories">
              {["", ...choices].map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={active === name}
                  className={active === name ? "cat-chip is-on" : "cat-chip"}
                  onClick={() => {
                    setCategory(active === name ? "" : name);
                    resetPage();
                  }}
                >
                  <span className="cat-orb">
                    <img
                      src={name ? iconFor(name, categoryIcons) : "/images/cat-icons/all.png"}
                      alt=""
                      width="56"
                      height="56"
                      decoding="async"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.getAttribute("src") !== iconFor(name)) img.src = iconFor(name);
                      }}
                    />
                  </span>
                  <span>{name || "All"}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div id="gallery-panel" className="gallery-panel">
          <div className="result-row">
            <p role="status">
              {hasQuery && pool.loose && total > 0
                ? "No exact match. Showing similar pieces."
                : total + (total === 1 ? " piece" : " pieces")}
            </p>
            {hasFilters && (
              <button type="button" onClick={reset}>
                Clear filters
              </button>
            )}
          </div>
          {total ? (
            <div className="gallery-board">
              <div className="gallery-grid gallery-masonry">
                {columns.map((column, side) => (
                  <div className="gallery-column" key={side}>
                    {column.map(({ item, immediate }) => (
                      <Card item={item} key={item.id} immediate={immediate} onOpen={onOpen} />
                    ))}
                  </div>
                ))}
              </div>
              {count < total && (
                <button
                  type="button"
                  ref={more}
                  className="btn btn-outline mt-4 w-full"
                  onClick={() => setCount((n) => Math.min(n + BATCH_SIZE, total))}
                >
                  Load more ({total - count} left)
                </button>
              )}
            </div>
          ) : (
            <div className="surface px-4 py-10 text-center">
              <h3 className="font-display text-2xl">
                {hasFilters ? "No matching jewellery" : "Our collection is being updated"}
              </h3>
              <p className="mt-2 text-sm text-ivory-dim">
                {hasFilters
                  ? "Try a different metal or audience, or clear the filters."
                  : "Contact us on WhatsApp for available designs."}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
});
