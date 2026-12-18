"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Bookmark,
  CheckCircle2,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShoppingCart,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { usePartRelay } from "@/components/providers/partrelay-provider";
import { PartRelayShell } from "@/components/partrelay-shell";
import { PartCard, PartThumbnail } from "@/components/parts/part-card";
import {
  SUPPLIER_TYPES,
  ZONES,
  calcDistanceKm,
  calcEtaMins,
  getCategoryById,
} from "@/lib/partrelay";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function PartDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { state, ready, zone, addToCart, callAction, setActiveCategory } = usePartRelay();

  const partId = params?.id;
  const part = useMemo(
    () => state.parts.find((p) => p.id === partId),
    [state.parts, partId]
  );

  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (ready && !state.me) {
      router.replace("/signin");
    }
  }, [ready, state.me, router]);

  useEffect(() => {
    if (part) {
      setQty((prev) => Math.max(1, Math.min(prev, Math.max(1, part.qty))));
      const meta = getCategoryById(part.cat);
      setActiveCategory({ slug: meta.slug, name: meta.name });
    }
  }, [part, setActiveCategory]);

  const relatedParts = useMemo(() => {
    if (!part) return [];
    return state.parts
      .filter((p) => p.id !== part.id && p.cat === part.cat && p.qty > 0)
      .slice(0, 4);
  }, [state.parts, part]);

  if (!ready || !state.me) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground text-sm">
        Loading...
      </div>
    );
  }

  if (!part) {
    return (
      <PartRelayShell>
        <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-4">
          <h1 className="text-xl font-bold">Part not found</h1>
          <Button asChild className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl">
            <Link href="/categories">Home</Link>
          </Button>
        </div>
      </PartRelayShell>
    );
  }

  const catMeta = getCategoryById(part.cat);
  const distKm = calcDistanceKm(part, zone);
  const etaMins = calcEtaMins(part, zone);
  const isSaved = state.saved.includes(part.id);
  const isSupplier = state.me.role === "supplier";

  const handleToggleSave = async () => {
    try {
      await callAction(
        "save",
        { id: part.id, on: !isSaved },
        !isSaved ? "Saved" : "Removed"
      );
    } catch (err: unknown) {
      toast.error((err as Error).message || "Could not update");
    }
  };

  const handleAddAndGoToCart = () => {
    addToCart(part.id, qty);
    toast.success(`Added ${qty} × ${part.name}`);
    router.push("/cart");
  };

  const handleAddOnly = () => {
    addToCart(part.id, qty);
    toast.success(`Added ${qty} × ${part.name}`);
  };

  return (
    <PartRelayShell>
      <div className="space-y-8">
        <div className="grid lg:grid-cols-[1.05fr_1fr] gap-7 items-start">
          <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs">
            <div className="relative">
              <PartThumbnail part={part} className="h-[280px] sm:h-[380px]" />
              <div className="absolute top-4 left-4 flex items-center gap-2">
                <Badge
                  className={
                    part.qty > 0
                      ? "bg-[#4f7754] text-white border-0"
                      : "bg-amber-600 text-white border-0"
                  }
                >
                  {part.qty > 0 ? `${part.qty} in stock` : "Out of stock"}
                </Badge>
                <Badge variant="secondary" className="font-mono">
                  {catMeta.shortName}
                </Badge>
              </div>
              <button
                type="button"
                onClick={handleToggleSave}
                aria-label="Bookmark part"
                className={`absolute top-4 right-4 h-10 w-10 rounded-full border flex items-center justify-center backdrop-blur-md transition ${
                  isSaved
                    ? "bg-primary border-primary text-primary-foreground"
                    : "bg-black/45 border-white/20 text-white hover:bg-black/70"
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 space-y-5 shadow-xs">
            <div className="space-y-1.5">
              <div className="font-mono text-xs font-semibold text-primary">
                {part.code}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {part.name}
              </h1>
              {part.spec && (
                <p className="text-sm text-muted-foreground">{part.spec}</p>
              )}
            </div>

            <div className="flex items-baseline gap-2 pb-4 border-b border-border">
              <span className="text-3xl font-bold">
                ₹{part.price.toLocaleString("en-IN")}
              </span>
              <span className="text-sm text-muted-foreground">/ unit</span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-border bg-muted/40 p-3.5 space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Store className="w-3.5 h-3.5 text-primary" />
                  <span>{SUPPLIER_TYPES[part.type] ?? "Supplier"}</span>
                </div>
                <div className="font-semibold text-sm">{part.shop}</div>
                <div className="text-xs text-muted-foreground">{ZONES[part.zone]}</div>
              </div>

              <div className="rounded-2xl border border-border bg-muted/40 p-3.5 space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="w-3.5 h-3.5 text-primary" />
                  <span>Pickup</span>
                </div>
                <div className="font-semibold text-sm text-primary">
                  Ready in {etaMins} min
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {distKm} km away
                </div>
              </div>
            </div>

            {!isSupplier && part.qty > 0 && (
              <div className="space-y-4 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Quantity</span>
                  <div className="inline-flex items-center rounded-xl border border-border bg-background">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="h-9 w-9 flex items-center justify-center hover:text-primary"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center font-mono font-bold text-sm">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(part.qty, q + 1))}
                      aria-label="Increase quantity"
                      className="h-9 w-9 flex items-center justify-center hover:text-primary"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="rounded-xl bg-muted/50 px-4 py-2.5 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-bold text-base">
                    ₹{(part.price * qty).toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <Button
                    type="button"
                    size="lg"
                    onClick={handleAddAndGoToCart}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl h-11"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Add &amp; Open Cart
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    onClick={handleAddOnly}
                    className="rounded-xl h-11 font-semibold"
                  >
                    <CheckCircle2 className="w-4 h-4 text-primary" />
                    Add to Cart
                  </Button>
                </div>
              </div>
            )}

            {isSupplier && part.mine && (
              <Button asChild variant="outline" className="rounded-xl">
                <Link href="/inventory">Edit in Inventory</Link>
              </Button>
            )}
          </div>
        </div>

        {relatedParts.length > 0 && (
          <section className="space-y-4 pt-2">
            <h2 className="text-lg font-bold">More in {catMeta.name}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {relatedParts.map((rel) => (
                <PartCard key={rel.id} part={rel} />
              ))}
            </div>
          </section>
        )}
      </div>
    </PartRelayShell>
  );
}
