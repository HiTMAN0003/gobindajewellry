import { useModal } from "./use-modal";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { inr } from "@/lib/format";
import { pushMenuEntry, readMenuEntry, retreatOverlay } from "@/lib/overlay-history";
import type { MetalRates, StoreSettings } from "@/lib/types";
import { cn } from "@/lib/utils";
import { MenuHouse } from "./profile-section";
import { WhatsAppButton } from "./whatsapp";

const NAV = [
  { href: "/#top", label: "Home" },
  { href: "/#gallery", label: "Gallery" },
];

function formatRateDate(asOf: string | null): string | null {
  if (!asOf) return null;
  const date = new Date(asOf);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  })
    .format(date)
    .toUpperCase();
}

function readScrollY(): number {
  return Math.max(
    window.scrollY || 0,
    window.pageYOffset || 0,
    document.documentElement.scrollTop || 0,
    document.body.scrollTop || 0,
    document.scrollingElement?.scrollTop || 0,
  );
}

export function SiteHeader({
  rates,
  profile,
  overlay = false,
}: {
  rates?: MetalRates;
  profile?: Pick<StoreSettings, "founderName" | "founderImage">;
  overlay?: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const dialog = useModal(open);
  const closingMenu = useRef(false);

  function presentMenu() {
    if (!readMenuEntry()) pushMenuEntry();
    setOpen(true);
  }

  function dismissMenu(after?: () => void) {
    if (!readMenuEntry()) {
      setOpen(false);
      after?.();
      return;
    }
    if (closingMenu.current) return;
    closingMenu.current = true;
    if (after) {
      const once = () => {
        window.removeEventListener("popstate", once);
        after();
      };
      window.addEventListener("popstate", once);
    }
    retreatOverlay(1);
  }

  useEffect(() => {
    const onPop = () => {
      closingMenu.current = false;
      setOpen(readMenuEntry());
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    let ticking = false;
    let isScrolled = readScrollY() > 24;

    setScrolled(isScrolled);

    const update = () => {
      ticking = false;
      const y = readScrollY();

      // Use separate hide/show thresholds to prevent flicker near the top.
      if (!isScrolled && y > 24) {
        isScrolled = true;
        setScrolled(true);
      } else if (isScrolled && y < 4) {
        isScrolled = false;
        setScrolled(false);
      }
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const desktop = matchMedia("(min-width: 64rem)");
    const sync = () => {
      if (desktop.matches && readMenuEntry()) retreatOverlay(1);
    };
    sync();
    desktop.addEventListener("change", sync);
    return () => desktop.removeEventListener("change", sync);
  }, [open]);

  const solid = !overlay || scrolled;
  const hideRates = scrolled || open;
  const rateDate = rates ? formatRateDate(rates.asOf) : null;

  return (
    <>
      <header
        className={cn(
          "site-header sticky top-0 z-50 overflow-hidden border-b transition-[padding,background-color,border-color] duration-300 ease-out",
          "pt-[calc(env(safe-area-inset-top,0px)+var(--hdr-y))]",
          solid
            ? "[--hdr-y:0.75rem] border-gold/20 bg-ink/80 pb-3 shadow-[0_10px_28px_rgb(160_100_60_/_10%)] backdrop-blur-xl"
            : "[--hdr-y:1.25rem] border-transparent bg-transparent pb-5",
        )}
      >
        <div className="wrap flex items-center justify-between gap-3">
          <Link to="/" className="min-w-0 shrink">
            <span className="font-display block truncate text-lg tracking-brand text-ivory md:text-xl">
              GOBINDA JEWELLERS
            </span>
            <span className="mt-1.5 block truncate text-[0.62rem] tracking-label text-gold lowercase">
              timeless beauty · eternal trust
            </span>
          </Link>
          <nav className="hidden items-center gap-7 lg:flex">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="relative pb-1 text-sm whitespace-nowrap text-ivory-dim transition-colors duration-300 hover:text-ivory after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-gold after:transition-[width] after:duration-300 hover:after:w-full"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <WhatsAppButton className="hidden shrink-0 lg:inline-flex" />
          <button
            type="button"
            className="grid size-11 shrink-0 place-items-center text-ivory lg:hidden"
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={(e) => {
              e.currentTarget.focus({ preventScroll: true });
              if (open) dismissMenu();
              else presentMenu();
            }}
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
        {rates ? (
          <div
            className={cn(
              "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
              hideRates
                ? "pointer-events-none grid-rows-[0fr] opacity-0"
                : "grid-rows-[1fr] opacity-100",
            )}
          >
            <div className="min-h-0 overflow-hidden">
              <div
                id="header-rates"
                aria-hidden={hideRates}
                className="wrap mt-2 flex items-center gap-2 overflow-x-auto whitespace-nowrap border-t border-hair pt-2 pb-0.5 text-xs leading-tight text-ivory-dim"
              >
                {rateDate ? (
                  <span className="shrink-0 font-medium tracking-wide text-gold">{rateDate}</span>
                ) : null}
                {rateDate ? <span className="shrink-0 opacity-30">|</span> : null}
                <span className="shrink-0">
                  Gold{" "}
                  <b className="font-medium text-gold-light">
                    {rates.goldPerTola > 0 ? inr(rates.goldPerTola) + "/tola" : "On request"}
                  </b>
                </span>
                <span className="shrink-0 opacity-30">|</span>
                <span className="shrink-0">
                  Silver{" "}
                  <b className="font-medium text-gold-light">
                    {rates.silverPerKg > 0 ? inr(rates.silverPerKg) + "/tola" : "On request"}
                  </b>
                </span>
              </div>
            </div>
          </div>
        ) : null}
      </header>
      {open && (
        <dialog
          ref={dialog}
          aria-label="Store menu"
          className="fullscreen menu-sheet"
          onCancel={(e) => {
            e.preventDefault();
            dismissMenu();
          }}
        >
          <button
            type="button"
            className="absolute top-5 right-5 grid size-11 place-items-center text-ivory"
            aria-label="Close menu"
            onClick={() => dismissMenu()}
          >
            <X className="size-6" />
          </button>
          {profile ? <MenuHouse settings={profile} /> : null}
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => {
                e.preventDefault();
                const id = item.href.split("#")[1] ?? "";
                dismissMenu(() => {
                  if (!id) return;
                  window.requestAnimationFrame(() => {
                    window.requestAnimationFrame(() => {
                      if (id === "top") {
                        window.scrollTo({ top: 0, behavior: "smooth" });
                        return;
                      }
                      document.getElementById(id)?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    });
                  });
                });
              }}
              className="font-display text-3xl text-ivory"
            >
              {item.label}
            </a>
          ))}
          {rates ? (
            <p className="text-sm text-ivory-dim">
              {rateDate ? (
                <>
                  <span className="text-gold">{rateDate}</span> ·{" "}
                </>
              ) : null}
              Gold {rates.goldPerTola > 0 ? inr(rates.goldPerTola) + "/tola" : "On request"} ·
              Silver {rates.silverPerKg > 0 ? inr(rates.silverPerKg) + "/tola" : "On request"}
            </p>
          ) : null}
          <WhatsAppButton />
          <Link
            to="/admin"
            onClick={(e) => {
              e.preventDefault();
              dismissMenu(() => {
                void navigate({ to: "/admin" });
              });
            }}
            className="text-sm tracking-wide text-gold"
          >
            Private Studio
          </Link>
        </dialog>
      )}
    </>
  );
}
