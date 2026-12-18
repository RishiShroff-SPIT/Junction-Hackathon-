"use client";

import React from "react";
import Link from "next/link";
import { PartRelayShell } from "@/components/partrelay-shell";
import { Button } from "@/components/ui/button";

export default function NetworkRoadmapPage() {
  return (
    <PartRelayShell>
      <div className="space-y-6 max-w-4xl mx-auto">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          Nagpur Network
        </h1>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
            <h2 className="font-bold text-base">Phase 1 · Hingna MIDC</h2>
            <p className="text-sm text-muted-foreground">
              5 factories, 2 dealers, and 1 repair shop sharing local store inventory.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
            <h2 className="font-bold text-base">Phase 2 · MIHAN &amp; Butibori</h2>
            <p className="text-sm text-muted-foreground">
              Cross-cluster pickup estimates and urgent broadcasts across corridors.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
            <h2 className="font-bold text-base">Simple Stock Import</h2>
            <p className="text-sm text-muted-foreground">
              Paste comma- or tab-separated rows directly from registers or spreadsheets.
            </p>
          </div>
        </div>

        <Button asChild className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl">
          <Link href="/categories">Back to Categories</Link>
        </Button>
      </div>
    </PartRelayShell>
  );
}
