"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Box,
  Eye,
  EyeOff,
  Search,
} from "lucide-react";
import { usePartRelay } from "@/components/providers/partrelay-provider";
import { PartRelayLogo, ThemeToggle } from "@/components/partrelay-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SignInView() {
  const router = useRouter();
  const { state, ready, busy, login, register, demoLogin } = usePartRelay();

  const [role, setRole] = useState<"buyer" | "supplier">("buyer");
  const [isRegister, setIsRegister] = useState(false);
  const [company, setCompany] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ready && state.me) {
      router.replace("/categories");
    }
  }, [ready, state.me, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanLogin = username.trim();
    if (isRegister && !company.trim()) {
      setError("Enter your company or shop name.");
      return;
    }
    if (cleanLogin.length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }
    if (password.length < 4) {
      setError("Password must be at least 4 characters.");
      return;
    }

    try {
      if (isRegister) {
        await register({
          login: cleanLogin,
          password,
          company: company.trim(),
          role,
        });
      } else {
        await login({
          login: cleanLogin,
          password,
          role,
        });
      }
      router.push("/categories");
    } catch (err: unknown) {
      setError((err as Error).message || "Could not sign in.");
    }
  };

  const handleDemo = async (demoRole: "buyer" | "supplier") => {
    setError("");
    try {
      await demoLogin(demoRole);
      router.push("/categories");
    } catch (err: unknown) {
      setError((err as Error).message || "Demo sign-in failed.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors">
      <header className="border-b border-border bg-card/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <PartRelayLogo />
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs font-medium text-muted-foreground">
              Nagpur MIDC &amp; MIHAN
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:py-10">
        <section className="w-full max-w-5xl grid lg:grid-cols-[1.05fr_1fr] rounded-3xl border border-border bg-card shadow-xl overflow-hidden">
          {/* Left Panel */}
          <div className="relative p-8 sm:p-11 flex flex-col justify-between bg-[#141c16] text-[#eef3ec] overflow-hidden min-h-[260px] lg:min-h-[540px]">
            <img
              src="/gear.png"
              alt=""
              className="absolute inset-0 w-full h-full object-cover object-right opacity-25 mix-blend-luminosity"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-[#111813]/95 via-[#18241b]/85 to-[#2c4230]/55" />

            <div className="relative z-10 space-y-4">
              <span className="inline-block text-xs font-mono uppercase tracking-widest text-[#9cc29f]">
                Local Spares Network
              </span>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
                Find spare parts. <span className="text-[#8fbf94]">Fast.</span>
              </h1>
              <p className="text-sm sm:text-base text-[#c5d1c7] max-w-sm">
                Connect with nearby factories, dealers, and repair shops across Hingna, MIHAN, and Butibori.
              </p>
            </div>

            <div className="relative z-10 pt-8 text-xs text-[#9cb09f] font-mono">
              5 factories · 2 dealers · 1 repair shop · Live stock
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-6 sm:p-10 flex flex-col justify-center bg-card">
            <div className="max-w-sm w-full mx-auto space-y-5">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  {isRegister ? "Create account" : "Sign in"}
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {role === "buyer"
                    ? "Browse stock and request local pickup."
                    : "Manage stock and respond to requests."}
                </p>
              </div>

              {/* Role Toggle */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-muted border border-border">
                <button
                  type="button"
                  onClick={() => {
                    setRole("buyer");
                    setError("");
                  }}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition ${
                    role === "buyer"
                      ? "bg-card text-primary shadow-xs border border-border/70"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Search className="w-4 h-4" />
                  Buyer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRole("supplier");
                    setError("");
                  }}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition ${
                    role === "supplier"
                      ? "bg-card text-primary shadow-xs border border-border/70"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Box className="w-4 h-4" />
                  Supplier
                </button>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
                {isRegister && (
                  <div className="space-y-1.5">
                    <Label htmlFor="company">Company or shop</Label>
                    <Input
                      id="company"
                      name="company"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="e.g. Apex Auto Stampings"
                      maxLength={60}
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="login">Username</Label>
                  <Input
                    id="login"
                    name="login"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter username"
                    autoComplete="username"
                    maxLength={40}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showPass ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 4 characters"
                      autoComplete={isRegister ? "new-password" : "current-password"}
                      maxLength={128}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? "Hide password" : "Show password"}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs sm:text-sm text-destructive font-medium"
                  >
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={busy}
                  className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl"
                >
                  {busy
                    ? "Please wait..."
                    : isRegister
                    ? `Create ${role} account`
                    : `Sign in as ${role}`}
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </form>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister((r) => !r);
                    setError("");
                  }}
                  className="text-xs sm:text-sm font-medium text-muted-foreground hover:text-primary transition"
                >
                  {isRegister
                    ? "Already have an account? Sign in"
                    : `New user? Create a ${role} account`}
                </button>
              </div>

              <div className="pt-3 border-t border-border grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => handleDemo("buyer")}
                  className="h-9 rounded-xl text-xs font-semibold"
                >
                  Demo Buyer
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => handleDemo("supplier")}
                  className="h-9 rounded-xl text-xs font-semibold"
                >
                  Demo Supplier
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
