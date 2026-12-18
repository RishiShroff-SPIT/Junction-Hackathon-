"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ThemeProvider } from "next-themes";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import {
  type CartEntry,
  type RelayState,
  STATUS_NAMES,
} from "@/lib/partrelay";

const EMPTY_STATE: RelayState = {
  me: null,
  parts: [],
  orders: [],
  saved: [],
};

interface ActiveCategoryRef {
  slug: string;
  name: string;
}

interface PartRelayContextValue {
  state: RelayState;
  token: string | null;
  ready: boolean;
  busy: boolean;
  online: boolean;
  zone: number;
  setZone: (zone: number) => void;
  activeCategory: ActiveCategoryRef | null;
  setActiveCategory: (cat: ActiveCategoryRef | null) => void;
  cart: CartEntry[];
  cartCount: number;
  addToCart: (partId: string, qty?: number) => void;
  updateCartQty: (partId: string, qty: number) => void;
  removeFromCart: (partId: string) => void;
  clearCart: () => void;
  unreadCount: number;
  urgentOpen: boolean;
  setUrgentOpen: (open: boolean) => void;
  urgentInitialQuery: string;
  openUrgentModal: (initialQuery?: string) => void;
  login: (params: {
    login: string;
    password: string;
    role: "buyer" | "supplier";
  }) => Promise<void>;
  register: (params: {
    login: string;
    password: string;
    company: string;
    role: "buyer" | "supplier";
  }) => Promise<void>;
  demoLogin: (role: "buyer" | "supplier") => Promise<void>;
  logout: () => Promise<void>;
  callAction: (
    action: string,
    data?: Record<string, unknown>,
    successMsg?: string
  ) => Promise<RelayState>;
  refreshState: () => Promise<void>;
}

const PartRelayContext = createContext<PartRelayContextValue | null>(null);

const SESSION_KEY = "relaySession";
const CART_KEY = "partrelay_cart_v1";
const ACTIVE_CAT_KEY = "partrelay_active_cat_v1";

async function apiPost<T = Record<string, unknown>>(
  action: string,
  data: Record<string, unknown> = {},
  token: string | null = null
): Promise<T> {
  const res = await fetch("/api", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Relay-Session": token || "",
    },
    body: JSON.stringify({ ...data, action }),
    signal: AbortSignal.timeout(15000),
  });

  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("application/json")) {
    throw new Error("Connection interrupted. Reload to continue.");
  }
  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    const err = new Error((json.error as string) || "Request failed") as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  return json as T;
}

