"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Bell,
  Box,
  ChevronRight,
  ClipboardList,
  Home,
  LogOut,
  MapPin,
  Moon,
  Radio,
  ShoppingCart,
  Sun,
} from "lucide-react";
import { toast } from "sonner";
import { usePartRelay } from "@/components/providers/partrelay-provider";
import {
  URGENT_DEADLINES,
  ZONES,
  getCategoryById,
  getCategoryBySlug,
} from "@/lib/partrelay";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PartRelayLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-extrabold tracking-tight ${className}`}>
      <svg viewBox="0 0 40 40" className="w-8 h-8 shrink-0 text-primary fill-current" aria-hidden="true">
        <path d="M20 1 37 10.5v19L20 39l-7-4 17-9.6V14.6L20 9 10 14.6v11L3 30V10.5Z" />
        <path d="m20 13 7 4v7L13 32v-8l7-4-7-4Z" />
      </svg>
      <span className="text-xl tracking-tight">PartRelay</span>
    </span>
  );
}

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === "dark";

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="rounded-full border-border bg-card/80 backdrop-blur-sm hover:border-primary hover:text-primary"
    >
      {mounted ? (
        isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />
      ) : (
        <Sun className="w-4 h-4 opacity-50" />
      )}
    </Button>
  );
}

export function PartRelayShell({
  children,
  fullBleed = false,
  hideSubNav = false,
}: {
  children: React.ReactNode;
  fullBleed?: boolean;
  hideSubNav?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    state,
    online,
    zone,
    setZone,
    activeCategory,
    cartCount,
    unreadCount,
    urgentOpen,
    setUrgentOpen,
    urgentInitialQuery,
    openUrgentModal,
    callAction,
    logout,
  } = usePartRelay();

  const me = state.me;
  const isSupplier = me?.role === "supplier";

  const [accountOpen, setAccountOpen] = useState(false);
  const [areaOpen, setAreaOpen] = useState(false);
  const [notifStatus, setNotifStatus] = useState("");

  // Urgent request form state
  const [uName, setUName] = useState("");
  const [uCode, setUCode] = useState("");
  const [uQty, setUQty] = useState(1);
  const [uDeadline, setUDeadline] = useState(0);
  const [uZone, setUZone] = useState(zone);
  const [uErr, setUErr] = useState("");
  const [uSubmitting, setUSubmitting] = useState(false);

  useEffect(() => {
    if (urgentOpen) {
      setUName(urgentInitialQuery || "");
      setUCode("");
      setUQty(1);
      setUDeadline(0);
      setUZone(zone);
      setUErr("");
    }
  }, [urgentOpen, urgentInitialQuery, zone]);

  // Determine contextual breadcrumb items: Home > Current Category > Cart > Checkout
  const resolvedCategory = (() => {
    if (pathname.startsWith("/category/")) {
      const slug = pathname.split("/")[2];
      if (slug === "all") return { slug: "all", name: "All Parts" };
      const meta = getCategoryBySlug(slug);
      return meta ? { slug: meta.slug, name: meta.name } : activeCategory;
    }
    if (pathname.startsWith("/part/")) {
      const id = pathname.split("/")[2];
      const part = state.parts.find((p) => p.id === id);
      if (part) {
        const meta = getCategoryById(part.cat);
        return { slug: meta.slug, name: meta.name };
      }
    }
    return activeCategory;
  })();

  const isCategoryRoute = pathname.startsWith("/category/");
  const isPartRoute = pathname.startsWith("/part/");
  const isCartRoute = pathname.startsWith("/cart");
  const isCheckoutRoute = pathname.startsWith("/requests");

  const handleUrgentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uName.trim()) {
      setUErr("Enter the part name or code.");
      return;
    }
    setUSubmitting(true);
    setUErr("");
    try {
      await callAction(
        "urgent",
        {
          name: uName.trim(),
          code: uCode.trim(),
          qty: Number(uQty) || 1,
          deadline: Number(uDeadline),
          zone: Number(uZone),
        },
        "Urgent request sent"
      );
      setUrgentOpen(false);
      router.push("/requests");
    } catch (err: unknown) {
      setUErr((err as Error).message || "Could not send request.");
    } finally {
      setUSubmitting(false);
    }
  };

  const handleDesktopAlerts = async () => {
    try {
      if ("Notification" in window) {
        const perm = await Notification.requestPermission();
        setNotifStatus(perm === "granted" ? "Desktop alerts enabled." : "In-app alerts active.");
      } else {
        setNotifStatus("In-app alerts active.");
      }
    } catch {
      setNotifStatus("In-app alerts active.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-5 min-w-0">
            <Link
              href={me ? "/categories" : "/signin"}
              className="hover:opacity-90 transition shrink-0"
            >
              <PartRelayLogo />
            </Link>

            {/* Contextual Navigation on inner pages: Home > Current Category > Cart > Checkout */}
            {me && !hideSubNav && (
              <nav className="hidden md:flex items-center gap-1.5 text-sm" aria-label="Flow navigation">
                <Link
                  href="/categories"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition ${
                    pathname === "/" || pathname === "/categories"
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                  }`}
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>Home</span>
                </Link>

                {resolvedCategory && (isCategoryRoute || isPartRoute || isCartRoute || isCheckoutRoute) && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60" />
                    <Link
                      href={`/category/${resolvedCategory.slug}`}
                      className={`px-2.5 py-1.5 rounded-lg font-medium transition ${
                        isCategoryRoute || isPartRoute
                          ? "bg-accent text-accent-foreground"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                      }`}
                    >
                      {resolvedCategory.name}
                    </Link>
                  </>
                )}

                {!isSupplier && (isCartRoute || isCheckoutRoute || cartCount > 0) && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60" />
                    <Link
                      href="/cart"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition ${
                        isCartRoute
                          ? "bg-accent text-accent-foreground"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                      }`}
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>Cart</span>
                      {cartCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold leading-none">
                          {cartCount}
                        </span>
                      )}
                    </Link>
                  </>
                )}

                {(isCartRoute || isCheckoutRoute || unreadCount > 0) && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60" />
                    <Link
                      href="/requests"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition ${
                        isCheckoutRoute
                          ? "bg-accent text-accent-foreground"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                      }`}
                    >
                      <ClipboardList className="w-3.5 h-3.5" />
                      <span>{isSupplier ? "Requests" : "Checkout"}</span>
                      {unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold leading-none">
                          {unreadCount}
                        </span>
                      )}
                    </Link>
                  </>
                )}

                {isSupplier && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60" />
                    <Link
                      href="/inventory"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition ${
                        pathname.startsWith("/inventory")
                          ? "bg-accent text-accent-foreground"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                      }`}
                    >
                      <Box className="w-3.5 h-3.5" />
                      <span>Inventory</span>
                    </Link>
                  </>
                )}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {me && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAreaOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border-border bg-background/70"
              >
                <MapPin className="w-3.5 h-3.5 text-primary" />
                <span>{ZONES[zone]}</span>
              </Button>
            )}

            {me && !isSupplier && !hideSubNav && (
              <Button
                type="button"
                size="sm"
                onClick={() => openUrgentModal("")}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-full"
              >
                <Radio className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Urgent</span>
              </Button>
            )}

            {me && !isSupplier && (
              <Link
                href="/cart"
                className="relative inline-flex items-center justify-center h-9 w-9 rounded-full border border-border bg-background/70 hover:border-primary"
                aria-label="Cart"
              >
                <ShoppingCart className="w-4 h-4" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}

            {me && (
              <Link
                href="/requests"
                className="relative inline-flex items-center justify-center h-9 w-9 rounded-full border border-border bg-background/70 hover:border-primary"
                aria-label="Requests"
              >
                <ClipboardList className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </Link>
            )}

            <ThemeToggle />

            {me ? (
              <button
                type="button"
                onClick={() => setAccountOpen(true)}
                aria-label="Account menu"
                className="h-9 w-9 rounded-full bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center hover:opacity-90 transition"
              >
                {me.company.slice(0, 2).toUpperCase()}
              </button>
            ) : (
              <Button asChild size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full">
                <Link href="/signin">Sign in</Link>
              </Button>
            )}
          </div>
        </div>

        {/* Mobile Contextual Flow Bar */}
        {me && !hideSubNav && (
          <div className="md:hidden border-t border-border/70 px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto scrollbar-none text-xs">
            <Link
              href="/categories"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium whitespace-nowrap ${
                pathname === "/" || pathname === "/categories"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground"
              }`}
            >
              <Home className="w-3 h-3" />
              Home
            </Link>
            {resolvedCategory && (
              <>
                <ChevronRight className="w-3 h-3 text-muted-foreground shrink-0" />
                <Link
                  href={`/category/${resolvedCategory.slug}`}
                  className={`px-2.5 py-1 rounded-full font-medium whitespace-nowrap ${
                    isCategoryRoute || isPartRoute
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {resolvedCategory.name}
                </Link>
              </>
            )}
            {!isSupplier && (isCartRoute || isCheckoutRoute || cartCount > 0) && (
              <>
                <ChevronRight className="w-3 h-3 text-muted-foreground shrink-0" />
                <Link
                  href="/cart"
                  className={`px-2.5 py-1 rounded-full font-medium whitespace-nowrap ${
                    isCartRoute
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Cart{cartCount > 0 ? ` (${cartCount})` : ""}
                </Link>
              </>
            )}
            {(isCartRoute || isCheckoutRoute) && (
              <>
                <ChevronRight className="w-3 h-3 text-muted-foreground shrink-0" />
                <Link
                  href="/requests"
                  className={`px-2.5 py-1 rounded-full font-medium whitespace-nowrap ${
                    isCheckoutRoute
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Checkout
                </Link>
              </>
            )}
          </div>
        )}
      </header>

      <main className={fullBleed ? "flex-1 flex flex-col" : "flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6"}>
        {children}
      </main>

      <footer className="border-t border-border bg-card/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">PartRelay</span>
            <span>·</span>
            <span>{ZONES[zone]}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  !me ? "bg-zinc-400" : online ? "bg-primary" : "bg-amber-500"
                }`}
              />
              {!me ? "Offline" : online ? "Live" : "Reconnecting"}
            </span>
          </div>
          <div className="flex items-center gap-4">
            {me && (
              <Link href="/saved" className="hover:text-foreground transition">
                Saved
              </Link>
            )}
            {isSupplier && (
              <Link href="/inventory" className="hover:text-foreground transition">
                Inventory
              </Link>
            )}
            <Link href="/network" className="hover:text-foreground transition">
              About
            </Link>
          </div>
        </div>
      </footer>

      {/* Zone Selector Dialog */}
      <Dialog open={areaOpen} onOpenChange={setAreaOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Industrial Area</DialogTitle>
            <DialogDescription>Select your cluster for local distances.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 py-1">
            {ZONES.map((zName, idx) => (
              <button
                key={zName}
                type="button"
                onClick={() => {
                  setZone(idx);
                  setAreaOpen(false);
                  toast.success(`Location: ${zName}`);
                }}
                className={`flex items-center justify-between p-3 rounded-xl border text-left transition ${
                  zone === idx
                    ? "border-primary bg-accent/60 text-foreground"
                    : "border-border hover:border-foreground/30"
                }`}
              >
                <span className="font-medium text-sm">{zName}</span>
                {zone === idx && <Badge className="bg-primary text-primary-foreground">Active</Badge>}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Account Dialog */}
      <Dialog open={accountOpen} onOpenChange={setAccountOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Account</DialogTitle>
          </DialogHeader>
          {me && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl border border-border bg-muted/40 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm">{me.company}</div>
                  <div className="text-xs font-mono text-muted-foreground">@{me.login}</div>
                </div>
                <Badge variant="outline" className="capitalize">
                  {me.role}
                </Badge>
              </div>
              <div className="flex flex-col gap-2">
                <Button type="button" variant="outline" onClick={handleDesktopAlerts}>
                  <Bell className="w-4 h-4" />
                  Desktop Alerts
                </Button>
                {notifStatus && <p className="text-xs text-muted-foreground">{notifStatus}</p>}
                <Button
                  type="button"
                  variant="destructive"
                  onClick={async () => {
                    setAccountOpen(false);
                    await logout();
                    router.push("/signin");
                  }}
                >
                  <LogOut className="w-4 h-4" />
                  Sign out
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Urgent Request Dialog */}
      <Dialog open={urgentOpen} onOpenChange={setUrgentOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-primary" />
              Urgent Request
            </DialogTitle>
            <DialogDescription>
              Notify nearby suppliers for a missing part.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUrgentSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="urgent-name">Part name or code</Label>
              <Input
                id="urgent-name"
                value={uName}
                onChange={(e) => setUName(e.target.value)}
                placeholder="e.g. SKF 6206 Bearing"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="urgent-code">Details (optional)</Label>
              <Input
                id="urgent-code"
                value={uCode}
                onChange={(e) => setUCode(e.target.value)}
                placeholder="Dimensions or machine model"
              />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="space-y-1.5">
                <Label htmlFor="urgent-qty">Qty</Label>
                <Input
                  id="urgent-qty"
                  type="number"
                  min={1}
                  max={10000}
                  value={uQty}
                  onChange={(e) => setUQty(Number(e.target.value))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="urgent-deadline">Needed</Label>
                <select
                  id="urgent-deadline"
                  value={uDeadline}
                  onChange={(e) => setUDeadline(Number(e.target.value))}
                  className="w-full h-9 rounded-md border border-input bg-background px-2 text-sm"
                >
                  {URGENT_DEADLINES.map((d, idx) => (
                    <option key={d} value={idx}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="urgent-zone">Area</Label>
                <select
                  id="urgent-zone"
                  value={uZone}
                  onChange={(e) => setUZone(Number(e.target.value))}
                  className="w-full h-9 rounded-md border border-input bg-background px-2 text-sm"
                >
                  {ZONES.map((z, idx) => (
                    <option key={z} value={idx}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {uErr && <p className="text-sm text-destructive font-medium">{uErr}</p>}
            <Button
              type="submit"
              disabled={uSubmitting}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
            >
              {uSubmitting ? "Sending..." : "Send Urgent Request"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
