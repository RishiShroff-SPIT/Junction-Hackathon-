"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { usePartRelay } from "@/components/providers/partrelay-provider";
import { PartRelayShell } from "@/components/partrelay-shell";
import { Component as CardCarousel3D, type BankCardDetails } from "@/components/ui/3d-card-carousel";
import { CATEGORIES, calcEtaMins } from "@/lib/partrelay";

const CATEGORY_ICON_MAP: Record<number, string> = {
  4: "zap",
  5: "wrench",
  0: "cog",
  1: "radio",
  2: "cpu",
  3: "gauge",
  6: "shield",
};

export function CategoriesOpeningView() {
  const router = useRouter();
  const { state, ready, zone, setActiveCategory } = usePartRelay();
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (ready && !state.me) {
      router.replace("/signin");
    }
  }, [ready, state.me, router]);

  const categoryStats = useMemo(() => {
    return CATEGORIES.map((cat) => {
      const matching = state.parts.filter((p) => p.cat === cat.id && p.qty > 0);
      const fastestEta = matching.length
        ? Math.min(...matching.map((p) => calcEtaMins(p, zone)))
        : null;
      return {
        ...cat,
        listingCount: matching.length,
        fastestEta,
      };
    });
  }, [state.parts, zone]);

  const carouselCards: BankCardDetails[] = useMemo(() => {
    return categoryStats.map((cat) => ({
      number: cat.code,
      name: cat.name,
      cvv: cat.standardSeries.split("·")[0]?.trim() || "ISO",
      image: cat.image,
      slug: cat.slug,
      tagline: cat.tagline,
      count: cat.listingCount,
      etaText: cat.fastestEta ? `${cat.fastestEta} min pickup` : undefined,
      iconKey: CATEGORY_ICON_MAP[cat.id] ?? "cog",
    }));
  }, [categoryStats]);

  const activeCategory = categoryStats[activeIdx] ?? categoryStats[0];

  // Split category name into two balanced sides so it renders cleanly side-by-side in the background
  const [leftTitle, rightTitle] = useMemo(() => {
    const words = (activeCategory?.name || "").split(/\s+/).filter(Boolean);
    if (words.length <= 1) return [words[0] || "", ""];
    if (words.length === 2) return [words[0], words[1]];
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
  }, [activeCategory?.name]);

  if (!ready || !state.me) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground text-sm">
        Loading...
      </div>
    );
  }

  return (
    <PartRelayShell fullBleed hideSubNav>
      <section className="relative flex-1 min-h-[calc(100vh-7.5rem)] w-full overflow-hidden flex items-center justify-center bg-background">
        {/* Partially visible background image of the active category */}
        {activeCategory && (
          <img
            key={activeCategory.slug}
            src={activeCategory.image}
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover opacity-20 dark:opacity-22 scale-105 transition-opacity duration-500"
          />
        )}

        {/* Soft Sage Garden atmospheric veil so image stays partially visible without overpowering the wheel */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_10%,var(--background)_80%)]"
        />

        {/* Side-by-side background category name flanking the wheel */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-0 px-4 sm:px-10 lg:px-16 flex items-center justify-between gap-8"
        >
          <span className="text-[clamp(2.25rem,7vw,6.5rem)] font-black uppercase tracking-tighter leading-none text-foreground/10 dark:text-foreground/12 text-left max-w-[38vw] truncate">
            {leftTitle}
          </span>
          <span className="text-[clamp(2.25rem,7vw,6.5rem)] font-black uppercase tracking-tighter leading-none text-foreground/10 dark:text-foreground/12 text-right max-w-[38vw] truncate">
            {rightTitle || leftTitle}
          </span>
        </div>

        {/* Centered 3D Category Wheel */}
        <div className="relative z-10 w-full h-[calc(100vh-9.5rem)] min-h-[460px] max-h-[760px]">
          <CardCarousel3D
            cards={carouselCards}
            activeIndex={activeIdx}
            onActiveChange={(_, idx) => setActiveIdx(idx)}
            onSelectCard={(card) => {
              if (card.slug) {
                setActiveCategory({ slug: card.slug, name: card.name });
                router.push(`/category/${card.slug}`);
              }
            }}
          />
        </div>

        {/* Minimal bottom hint */}
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-20 text-xs font-medium text-muted-foreground bg-card/75 backdrop-blur-md border border-border px-3.5 py-1.5 rounded-full">
          Scroll to browse · Click card to open {activeCategory?.name}
        </div>
      </section>
    </PartRelayShell>
  );
}