function PartRelayInner({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<RelayState>(EMPTY_STATE);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(true);
  const [zone, setZoneState] = useState(0);
  const [activeCategory, setActiveCategoryState] = useState<ActiveCategoryRef | null>(null);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [urgentOpen, setUrgentOpen] = useState(false);
  const [urgentInitialQuery, setUrgentInitialQuery] = useState("");

  const epochRef = useRef(0);
  const pollingRef = useRef(false);
  const lastSigRef = useRef("");
  const notifiedRef = useRef<Set<string>>(new Set());

  // Persist cart and active category
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
      const savedCat = sessionStorage.getItem(ACTIVE_CAT_KEY);
      if (savedCat) {
        const parsedCat = JSON.parse(savedCat);
        if (parsedCat?.slug && parsedCat?.name) setActiveCategoryState(parsedCat);
      }
    } catch {
      // ignore invalid storage
    }
  }, []);

  const setActiveCategory = useCallback((cat: ActiveCategoryRef | null) => {
    setActiveCategoryState(cat);
    try {
      if (cat) sessionStorage.setItem(ACTIVE_CAT_KEY, JSON.stringify(cat));
      else sessionStorage.removeItem(ACTIVE_CAT_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart]);

  const clearSession = useCallback(() => {
    epochRef.current += 1;
    sessionStorage.removeItem(SESSION_KEY);
    setToken(null);
    lastSigRef.current = "";
    notifiedRef.current.clear();
    setState(EMPTY_STATE);
  }, []);

  const applyState = useCallback(
    (next: RelayState, initial = false) => {
      const sig = JSON.stringify(next);
      setOnline(true);
      if (!initial && lastSigRef.current === sig) return;
      lastSigRef.current = sig;
      setState(next);

      if (initial && next.me) {
        const storedZone = Number(localStorage.getItem(`area-${next.me.id}`) || 0);
        if (!Number.isNaN(storedZone) && storedZone >= 0 && storedZone <= 2) {
          setZoneState(storedZone);
        }
      }

      if (next.me) {
        const unread = next.orders.filter(
          (o) => o.incoming && o.updated > (next.me?.seen ?? 0)
        );
        const fresh = unread.filter(
          (o) => !notifiedRef.current.has(`${o.key}${o.updated}`)
        );
        if (fresh.length && !initial) {
          const first = fresh[0];
          const label =
            first.state === 0 ? "Urgent request" : STATUS_NAMES[first.state];
          toast.info(`${label} · ${first.name} × ${first.qty}`);
          fresh.forEach((o) =>
            notifiedRef.current.add(`${o.key}${o.updated}`)
          );
        }
      }
    },
    []
  );

  const syncWithToken = useCallback(
    async (activeToken: string, initial = false) => {
      if (!activeToken || pollingRef.current) return;
      pollingRef.current = true;
      const turn = epochRef.current;
      try {
        const data = (await apiPost("state", {}, activeToken)) as RelayState;
        if (turn === epochRef.current) {
          applyState(data, initial);
        }
      } catch (e: unknown) {
        const err = e as Error & { status?: number };
        if (err.status === 401) {
          clearSession();
        } else {
          setOnline(false);
        }
      } finally {
        pollingRef.current = false;
      }
    },
    [applyState, clearSession]
  );

  // Hydrate existing session on mount
  useEffect(() => {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      setToken(saved);
      syncWithToken(saved, true).finally(() => setReady(true));
    } else {
      setReady(true);
    }
  }, [syncWithToken]);

  // 3-second polling + focus/visibility sync
  useEffect(() => {
    if (!token) return;
    const interval = setInterval(() => {
      syncWithToken(token, false);
    }, 3000);
    const onFocus = () => syncWithToken(token, false);
    const onVis = () => {
      if (!document.hidden) syncWithToken(token, false);
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [token, syncWithToken]);

  const setZone = useCallback(
    (z: number) => {
      setZoneState(z);
      if (state.me) {
        localStorage.setItem(`area-${state.me.id}`, String(z));
      }
    },
    [state.me]
  );

  const login = useCallback(
    async ({
      login: userLogin,
      password,
      role,
    }: {
      login: string;
      password: string;
      role: "buyer" | "supplier";
    }) => {
      setBusy(true);
      try {
        const res = await apiPost<{ token: string }>("login", {
          login: userLogin,
          password,
          role,
        });
        sessionStorage.setItem(SESSION_KEY, res.token);
        setToken(res.token);
        const next = (await apiPost("state", {}, res.token)) as RelayState;
        applyState(next, true);
        toast.success(`Signed in as ${next.me?.company ?? userLogin}`);
      } finally {
        setBusy(false);
      }
    },
    [applyState]
  );

  const register = useCallback(
    async ({
      login: userLogin,
      password,
      company,
      role,
    }: {
      login: string;
      password: string;
      company: string;
      role: "buyer" | "supplier";
    }) => {
      setBusy(true);
      try {
        const res = await apiPost<{ token: string }>("register", {
          login: userLogin,
          password,
          company,
          role,
        });
        sessionStorage.setItem(SESSION_KEY, res.token);
        setToken(res.token);
        const next = (await apiPost("state", {}, res.token)) as RelayState;
        applyState(next, true);
        toast.success(`Account created for ${company}`);
      } finally {
        setBusy(false);
      }
    },
    [applyState]
  );

  const demoLogin = useCallback(
    async (role: "buyer" | "supplier") => {
      await login({
        login: role === "buyer" ? "buyer_demo" : "supplier_demo",
        password: "PartRelay#2026",
        role,
      });
    },
    [login]
  );

  const logout = useCallback(async () => {
    setBusy(true);
    try {
      if (token) {
        await apiPost("logout", {}, token).catch(() => {});
      }
      clearSession();
      toast.success("Signed out");
    } finally {
      setBusy(false);
    }
  }, [token, clearSession]);

  const callAction = useCallback(
    async (
      action: string,
      data: Record<string, unknown> = {},
      successMsg?: string
    ) => {
      setBusy(true);
      epochRef.current += 1;
      try {
        const next = (await apiPost(action, data, token)) as RelayState;
        applyState(next, false);
        if (successMsg) toast.success(successMsg);
        return next;
      } catch (e: unknown) {
        const err = e as Error & { status?: number };
        if (err.status === 401) clearSession();
        throw e;
      } finally {
        setBusy(false);
      }
    },
    [token, applyState, clearSession]
  );

  const refreshState = useCallback(async () => {
    if (token) await syncWithToken(token, false);
  }, [token, syncWithToken]);

  const addToCart = useCallback((partId: string, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.partId === partId);
      if (existing) {
        return prev.map((c) =>
          c.partId === partId ? { ...c, qty: c.qty + qty } : c
        );
      }
      return [...prev, { partId, qty, addedAt: Date.now() }];
    });
  }, []);

  const updateCartQty = useCallback((partId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((c) => c.partId !== partId));
      return;
    }
    setCart((prev) =>
      prev.map((c) => (c.partId === partId ? { ...c, qty } : c))
    );
  }, []);

  const removeFromCart = useCallback((partId: string) => {
    setCart((prev) => prev.filter((c) => c.partId !== partId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const openUrgentModal = useCallback((initialQuery = "") => {
    setUrgentInitialQuery(initialQuery);
    setUrgentOpen(true);
  }, []);

  const unreadCount = useMemo(() => {
    if (!state.me) return 0;
    return state.orders.filter(
      (o) => o.incoming && o.updated > (state.me?.seen ?? 0)
    ).length;
  }, [state.me, state.orders]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const value: PartRelayContextValue = {
    state,
    token,
    ready,
    busy,
    online,
    zone,
    setZone,
    activeCategory,
    setActiveCategory,
    cart,
    cartCount,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    unreadCount,
    urgentOpen,
    setUrgentOpen,
    urgentInitialQuery,
    openUrgentModal,
    login,
    register,
    demoLogin,
    logout,
    callAction,
    refreshState,
  };

  return (
    <PartRelayContext.Provider value={value}>
      {children}
      <Toaster position="bottom-center" />
    </PartRelayContext.Provider>
  );
}

export function PartRelayProvider({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
    >
      <PartRelayInner>{children}</PartRelayInner>
    </ThemeProvider>
  );
}

export function usePartRelay() {
  const ctx = useContext(PartRelayContext);
  if (!ctx) {
    throw new Error("usePartRelay must be used within PartRelayProvider");
  }
  return ctx;
}
