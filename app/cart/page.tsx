"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { usePartRelay } from "@/components/providers/partrelay-provider";
import { PartRelayShell } from "@/components/partrelay-shell";
import { PartThumbnail } from "@/components/parts/part-card";
import { ZONES, calcDistanceKm, calcEtaMins } from "@/lib/partrelay";
import { Button } from "@/components/ui/button";

export default function CartPage() {
  const router = useRouter();
  const {
    state,
    ready,
    zone,
    cart,
    updateCartQty,
    removeFromCart,
    clearCart,
    callAction,
  } = usePartRelay();

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ready && !state.me) {
      router.replace("/signin");
    }
  }, [ready, state.me, router]);

  const resolvedItems = useMemo(() => {
    return cart
      .map((entry) => {
        const part = state.parts.find((p) => p.id === entry.partId);
        return { ...entry, part };
      })
      .filter((x) => Boolean(x.part));
  }, [cart, state.parts]);

  const totalCost = useMemo(
    () =>
      resolvedItems.reduce(
        (sum, item) => sum + (item.part?.price ?? 0) * item.qty,
        0
      ),
    [resolvedItems]
  );

  const totalUnits = useMemo(
    () => resolvedItems.reduce((sum, item) => sum + item.qty, 0),
    [resolvedItems]
  );

  const fastestEta = useMemo(() => {
    if (!resolvedItems.length) return null;
    return Math.min(
      ...resolvedItems.map((item) => calcEtaMins(item.part!, zone))
    );
  }, [resolvedItems, zone]);

  const handleCheckout = async () => {
    if (!resolvedItems.length) return;
    setSubmitting(true);
    try {
      for (const item of resolvedItems) {
        const p = item.part!;
        if (p.qty < item.qty) {
          throw new Error(`${p.name} only has ${p.qty} unit(s) left.`);
        }
        await callAction("pickup", {
          id: p.id,
          name: p.name,
          code: p.code,
          zone,
          revision: p.revision,
          qty: item.qty,
        });
      }
      clearCart();
      toast.success("Pickup request sent");
      router.push("/requests");
    } catch (err: unknown) {
      toast.error((err as Error).message || "Could not submit request.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!ready || !state.me) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground text-sm">
        Loading...
      </div>
    );
  }

  return (
    <PartRelayShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Cart</h1>
          {resolvedItems.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearCart}
              className="text-muted-foreground hover:text-destructive"
            >
              Clear
            </Button>
          )}
        </div>

        {resolvedItems.length === 0 ? (
          <div className="rounded-3xl border border-border bg-card p-12 text-center space-y-4">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-accent text-primary flex items-center justify-center">
              <ShoppingCart className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold">Cart is empty</h2>
            <Button
              asChild
              className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
            >
              <Link href="/categories">Browse Categories</Link>
            </Button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6 items-start">
            <div className="space-y-3.5">
              {resolvedItems.map(({ partId, qty, part }) => {
                const p = part!;
                const distKm = calcDistanceKm(p, zone);
                const etaMins = calcEtaMins(p, zone);
                const overStock = qty > p.qty;

                return (
                  <div
                    key={partId}
                    className="rounded-2xl border border-border bg-card p-4 flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <Link
                        href={`/part/${p.id}`}
                        className="w-20 h-20 rounded-xl overflow-hidden border border-border shrink-0 block"
                      >
                        <PartThumbnail part={p} className="h-20" />
                      </Link>
                      <div className="min-w-0 space-y-1">
                        <Link
                          href={`/part/${p.id}`}
                          className="font-bold text-base hover:text-primary transition block truncate"
                        >
                          {p.name}
                        </Link>
                        <div className="font-mono text-xs text-muted-foreground">
                          {p.code} · {p.shop}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-primary" />
                            {distKm} km ({ZONES[p.zone]})
                          </span>
                          <span className="inline-flex items-center gap-1 text-primary font-medium">
                            <Clock className="w-3 h-3" />
                            {etaMins} min
                          </span>
                        </div>
                        {overStock && (
                          <p className="text-xs text-destructive font-medium">
                            Only {p.qty} left
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border">
                      <div className="text-right">
                        <div className="font-bold text-lg">
                          ₹{(p.price * qty).toLocaleString("en-IN")}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          ₹{p.price.toLocaleString("en-IN")} × {qty}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center rounded-lg border border-border bg-background">
                          <button
                            type="button"
                            onClick={() => updateCartQty(partId, qty - 1)}
                            aria-label="Decrease"
                            className="h-8 w-8 flex items-center justify-center hover:text-primary"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono text-xs font-bold">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty(partId, Math.min(p.qty, qty + 1))
                            }
                            aria-label="Increase"
                            className="h-8 w-8 flex items-center justify-center hover:text-primary"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(partId)}
                          aria-label={`Remove ${p.name}`}
                          className="h-8 w-8 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-destructive transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <aside className="rounded-3xl border border-border bg-card p-6 space-y-5 lg:sticky lg:top-24">
              <h2 className="text-lg font-bold">Checkout</h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Items</span>
                  <span className="font-semibold">{totalUnits}</span>
                </div>
                {fastestEta != null && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Pickup ETA</span>
                    <span className="font-semibold text-primary">
                      {fastestEta} min
                    </span>
                  </div>
                )}
                <div className="pt-3 border-t border-border flex items-center justify-between">
                  <span className="font-bold">Total</span>
                  <span className="font-bold text-2xl">
                    ₹{totalCost.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <Button
                type="button"
                size="lg"
                disabled={submitting}
                onClick={handleCheckout}
                className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl"
              >
                {submitting ? "Sending..." : "Proceed to Checkout"}
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </aside>
          </div>
        )}
      </div>
    </PartRelayShell>
  );
}
