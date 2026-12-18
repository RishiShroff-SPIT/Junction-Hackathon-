"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Radio, Search } from "lucide-react";
import { usePartRelay } from "@/components/providers/partrelay-provider";
import { PartRelayShell } from "@/components/partrelay-shell";
import { PartCard } from "@/components/parts/part-card";
import {
  CATEGORIES,
  SUPPLIER_TYPES,
  calcDistanceKm,
  calcEtaMins,
  getCategoryBySlug,
  matchesQuery,
} from "@/lib/partrelay";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const DISTANCES = [2, 5, 10, 25, 50];

function CategoryProductsContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { state, ready, zone, setActiveCategory, openUrgentModal } = usePartRelay();

  const slug = params?.slug || "all";
  const categoryMeta = slug === "all" ? null : getCategoryBySlug(slug);

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [radius, setRadius] = useState(25);
  const [supplierType, setSupplierType] = useState(-1);
  const [sortMode, setSortMode] = useState(0);

  useEffect(() => {
    setQuery(searchParams.get("q") || "");
  }, [searchParams]);

  useEffect(() => {
    if (categoryMeta) {
      setActiveCategory({ slug: categoryMeta.slug, name: categoryMeta.name });
    } else if (slug === "all") {
      setActiveCategory({ slug: "all", name: "All Parts" });
    }
  }, [categoryMeta, slug, setActiveCategory]);

  useEffect(() => {
    if (ready && !state.me) {
      router.replace("/signin");
    }
  }, [ready, state.me, router]);

  const filteredParts = useMemo(() => {
    const list = state.parts.filter((p) => {
      if (p.qty <= 0) return false;
      if (categoryMeta && p.cat !== categoryMeta.id) return false;
      if (calcDistanceKm(p, zone) > radius) return false;
      if (supplierType >= 0 && p.type !== supplierType) return false;
      if (!matchesQuery(p, query)) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 1) return calcEtaMins(a, zone) - calcEtaMins(b, zone);
      if (sortMode === 2) return a.price - b.price;
      return (
        calcDistanceKm(a, zone) - calcDistanceKm(b, zone) ||
        calcEtaMins(a, zone) - calcEtaMins(b, zone)
      );
    });
  }, [state.parts, categoryMeta, zone, radius, supplierType, query, sortMode]);

  if (!ready || !state.me) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground text-sm">
        Loading...
      </div>
    );
  }

  return (
    <PartRelayShell>
      <div className="space-y-5">
        {/* Compact Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {categoryMeta ? categoryMeta.name : "All Parts"}
            </h1>
            <Badge variant="secondary" className="font-mono text-xs">
              {filteredParts.length}
            </Badge>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
            <Link
              href="/category/all"
              className={`px-3 py-1 rounded-full text-xs font-medium border whitespace-nowrap transition ${
                slug === "all"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              All
            </Link>
            {CATEGORIES.map((c) => (
              <Link
                key={c.slug}
                href={`/category/${c.slug}`}
                className={`px-3 py-1 rounded-full text-xs font-medium border whitespace-nowrap transition ${
                  slug === c.slug
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {c.shortName}
              </Link>
            ))}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="rounded-2xl border border-border bg-card p-3 flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search part name, code or shop..."
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Search radius"
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="h-9 rounded-lg border border-input bg-background px-2.5 py-0 text-xs font-medium"
            >
              {DISTANCES.map((d) => (
                <option key={d} value={d}>
                  Within {d} km
                </option>
              ))}
            </select>

            <select
              aria-label="Supplier type"
              value={supplierType}
              onChange={(e) => setSupplierType(Number(e.target.value))}
              className="h-9 rounded-lg border border-input bg-background px-2.5 py-0 text-xs font-medium"
            >
              <option value={-1}>All suppliers</option>
              {SUPPLIER_TYPES.map((t, idx) => (
                <option key={t} value={idx}>
                  {t}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort parts"
              value={sortMode}
              onChange={(e) => setSortMode(Number(e.target.value))}
              className="h-9 rounded-lg border border-input bg-background px-2.5 py-0 text-xs font-medium"
            >
              <option value={0}>Nearest first</option>
              <option value={1}>Fastest pickup</option>
              <option value={2}>Lowest price</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {filteredParts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredParts.map((part) => (
              <PartCard key={part.id} part={part} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-3">
            <h3 className="text-lg font-bold">No matching parts within {radius} km</h3>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {radius < 50 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRadius(50)}
                  className="rounded-xl"
                >
                  Expand to 50 km
                </Button>
              )}
              {state.me.role === "buyer" && (
                <Button
                  type="button"
                  onClick={() => openUrgentModal(query || (categoryMeta?.name ?? ""))}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
                >
                  <Radio className="w-4 h-4" />
                  Urgent Request
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </PartRelayShell>
  );
}

export default function CategoryProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground text-sm">
          Loading...
        </div>
      }
    >
      <CategoryProductsContent />
    </Suspense>
  );
}
