import { useState } from "react";
import type { Jewellery } from "@/lib/types";
import { coverUrl } from "@/lib/images";
export function Cover({ item, eager = false }: { item: Jewellery; eager?: boolean }) {
  const [failed, setFailed] = useState<string[]>([]);
  const cover = coverUrl(item),
    src = failed.includes(cover) ? item.images[0] : cover;
  if (!src || failed.includes(src))
    return (
      <span className="cover-fallback" aria-hidden="true">
        {item.name}
      </span>
    );
  return (
    <img
      alt=""
      src={src}
      decoding="async"
      loading={eager ? "eager" : "lazy"}
      className={src.startsWith("/images/previews/") ? "stock-cover" : undefined}
      onError={() => setFailed((list) => [...list, src])}
    />
  );
}
