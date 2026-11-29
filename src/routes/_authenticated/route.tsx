import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { BookOpen, Bot, CalendarClock, Compass, Cpu, LayoutDashboard, Layers, LogOut, Plus, PlayCircle, Activity, Menu, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SubjectProvider, useSubject } from "@/hooks/use-subject";
import { NewSubjectDialog } from "@/components/app/new-subject";
import { MaterialViewer } from "@/components/app/material-viewer";
import { ProductTour, triggerGuidedTour } from "@/components/app/product-tour";
import { ProfilePopover } from "@/components/app/profile-card";
import { DEMO } from "@/lib/study.functions";
import { profileQuery } from "@/lib/queries";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: Layout,
});

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/materials", label: "Materials", icon: BookOpen },
  { to: "/topics", label: "Topic Map", icon: Layers },
  { to: "/quiz", label: "Diagnostic Quiz", icon: PlayCircle },
  { to: "/gaps", label: "Gap Report", icon: Activity },
  { to: "/plan", label: "Revision Plan", icon: CalendarClock },
  { to: "/tutor", label: "AI Tutor", icon: Bot },
] as const;

function Sidebar() {
  const { subjects, subject, setSubjectId } = useSubject();
  const { data: profile } = useQuery(profileQuery());
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const isDemo = profile?.email === DEMO.email;
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="flex h-full flex-col bg-sidebar p-4 text-sidebar-foreground">
      <Link to="/dashboard" className="mb-6 flex items-center gap-2.5 px-2">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-cyan">
          <Search className="size-4.5 stroke-[2.5] text-sidebar" aria-hidden="true" />
        </span>
        <span className="font-display text-lg font-bold text-sidebar-accent-foreground">GapFinder <span className="text-cyan">AI</span></span>
      </Link>
      <nav className="space-y-1">
        {NAV.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} data-tour={`nav-${to}`} className="flex items-center gap-3 rounded-xl border-l-[3px] border-transparent px-3 py-2.5 text-sm font-medium transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" activeProps={{ className: "border-l-[3px] border-cyan bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent" }}>
            <Icon className="size-4.5" /> {label}
          </Link>
        ))}
        <div className="my-3 h-px bg-sidebar-border" />
        <Link to="/rag" data-tour="nav-/rag" className="flex items-center gap-3 rounded-xl border-l-[3px] border-transparent px-3 py-2 text-sm transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" activeProps={{ className: "border-l-[3px] border-cyan bg-sidebar-accent text-sidebar-accent-foreground" }}>
          <Cpu className="size-4" /> How RAG Works
        </Link>
        <button type="button" onClick={triggerGuidedTour} className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
          <Compass className="size-4 text-cyan" /> Guided Tour
        </button>
      </nav>
      <div className="mt-auto space-y-3 pt-4" data-tour="subject-panel">
        {isDemo && (
          <div className="flex items-center gap-2 rounded-lg border border-cyan/30 bg-cyan/10 px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-cyan uppercase">
            <span className="size-2 rounded-full bg-cyan" /> Demo Sandbox Mode
          </div>
        )}
        <div className="px-1 text-[11px] font-semibold uppercase tracking-wider opacity-70">Subject</div>
        {subjects.length > 0 && (
          <Select value={subject?.id ?? ""} onValueChange={setSubjectId}>
            <SelectTrigger aria-label="Subject" className="border-sidebar-border bg-sidebar-accent text-sidebar-accent-foreground"><SelectValue /></SelectTrigger>
            <SelectContent>{subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}{s.code && ` (${s.code})`}</SelectItem>)}</SelectContent>
          </Select>
        )}
        <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center justify-center gap-2 rounded-xl border border-sidebar-border bg-sidebar-accent py-2.5 text-sm font-semibold text-sidebar-accent-foreground transition hover:border-cyan">
          <Plus className="size-4" /> New Subject
        </button>
        <div className="h-px bg-sidebar-border" />
        <ProfilePopover />
        <button type="button" onClick={signOut} className="flex cursor-pointer items-center gap-2 px-2 text-xs font-medium text-red-400 transition-colors hover:text-red-300"><LogOut className="size-3.5" /> Logout</button>
      </div>
      <NewSubjectDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

function Layout() {
  return (
    <SubjectProvider>
      <div className="flex min-h-screen bg-background">
        <aside data-tour="sidebar" className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block"><Sidebar /></aside>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3 border-b bg-card px-4 py-3 lg:hidden">
            <Sheet>
              <SheetTrigger aria-label="Menu"><Menu className="size-5" /></SheetTrigger>
              <SheetContent side="left" className="w-64 border-0 p-0"><Sidebar /></SheetContent>
            </Sheet>
            <span className="font-display font-bold">GapFinder <span className="text-amber-600">AI</span></span>
          </div>
          <main className="mx-auto max-w-7xl p-4 md:p-8"><Outlet /></main>
        </div>
      </div>
      <MaterialViewer />
      <ProductTour />
    </SubjectProvider>
  );
}
