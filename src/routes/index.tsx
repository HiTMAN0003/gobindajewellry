import { PwaInstallPrompt } from "@/components/pwa-install-prompt";
import { CANONICAL_STORE_ORIGIN } from "@/lib/site-origin";
import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Gallery } from "@/components/gallery";
import { HeroCarousel } from "@/components/hero-carousel";
import { Lightbox } from "@/components/lightbox";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppFab } from "@/components/whatsapp";
import {
  pushPieceEntry,
  readPieceEntry,
  replacePiecePhoto,
  retreatOverlay,
  seedDirectPiece,
} from "@/lib/overlay-history";
import { parsePieceShare } from "@/lib/share-piece";
import { getStorefront } from "@/lib/server/storefront";
import type { Jewellery } from "@/lib/types";

export const Route = createFileRoute("/")({
  loader: () => getStorefront(),
  head: () => ({ links: [{ rel: "canonical", href: CANONICAL_STORE_ORIGIN + "/" }] }),
  component: Home,
});

function photoIndex(item: Jewellery, photo: number) {
  const last = Math.max(0, item.images.length - 1);
  return Math.min(Math.max(photo, 0), last);
}

function Home() {
  const { items, rates, settings, categories, categoryIcons, categoryShown } =
    Route.useLoaderData();
  const [open, setOpen] = useState<{ item: Jewellery; index: number } | null>(null);
  const scrollY = useRef<number | null>(null);
  const closingPiece = useRef(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  function showPiece(id: string, photo: number) {
    const item = itemsRef.current.find((it) => it.id === id);
    if (!item) {
      setOpen(null);
      return false;
    }
    setOpen({ item, index: photoIndex(item, photo) });
    return true;
  }

  const openPiece = useCallback((item: Jewellery, photo = 0) => {
    const index = photoIndex(item, photo);
    if (!readPieceEntry()) {
      scrollY.current = Math.max(window.scrollY || 0, document.documentElement.scrollTop || 0);
    }
    pushPieceEntry(item.id, index);
    setOpen({ item, index });
  }, []);

  const closePiece = useCallback(() => {
    const current = readPieceEntry();
    if (!current) {
      setOpen(null);
      return;
    }
    if (closingPiece.current) return;
    closingPiece.current = true;
    retreatOverlay(current.depth);
  }, []);

  useEffect(() => {
    const onPop = () => {
      closingPiece.current = false;
      const piece = readPieceEntry();
      if (!piece) {
        setOpen(null);
        const y = scrollY.current;
        scrollY.current = null;
        if (y !== null)
          window.requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "instant" }));
        return;
      }
      showPiece(piece.id, piece.photo);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const existing = readPieceEntry();
    if (existing) {
      showPiece(existing.id, existing.photo);
      return;
    }
    const { piece, photo } = parsePieceShare(window.location.search);
    if (!piece) return;
    const item = items.find((it) => it.id === piece);
    if (!item) return;
    const index = photoIndex(item, photo);
    seedDirectPiece(item.id, index);
    setOpen({ item, index });
    window.requestAnimationFrame(() => {
      document.getElementById("gallery")?.scrollIntoView({ block: "start" });
    });
  }, [items]);

  return (
    <main id="top">
      <h1 className="sr-only">Gobinda Jewellers, gold and silver jewellery in Baisi, Purnea</h1>
      <a className="skip-link" href="#gallery">
        Skip to collection
      </a>
      <SiteHeader rates={rates} profile={settings} />
      <HeroCarousel images={settings.heroImages} />
      <Gallery
        items={items}
        categories={categories}
        categoryIcons={categoryIcons}
        categoryShown={categoryShown}
        onOpen={openPiece}
      />
      <PwaInstallPrompt />
      <SiteFooter />
      <WhatsAppFab />
      {open ? (
        <Lightbox
          key={open.item.id}
          item={open.item}
          items={items}
          index={open.index}
          onIndex={(index) => {
            setOpen({ item: open.item, index });
            replacePiecePhoto(index);
          }}
          onPick={openPiece}
          onClose={closePiece}
        />
      ) : null}
    </main>
  );
}
