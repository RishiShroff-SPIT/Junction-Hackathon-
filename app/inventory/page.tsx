"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, Pencil, Plus } from "lucide-react";
import { usePartRelay } from "@/components/providers/partrelay-provider";
import { PartRelayShell } from "@/components/partrelay-shell";
import { PartThumbnail } from "@/components/parts/part-card";
import {
  CATEGORY_NAMES,
  type PartItem,
  SUPPLIER_TYPES,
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
import { Textarea } from "@/components/ui/textarea";

const SAMPLE_BULK_ROWS = `Deep Groove Ball Bearing, SKF 6205, 5, 350
Inductive Proximity Sensor, LJ12A3, 6, 480
Siemens Power Contactor, 3RT2016, 4, 1450`;

export default function InventoryPage() {
  const router = useRouter();
  const { state, ready, busy, zone, callAction } = usePartRelay();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<PartItem | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  const [fName, setFName] = useState("");
  const [fCode, setFCode] = useState("");
  const [fSpec, setFSpec] = useState("");
  const [fCat, setFCat] = useState(0);
  const [fType, setFType] = useState(1);
  const [fZone, setFZone] = useState(zone);
  const [fQty, setFQty] = useState(1);
  const [fPrice, setFPrice] = useState(350);
  const [fMins, setFMins] = useState(15);
  const [fKm, setFKm] = useState(1.2);
  const [formErr, setFormErr] = useState("");

  const [bulkZone, setBulkZone] = useState(zone);
  const [bulkRows, setBulkRows] = useState("");
  const [bulkErr, setBulkErr] = useState("");

  useEffect(() => {
    if (ready && !state.me) {
      router.replace("/signin");
    }
  }, [ready, state.me, router]);

  if (!ready || !state.me) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground text-sm">
        Loading...
      </div>
    );
  }

  const myParts = state.parts.filter((p) => p.mine);
  const isSupplier = state.me.role === "supplier";

  const openAdd = () => {
    setEditingPart(null);
    setFName("");
    setFCode("");
    setFSpec("");
    setFCat(0);
    setFType(1);
    setFZone(zone);
    setFQty(1);
    setFPrice(350);
    setFMins(15);
    setFKm(1.2);
    setFormErr("");
    setEditModalOpen(true);
  };

  const openEdit = (p: PartItem) => {
    setEditingPart(p);
    setFName(p.name);
    setFCode(p.code);
    setFSpec(p.spec);
    setFCat(p.cat);
    setFType(p.type);
    setFZone(p.zone);
    setFQty(p.qty);
    setFPrice(p.price);
    setFMins(p.mins);
    setFKm(p.km);
    setFormErr("");
    setEditModalOpen(true);
  };

  const handleSavePart = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr("");
    const payload = {
      name: fName.trim(),
      code: fCode.trim(),
      spec: fSpec.trim(),
      cat: Number(fCat),
      type: Number(fType),
      zone: Number(fZone),
      qty: Number(fQty),
      price: Number(fPrice),
      mins: Number(fMins),
      km: Number(fKm),
    };
    try {
      if (editingPart) {
        await callAction(
          "edit",
          {
            item: {
              ...payload,
              id: editingPart.id,
              revision: editingPart.revision,
              previous: editingPart.qty,
            },
          },
          "Updated"
        );
      } else {
        await callAction("list", { items: [payload] }, "Added");
      }
      setEditModalOpen(false);
    } catch (err: unknown) {
      setFormErr((err as Error).message || "Could not save.");
    }
  };

  const inferCategory = (name: string) => {
    const low = name.toLowerCase();
    if (low.includes("bearing")) return 0;
    if (low.includes("sensor") || low.includes("probe") || low.includes("rtd")) return 1;
    if (low.includes("belt") || low.includes("coupling")) return 2;
    if (low.includes("valve") || low.includes("solenoid")) return 3;
    if (
      low.includes("contactor") ||
      low.includes("mcb") ||
      low.includes("relay") ||
      low.includes("smps") ||
      low.includes("switch")
    )
      return 4;
    if (
      low.includes("screw") ||
      low.includes("bolt") ||
      low.includes("nut") ||
      low.includes("washer")
    )
      return 5;
    if (low.includes("seal") || low.includes("ring") || low.includes("hose")) return 6;
    return 7;
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setBulkErr("");
    const lines = bulkRows
      .trim()
      .split(/\r?\n/)
      .filter((l) => l.trim());
    if (!lines.length) {
      setBulkErr("Enter at least one row.");
      return;
    }

    const items = [];
    for (let idx = 0; idx < lines.length; idx++) {
      const cols = lines[idx].split(/[\t,;]/).map((x) => x.trim());
      const [name, code, qtyRaw, priceRaw] = cols;
      const qty = Number(qtyRaw);
      const price = Number(priceRaw);
      if (
        cols.length < 4 ||
        !name ||
        !code ||
        !Number.isInteger(qty) ||
        qty <= 0 ||
        !Number.isInteger(price) ||
        price <= 0
      ) {
        setBulkErr(`Check row ${idx + 1}. Format: Name, Code, Qty, Price`);
        return;
      }
      items.push({
        name,
        code,
        qty,
        price,
        cat: inferCategory(name),
        type: 1,
        zone: Number(bulkZone),
        km: 1,
        mins: 15,
        spec: "",
      });
    }

    try {
      await callAction("list", { items }, `${items.length} added`);
      setBulkOpen(false);
      setBulkRows("");
    } catch (err: unknown) {
      setBulkErr((err as Error).message || "Import failed.");
    }
  };

  return (
    <PartRelayShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Inventory</h1>

          {isSupplier && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setBulkZone(zone);
                  setBulkErr("");
                  setBulkOpen(true);
                }}
                className="rounded-xl"
              >
                <FileSpreadsheet className="w-4 h-4 text-primary" />
                Paste Stock
              </Button>
              <Button
                type="button"
                onClick={openAdd}
                className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
              >
                <Plus className="w-4 h-4" />
                Add Part
              </Button>
            </div>
          )}
        </div>

        {!isSupplier ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">
              Sign in as a supplier to manage inventory.
            </p>
          </div>
        ) : myParts.length === 0 ? (
          <div className="rounded-3xl border border-border bg-card p-12 text-center space-y-4">
            <h2 className="text-lg font-bold">No parts listed</h2>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                onClick={openAdd}
                className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
              >
                <Plus className="w-4 h-4" />
                Add Part
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBulkOpen(true)}
                className="rounded-xl"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Paste Stock
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {myParts.map((p) => (
              <article
                key={p.id}
                className="rounded-2xl border border-border bg-card overflow-hidden flex flex-col"
              >
                <div className="relative">
                  <PartThumbnail part={p} className="h-40" />
                  <Badge
                    className={`absolute top-3 left-3 border-0 ${
                      p.qty > 0 ? "bg-[#4f7754] text-white" : "bg-amber-600 text-white"
                    }`}
                  >
                    {p.qty} left
                  </Badge>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="font-mono text-[11px] text-muted-foreground">
                      {CATEGORY_NAMES[p.cat]} · {ZONES[p.zone]}
                    </div>
                    <h3 className="font-bold text-base line-clamp-2">{p.name}</h3>
                    <div className="font-mono text-xs text-muted-foreground">{p.code}</div>
                  </div>
                  <div className="pt-3 border-t border-border flex items-center justify-between">
                    <span className="font-bold">₹{p.price.toLocaleString("en-IN")}</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openEdit(p)}
                      className="rounded-xl text-xs"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPart ? "Edit Part" : "Add Part"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSavePart} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="p-name">Part name</Label>
              <Input id="p-name" value={fName} onChange={(e) => setFName(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-code">Part code</Label>
              <Input id="p-code" value={fCode} onChange={(e) => setFCode(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-spec">Spec (optional)</Label>
              <Input id="p-spec" value={fSpec} onChange={(e) => setFSpec(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="p-cat">Category</Label>
                <select
                  id="p-cat"
                  value={fCat}
                  onChange={(e) => setFCat(Number(e.target.value))}
                  className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  {CATEGORY_NAMES.map((c, i) => (
                    <option key={c} value={i}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-type">Type</Label>
                <select
                  id="p-type"
                  value={fType}
                  onChange={(e) => setFType(Number(e.target.value))}
                  className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  {SUPPLIER_TYPES.map((t, i) => (
                    <option key={t} value={i}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-zone">Area</Label>
              <select
                id="p-zone"
                value={fZone}
                onChange={(e) => setFZone(Number(e.target.value))}
                className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-sm"
              >
                {ZONES.map((z, i) => (
                  <option key={z} value={i}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="p-qty">Units</Label>
                <Input
                  id="p-qty"
                  type="number"
                  min={0}
                  max={1000000}
                  value={fQty}
                  onChange={(e) => setFQty(Number(e.target.value))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-price">Price (₹)</Label>
                <Input
                  id="p-price"
                  type="number"
                  min={1}
                  max={1000000}
                  value={fPrice}
                  onChange={(e) => setFPrice(Number(e.target.value))}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="p-mins">Ready (mins)</Label>
                <Input
                  id="p-mins"
                  type="number"
                  min={1}
                  max={1440}
                  value={fMins}
                  onChange={(e) => setFMins(Number(e.target.value))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-km">Distance (km)</Label>
                <Input
                  id="p-km"
                  type="number"
                  min={0}
                  max={50}
                  step="0.1"
                  value={fKm}
                  onChange={(e) => setFKm(Number(e.target.value))}
                  required
                />
              </div>
            </div>
            {formErr && <p className="text-sm text-destructive font-medium">{formErr}</p>}
            <Button
              type="submit"
              disabled={busy}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
            >
              Save
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Paste Stock</DialogTitle>
            <DialogDescription>
              Four columns: Name, Code, Qty, Price (₹).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleBulkImport} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="bulk-zone">Area</Label>
              <select
                id="bulk-zone"
                value={bulkZone}
                onChange={(e) => setBulkZone(Number(e.target.value))}
                className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-sm"
              >
                {ZONES.map((z, i) => (
                  <option key={z} value={i}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="bulk-rows">Rows</Label>
                <button
                  type="button"
                  onClick={() => setBulkRows(SAMPLE_BULK_ROWS)}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Fill sample
                </button>
              </div>
              <Textarea
                id="bulk-rows"
                rows={5}
                value={bulkRows}
                onChange={(e) => setBulkRows(e.target.value)}
                placeholder="Deep Groove Ball Bearing, SKF 6205, 5, 350"
                required
              />
            </div>
            {bulkErr && <p className="text-sm text-destructive font-medium">{bulkErr}</p>}
            <Button
              type="submit"
              disabled={busy}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
            >
              Import
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </PartRelayShell>
  );
}
