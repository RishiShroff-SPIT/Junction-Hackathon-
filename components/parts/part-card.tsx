"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bookmark,
  Clock,
  MapPin,
  ShoppingCart,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import {
  type PartItem,
  SUPPLIER_TYPES,
  ZONES,
  calcDistanceKm,
  calcEtaMins,
  getCategoryById,
} from "@/lib/partrelay";
import { usePartRelay } from "@/components/providers/partrelay-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function PartThumbnail({
  part,
  className = "h-44",
}: {
  part: PartItem;
  className?: string;
}) {
  const catMeta = getCategoryById(part.cat);

  if (part.cat >= 0 && part.cat <= 3 && catMeta.spritePos) {
    return (
      <div
        className={`relative w-full bg-muted flex items-center justify-center overflow-hidden ${className}`}
      >
        <div
          className="h-[78%] aspect-[1.5] max-w-full bg-no-repeat drop-shadow-md"
          style={{
            backgroundImage: "url(/parts.png)",
            backgroundSize: "200% 200%",
            backgroundPosition: catMeta.spritePos,
          }}
        />
      </div>
    );
  }

  return (
    <div className={`relative w-full bg-zinc-900 overflow-hidden ${className}`}>
      <img
        src={catMeta.image}
        alt={part.name}
        className="w-full h-full object-cover opacity-90"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15" />
    </div>
  );
}

export function PartCard({ part }: { part: PartItem }) {
  const router = useRouter();
  const { state, zone, callAction, addToCart } = usePartRelay();

  const isSaved = state.saved.includes(part.id);
  const isSupplier = state.me?.role === "supplier";
  const distKm = calcDistanceKm(part, zone);
  const etaMins = calcEtaMins(part, zone);
  const catMeta = getCategoryById(part.cat);

  const handleToggleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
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

  const handleQuickAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(part.id, 1);
    toast.success(`Added ${part.name}`);
    router.push("/cart");
  };

  return (
    <article className="group rounded-2xl border border-border bg-card overflow-hidden shadow-xs hover:border-primary/70 hover:shadow-md transition-all flex flex-col">
      <Link href={`/part/${part.id}`} className="relative block">
        <PartThumbnail part={part} />

        <div className="absolute top-3 left-3">
          <Badge
            className={`text-[11px] font-semibold border-0 ${
              part.qty > 0
                ? "bg-[#4f7754] text-white"
                : "bg-amber-600 text-white"
            }`}
          >
            {part.qty > 0 ? `${part.qty} in stock` : "Out of stock"}
          </Badge>
        </div>

        <button
          type="button"
          onClick={handleToggleSave}
          aria-label={isSaved ? `Unsave ${part.name}` : `Save ${part.name}`}
          className={`absolute top-3 right-3 h-8 w-8 rounded-full border flex items-center justify-center backdrop-blur-md transition ${
            isSaved
              ? "bg-primary border-primary text-primary-foreground"
              : "bg-black/45 border-white/20 text-white hover:bg-black/70"
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? "fill-current" : ""}`} />
        </button>
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-muted-foreground">
            <span className="truncate">{catMeta.shortName}</span>
            <span>{ZONES[part.zone]}</span>
          </div>

          <Link href={`/part/${part.id}`} className="block">
            <h3 className="font-bold text-base leading-snug group-hover:text-primary transition-colors line-clamp-2">
              {part.name}
            </h3>
          </Link>

          <div className="font-mono text-xs text-muted-foreground truncate">
            {part.code}
          </div>

          <div className="pt-1 space-y-1 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5 truncate">
              <Store className="w-3.5 h-3.5 shrink-0 text-primary" />
              <span className="truncate font-medium text-foreground/90">{part.shop}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted">
                {SUPPLIER_TYPES[part.type] ?? "Supplier"}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-primary" />
                {distKm} km
              </span>
              <span className="inline-flex items-center gap-1 text-primary font-medium">
                <Clock className="w-3.5 h-3.5" />
                {etaMins} min
              </span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
          <div>
            <span className="text-lg font-bold">₹{part.price.toLocaleString("en-IN")}</span>
            <span className="text-xs text-muted-foreground"> / unit</span>
          </div>

          {!isSupplier && part.qty > 0 ? (
            <Button
              type="button"
              size="sm"
              onClick={handleQuickAddToCart}
              className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-xs font-semibold"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Add
            </Button>
          ) : (
            <Button asChild size="sm" variant="outline" className="rounded-xl text-xs">
              <Link href={`/part/${part.id}`}>
                View <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
