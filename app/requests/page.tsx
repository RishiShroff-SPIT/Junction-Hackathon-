"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCheck,
  Clock,
  MapPin,
  PackageCheck,
  Radio,
  ShoppingCart,
} from "lucide-react";
import { toast } from "sonner";
import { usePartRelay } from "@/components/providers/partrelay-provider";
import { PartRelayShell } from "@/components/partrelay-shell";
import {
  type OrderItem,
  STATUS_NAMES,
  ZONES,
} from "@/lib/partrelay";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const DEADLINE_LABELS = ["30 min", "60 min", "120 min", "today"];

export default function RequestsPage() {
  const router = useRouter();
  const { state, ready, busy, callAction, openUrgentModal } = usePartRelay();

  const [offerOrder, setOfferOrder] = useState<OrderItem | null>(null);
  const [offerPrice, setOfferPrice] = useState(350);
  const [offerPoint, setOfferPoint] = useState("");
  const [offerMins, setOfferMins] = useState(15);
  const [offerErr, setOfferErr] = useState("");

  useEffect(() => {
    if (ready && !state.me) {
      router.replace("/signin");
    }
  }, [ready, state.me, router]);

  useEffect(() => {
    if (offerOrder) {
      setOfferPrice(offerOrder.price ?? 350);
      setOfferPoint("Main Store Counter, Gate 1");
      setOfferMins(offerOrder.mins ?? 15);
      setOfferErr("");
    }
  }, [offerOrder]);

  if (!ready || !state.me) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground text-sm">
        Loading...
      </div>
    );
  }

  const isSupplier = state.me.role === "supplier";
  const unread = state.orders.filter(
    (o) => o.incoming && o.updated > (state.me?.seen ?? 0)
  );

  const handleMarkRead = async () => {
    if (!unread.length) return;
    try {
      await callAction(
        "read",
        { until: Math.max(...unread.map((o) => o.updated)) },
        "Marked read"
      );
    } catch (err: unknown) {
      toast.error((err as Error).message);
    }
  };

  const handleAdvance = async (key: string, nextState: number) => {
    try {
      await callAction("advance", { key, state: nextState }, STATUS_NAMES[nextState]);
    } catch (err: unknown) {
      toast.error((err as Error).message);
    }
  };

  const handleOfferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerOrder) return;
    setOfferErr("");
    try {
      await callAction(
        "offer",
        {
          key: offerOrder.key,
          price: Number(offerPrice),
          point: offerPoint.trim(),
          mins: Number(offerMins),
        },
        "Offer sent"
      );
      setOfferOrder(null);
    } catch (err: unknown) {
      setOfferErr((err as Error).message || "Could not send offer.");
    }
  };

  return (
    <PartRelayShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {isSupplier ? "Requests" : "Checkout & Orders"}
          </h1>

          <div className="flex items-center gap-2">
            {unread.length > 0 && (
              <Button type="button" variant="outline" onClick={handleMarkRead} className="rounded-xl">
                <CheckCheck className="w-4 h-4" />
                Mark read ({unread.length})
              </Button>
            )}
            {!isSupplier && (
              <Button
                type="button"
                onClick={() => openUrgentModal("")}
                className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
              >
                <Radio className="w-4 h-4" />
                Urgent Request
              </Button>
            )}
          </div>
        </div>

        {state.orders.length === 0 ? (
          <div className="rounded-3xl border border-border bg-card p-12 text-center space-y-4">
            <h2 className="text-lg font-bold">No requests yet</h2>
            {!isSupplier && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <Button
                  type="button"
                  onClick={() => openUrgentModal("")}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
                >
                  <Radio className="w-4 h-4" />
                  Urgent Request
                </Button>
                <Button asChild variant="outline" className="rounded-xl">
                  <Link href="/cart">
                    <ShoppingCart className="w-4 h-4" />
                    Cart
                  </Link>
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {state.orders.map((o) => {
              const s = o.state;
              const part = state.parts.find((x) => x.id === o.id);
              const isFresh = unread.some((u) => u.key === o.key);
              const isWarning = s < 2 || s === 5;
              const canSupplierOffer =
                isSupplier &&
                s < 2 &&
                !(part && (part.qty < o.qty || part.revision !== o.revision));

              return (
                <article
                  key={o.key}
                  className={`rounded-2xl border bg-card p-5 space-y-3 transition ${
                    isFresh ? "border-l-4 border-l-primary border-border" : "border-border"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {isFresh && <span className="h-2 w-2 rounded-full bg-primary" />}
                        <h3 className="text-base font-bold">
                          {o.name} × {o.qty}
                        </h3>
                      </div>
                      <div className="font-mono text-xs text-muted-foreground">
                        {o.code || "Custom"} · PR-{o.key.slice(0, 8)}
                      </div>
                    </div>

                    <Badge
                      className={
                        s === 4
                          ? "bg-[#4f7754] text-white border-0"
                          : isWarning
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                          : "bg-accent text-accent-foreground border border-primary/30"
                      }
                    >
                      {s === 0 ? "Urgent" : STATUS_NAMES[s]}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-primary" />
                      {ZONES[o.zone]}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(o.time).toLocaleString()}
                    </span>
                    {o.deadline != null && (
                      <span className="text-primary font-medium">
                        Within {DEADLINE_LABELS[o.deadline] ?? "today"}
                      </span>
                    )}
                  </div>

                  <div className="text-sm font-medium">
                    <span>{isSupplier ? o.company : o.shop || "Local network"}</span>
                    {o.price != null && (
                      <span className="text-muted-foreground font-normal">
                        {" "}
                        · ₹{(o.price * o.qty).toLocaleString("en-IN")} · {o.mins} min
                      </span>
                    )}
                  </div>

                  {s >= 2 && s <= 4 && o.point && (
                    <div className="rounded-xl bg-muted/50 px-3.5 py-2 text-sm flex items-center gap-2">
                      <PackageCheck className="w-4 h-4 text-primary shrink-0" />
                      <span>
                        Pickup at <strong>{o.point}</strong>
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {isSupplier && s < 2 && (
                      canSupplierOffer ? (
                        <Button
                          type="button"
                          disabled={busy}
                          onClick={() => setOfferOrder(o)}
                          className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
                        >
                          {part ? "Confirm stock" : "Offer stock"}
                        </Button>
                      ) : (
                        <span className="text-xs text-destructive font-medium">
                          Stock unavailable
                        </span>
                      )
                    )}

                    {!isSupplier && s === 2 && (
                      <Button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAdvance(o.key, 3)}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
                      >
                        Accept pickup
                      </Button>
                    )}

                    {s === 3 && (
                      <Button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAdvance(o.key, 4)}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
                      >
                        Mark collected
                      </Button>
                    )}

                    {s < 4 && (!isSupplier || s !== 0) && (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() => handleAdvance(o.key, 5)}
                        className="rounded-xl"
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Supplier Offer Dialog */}
      <Dialog open={Boolean(offerOrder)} onOpenChange={(open) => !open && setOfferOrder(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Pickup</DialogTitle>
            <DialogDescription>
              {offerOrder && `${offerOrder.name} × ${offerOrder.qty}`}
            </DialogDescription>
          </DialogHeader>
          {offerOrder && (
            <form onSubmit={handleOfferSubmit} className="space-y-4">
              {offerOrder.id ? (
                <div className="rounded-lg bg-muted/50 px-3 py-2 text-sm font-semibold">
                  ₹{offerOrder.price} / unit
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="offer-price">Unit price (₹)</Label>
                  <Input
                    id="offer-price"
                    type="number"
                    min={1}
                    max={1000000}
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(Number(e.target.value))}
                    required
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="offer-point">Pickup counter / gate</Label>
                <Input
                  id="offer-point"
                  value={offerPoint}
                  onChange={(e) => setOfferPoint(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="offer-mins">Ready in (mins)</Label>
                <Input
                  id="offer-mins"
                  type="number"
                  min={1}
                  max={1440}
                  value={offerMins}
                  onChange={(e) => setOfferMins(Number(e.target.value))}
                  required
                />
              </div>

              {offerErr && <p className="text-sm text-destructive font-medium">{offerErr}</p>}

              <Button
                type="submit"
                disabled={busy}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
              >
                Hold stock &amp; send offer
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </PartRelayShell>
  );
}
