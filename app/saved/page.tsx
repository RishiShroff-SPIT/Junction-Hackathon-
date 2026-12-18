"use client";

import React, { useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark } from "lucide-react";
import { usePartRelay } from "@/components/providers/partrelay-provider";
import { PartRelayShell } from "@/components/partrelay-shell";
import { PartCard } from "@/components/parts/part-card";
import { Button } from "@/components/ui/button";

export default function SavedPartsPage() {
  const router = useRouter();
  const { state, ready } = usePartRelay();

  useEffect(() => {
    if (ready && !state.me) {
      router.replace("/signin");
    }
  }, [ready, state.me, router]);

  const savedParts = useMemo(
    () => state.parts.filter((p) => state.saved.includes(p.id)),
    [state.parts, state.saved]
  );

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
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Saved Parts</h1>

        {savedParts.length === 0 ? (
          <div className="rounded-3xl border border-border bg-card p-12 text-center space-y-4">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-accent text-primary flex items-center justify-center">
              <Bookmark className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold">No saved parts</h2>
            <Button asChild className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl">
              <Link href="/categories">Browse Categories</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {savedParts.map((part) => (
              <PartCard key={part.id} part={part} />
            ))}
          </div>
        )}
      </div>
    </PartRelayShell>
  );
}
