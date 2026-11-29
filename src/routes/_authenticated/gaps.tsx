import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import { Activity, Flame, PlayCircle } from "lucide-react";
import { NeedSubject } from "@/components/app/need-subject";
import { EmptyState, PageHeader, STATUS_BG, StatusBadge } from "@/components/app/status";
import { Button } from "@/components/ui/button";
import { topicsQuery, type Subject } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/gaps")({
  head: () => ({ meta: [{ title: "Gap Report · GapFinder AI" }, { name: "description", content: "Weak, medium and strong topics at a glance." }, { property: "og:title", content: "Gap Report · GapFinder AI" }, { property: "og:description", content: "Weak, medium and strong topics at a glance." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <NeedSubject>{(s) => <Gaps subject={s} />}</NeedSubject>,
});

const ORDER = ["weak", "medium", "strong", "untested"] as const;
const EMOJI: Record<string, string> = { weak: "🔴", medium: "🟡", strong: "🟢", untested: "⚪" };

function Gaps({ subject }: { subject: Subject }) {
  const { data: topics = [] } = useQuery(topicsQuery(subject.id));
  const [filter, setFilter] = useState<string>("all");
  if (!topics.length) return <EmptyState icon={Activity} title="No topics yet"><Button asChild className="bg-brand"><Link to="/materials">Upload syllabus</Link></Button></EmptyState>;

  const count = (s: string) => topics.filter((t) => t.status === s).length;
  const tested = topics.filter((t) => t.score !== null);
  const mastery = tested.length ? Math.round(tested.reduce((a, t) => a + Number(t.score), 0) / tested.length) : 0;
  const units = [...new Set(topics.map((t) => t.unit))];
  const rows = topics
    .filter((t) => filter === "all" || t.status === filter)
    .sort((a, b) => ORDER.indexOf(a.status as (typeof ORDER)[number]) - ORDER.indexOf(b.status as (typeof ORDER)[number]) || Number(a.score ?? 0) - Number(b.score ?? 0));

  return (
    <div>
      <PageHeader title="Gap Report" sub={subject.name}><Button asChild className="bg-brand shadow-glow"><Link to="/plan">Revision Plan</Link></Button></PageHeader>

      <div className="grid gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <div className="grid place-items-center rounded-2xl bg-hero p-6 text-white shadow-glow">
          <div className="relative size-36">
            <svg viewBox="0 0 36 36" className="size-full -rotate-90"><circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="3" />
              <motion.circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--cyan)" strokeWidth="3" strokeLinecap="round" strokeDasharray="100 100" initial={{ strokeDashoffset: 100 }} animate={{ strokeDashoffset: 100 - mastery }} transition={{ duration: 1.2 }} /></svg>
            <div className="absolute inset-0 grid place-items-center text-center"><div><div className="font-display text-4xl font-extrabold">{mastery}%</div><div className="text-xs opacity-80">mastery</div></div></div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {ORDER.map((s, i) => (
            <motion.button type="button" key={s} onClick={() => setFilter(filter === s ? "all" : s)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
              className={cn("relative overflow-hidden rounded-2xl border bg-card p-5 text-left shadow-card transition hover:-translate-y-0.5", filter === s && "ring-2 ring-primary")}>
              <span className={cn("absolute inset-x-0 top-0 h-1.5", STATUS_BG[s])} />
              <div className="text-2xl">{EMOJI[s]}</div>
              <div className="mt-2 font-display text-4xl font-bold">{count(s)}</div>
              <div className="text-sm font-medium capitalize text-muted-foreground">{s}</div>
            </motion.button>
          ))}
        </div>
      </div>

      <section className="mt-6 rounded-2xl border bg-card p-5 shadow-card">
        <h2 className="mb-4 font-semibold">By unit</h2>
        <div className="space-y-3">
          {units.map((u) => {
            const ts = topics.filter((t) => t.unit === u);
            return (
              <div key={u} className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] items-center gap-4 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
                <div className="truncate text-sm font-medium" title={u}>{u.replace(/^unit\s*\d+\s*[:.-]\s*/i, "")}</div>
                <div className="flex h-8 overflow-hidden rounded-lg">
                  {ORDER.map((s) => {
                    const n = ts.filter((t) => t.status === s).length;
                    if (!n) return null;
                    return <motion.div key={s} initial={{ width: 0 }} animate={{ width: `${(n / ts.length) * 100}%` }} transition={{ duration: 0.8 }} className={cn("grid place-items-center text-xs font-bold text-white", STATUS_BG[s], s === "untested" && "text-muted-foreground")}>{Math.round((n / ts.length) * 100)}%</motion.div>;
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-6 overflow-hidden rounded-2xl border bg-card shadow-card">
        <div className="flex flex-wrap items-center gap-2 border-b px-5 py-3">
          <h2 className="mr-auto font-semibold">Topics</h2>
          {["all", ...ORDER].map((f) => <button key={f} type="button" onClick={() => setFilter(f)} className={cn("rounded-full px-3 py-1 text-xs font-semibold capitalize transition", filter === f ? "bg-brand text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent")}>{f}</button>)}
        </div>
        <div className="divide-y">
          {rows.map((t, i) => (
            <motion.div key={t.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }} className="grid items-center gap-3 px-5 py-3.5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto]">
              <div className="min-w-0"><div className="truncate font-medium">{t.name}</div><StatusBadge status={t.status} className="mt-1" /></div>
              <div className="flex items-center gap-3">
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted"><motion.div initial={{ width: 0 }} animate={{ width: `${t.score ?? 0}%` }} transition={{ duration: 0.8 }} className={cn("h-full rounded-full", STATUS_BG[t.status])} /></div>
                <span className="w-10 text-right font-display text-sm font-bold">{t.score === null ? "–" : `${Number(t.score)}%`}</span>
              </div>
              <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
                <span className="truncate">{t.reason || "Not tested yet"}</span>
                {t.exam_weight > 0 && <span title="Exam frequency" className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-weak"><Flame className="size-3.5" />{t.exam_weight}</span>}
              </div>
              <Button asChild size="sm" variant={t.status === "weak" ? "default" : "outline"} className={t.status === "weak" ? "bg-brand" : ""}><Link to="/quiz" search={{ topic: t.id }}><PlayCircle /> Re-test</Link></Button>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
