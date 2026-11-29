import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Loader2, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { queueDemoTour, queueSignupTour } from "@/components/app/product-tour";
import { ensureDemoFn, DEMO } from "@/lib/study.functions";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in · GapFinder AI" },
      { name: "description", content: "Sign in to find your knowledge gaps." },
      { property: "og:title", content: "Sign in · GapFinder AI" },
      { property: "og:description", content: "Sign in to find your knowledge gaps." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<"form" | "demo" | "forgot" | null>(null);
  const navigate = useNavigate();
  const ensureDemo = useServerFn(ensureDemoFn);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy("form");
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return void toast.error(error.message);
        navigate({ to: "/dashboard" });
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { full_name: name } },
        });
        if (error) return void toast.error(error.message);
        queueSignupTour();
        if (data.session) navigate({ to: "/dashboard" });
        else toast.success("Check your email to confirm your account");
      }
    } finally {
      setBusy(null);
    }
  }

  async function forgotPassword() {
    if (!email.trim()) {
      toast.error("Enter your email address first");
      return;
    }
    setBusy("forgot");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth`,
      });
      if (error) return void toast.error(error.message);
      toast.success("Password reset link sent to your email");
    } finally {
      setBusy(null);
    }
  }

  async function demo() {
    setBusy("demo");
    try {
      await ensureDemo();
      const { error } = await supabase.auth.signInWithPassword(DEMO);
      if (error) throw error;
      queueDemoTour();
      navigate({ to: "/dashboard" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Demo sign-in failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#111214] px-6 py-5 text-white sm:px-10">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-[#facc15]">
            <Search className="size-4.5 stroke-[2.5] text-[#111214]" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            GapFinder <span className="text-[#facc15]">AI</span>
          </span>
        </div>

        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              className="cursor-pointer text-sm text-neutral-400 transition-colors hover:text-[#facc15]"
            >
              Need help?
            </button>
          </DialogTrigger>
          <DialogContent className="max-w-sm rounded-2xl bg-white text-neutral-900">
            <DialogHeader>
              <DialogTitle className="text-[#111214]">Signing in to GapFinder AI</DialogTitle>
              <DialogDescription className="text-neutral-600">
                Use your registered email and password, create a new account, or click{" "}
                <span className="font-medium text-neutral-900">Try the demo account</span> to explore
                with pre-loaded Big Data Analytics study notes and diagnostics.
              </DialogDescription>
            </DialogHeader>
            <div className="rounded-xl bg-neutral-100 px-3.5 py-2.5 text-xs text-neutral-600">
              Demo credentials: <span className="font-medium text-neutral-900">{DEMO.email}</span> ·{" "}
              <span className="font-medium text-neutral-900">{DEMO.password}</span>
            </div>
          </DialogContent>
        </Dialog>
      </header>

      <main className="my-auto flex items-center justify-center py-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-[400px] rounded-[22px] bg-white px-8 py-9 text-neutral-900 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)]"
        >
          <div className="text-center">
            <h1 className="font-display text-[26px] font-bold tracking-tight text-[#111214]">
              {mode === "in" ? "Welcome back" : "Create an account"}
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              {mode === "in" ? "Find what you don't know" : "Start finding your knowledge gaps"}
            </p>
          </div>

          <form onSubmit={submit} className="mt-7 space-y-4">
            {mode === "up" && (
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs font-semibold text-neutral-700">
                  Full name
                </Label>
                <Input
                  id="name"
                  placeholder="Your full name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11 rounded-xl border-neutral-200 bg-neutral-100/90 px-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus-visible:ring-[#eab308]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-semibold text-neutral-700">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="name@company.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-xl border-neutral-200 bg-neutral-100/90 px-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus-visible:ring-[#eab308]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="pw" className="text-xs font-semibold text-neutral-700">
                  Password
                </Label>
                {mode === "in" && (
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={forgotPassword}
                    className="cursor-pointer text-xs font-medium text-[#b4690e] hover:underline disabled:opacity-50"
                  >
                    {busy === "forgot" ? "Sending..." : "Forgot?"}
                  </button>
                )}
              </div>
              <Input
                id="pw"
                type="password"
                placeholder="••••••••"
                minLength={6}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 rounded-xl border-neutral-200 bg-neutral-100/90 px-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus-visible:ring-[#eab308]"
              />
            </div>

            <Button
              type="submit"
              disabled={!!busy}
              className="mt-2 h-11 w-full rounded-xl bg-[#facc15] text-sm font-semibold text-[#111214] shadow-sm transition-colors hover:bg-[#eab308]"
            >
              {busy === "form" && <Loader2 className="size-4 animate-spin" />}
              {mode === "in" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <div className="mt-6 flex flex-col items-center gap-2 text-center">
            <p className="text-sm text-neutral-500">
              {mode === "in" ? "New here?" : "Already have an account?"}{" "}
              <button
                type="button"
                disabled={!!busy}
                onClick={() => setMode(mode === "in" ? "up" : "in")}
                className="cursor-pointer font-semibold text-[#b4690e] hover:underline disabled:opacity-50"
              >
                {mode === "in" ? "Create an account" : "Sign in"}
              </button>
            </p>

            <button
              type="button"
              disabled={!!busy}
              onClick={demo}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#111214] px-3.5 py-1.5 text-xs font-medium text-[#facc15] transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy === "demo" && <Loader2 className="size-3.5 animate-spin" />}
              Try the demo account
            </button>
          </div>
        </motion.div>
      </main>

      <footer className="pb-1 text-center text-xs tracking-wide text-neutral-400">
        Upload · Test · Diagnose · Plan
      </footer>
    </div>
  );
}
