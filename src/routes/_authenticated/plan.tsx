import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import { CalendarCheck, Check, Clock, PlayCircle, Settings2 } from "lucide-react";
import { NeedSubject } from "@/components/app/need-subject";
import { EmptyState, MaterialChip, PageHeader, StatusBadge } from "@/components/app/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { planDoneQuery, refsOf, topicsQuery, type Subject } from "@/lib/queries";
import { buildPlan } from "@/lib/mastery";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/plan")({
  head: () => ({ meta: [{ title: "Revision Plan · GapFinder AI" }, { name: "description", content: "Your day-by-day revision schedule." }, { property: "og:title", content: "Revision Plan · GapFinder AI" }, { property: "og:description", content: "Your day-by-day revision schedule." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <NeedSubject>{(s) => <Plan subject={s} />}</NeedSubject>,
});

function Plan({ subject }: { subject: Subject }) {
  const { data: topics = [] } = useQuery(topicsQuery(subject.id));
  const { data: done = new Set<string>() } = useQuery(planDoneQuery());
  const qc = useQueryClient();
  const [days, setDays] = useState(String(subject.days_available));
  const [hours, setHours] = useState(String(subject.hours_per_day));
  const plan = buildPlan(topics, subject.days_available, Number(subject.hours_per_day));
  const dayNums = [...new Set(plan.map((p) => p.day))];
  const doneCount = plan.filter((p) => done.has(p.topic.id)).length;

  async function toggle(id: string) {
    if (done.has(id)) await supabase.from("plan_done").delete().eq("topic_id", id);
    else await supabase.from("plan_done").insert({ topic_id: id });
    qc.invalidateQueries({ queryKey: ["plan_done"] });
  }
  async function saveTime() {
    await supabase.from("subjects").update({ days_available: Math.max(1, Number(days) || 1), hours_per_day: Math.max(0.5, Number(hours) || 1) }).eq("id", subject.id);
    qc.invalidateQueries({ queryKey: ["subjects"] });
  }

  if (!plan.length) return <EmptyState icon={CalendarCheck} title={topics.length ? "All topics strong 🎉" : "No topics yet"}><Button asChild className="bg-brand"><Link to={topics.length ? "/quiz" : "/materials"}>{topics.length ? "Take a quiz" : "Upload"}</Link></Button></EmptyState>;

  return (
    <div>
      <PageHeader title="Revision Plan" sub={`${subject.days_available} days · ${Number(subject.hours_per_day)} h/day · ${doneCount}/${plan.length} done`}>
        <Popover>
          <PopoverTrigger asChild><Button variant="outline"><Settings2 /> Time</Button></PopoverTrigger>
          <PopoverContent align="end" className="w-64 space-y-3">
            <div className="space-y-1.5"><Label htmlFor="d">Days</Label><Input id="d" type="number" min={1} value={days} onChange={(e) => setDays(e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="h">Hours / day</Label><Input id="h" type="number" min={0.5} step={0.5} value={hours} onChange={(e) => setHours(e.target.value)} /></div>
            <Button className="w-full bg-brand" onClick={saveTime}>Update plan</Button>
          </PopoverContent>
        </Popover>
      </PageHeader>

      <div className="mb-6 h-2 overflow-hidden rounded-full bg-muted"><motion.div className="h-full bg-brand" initial={{ width: 0 }} animate={{ width: `${(doneCount / plan.length) * 100}%` }} /></div>

      <div className="relative space-y-6 before:absolute before:bottom-4 before:left-5 before:top-4 before:w-0.5 before:bg-border">
        {dayNums.map((d, di) => {
          const items = plan.filter((p) => p.day === d);
          const mins = items.reduce((a, p) => a + p.minutes, 0);
          return (
            <motion.section key={d} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: di * 0.06 }} className="relative pl-14">
              <div className="absolute left-0 top-3 grid size-10 place-items-center rounded-full bg-brand font-display font-bold text-primary-foreground shadow-glow">{d}</div>
              <div className="overflow-hidden rounded-2xl border bg-card shadow-card">
                <div className="flex items-center justify-between border-b px-5 py-3"><h2 className="font-semibold">Day {d}</h2><span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><Clock className="size-4" />{mins} min</span></div>
                <div className="divide-y">
                  {items.map(({ topic: t, minutes }) => {
                    const isDone = done.has(t.id);
                    return (
                      <div key={t.id} className={cn("grid items-center gap-3 px-5 py-3.5 md:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto]", isDone && "opacity-50")}>
                        <button type="button" aria-label={isDone ? "Mark not done" : "Mark done"} onClick={() => toggle(t.id)} className={cn("grid size-6 place-items-center rounded-full border-2 transition", isDone ? "border-strong bg-strong text-white" : "border-muted-foreground/40 hover:border-primary")}>{isDone && <Check className="size-3.5" />}</button>
                        <div className="flex min-w-0 items-center gap-2.5"><StatusBadge status={t.status} /><span className={cn("truncate font-medium", isDone && "line-through")}>{t.name}</span><span className="shrink-0 text-xs text-muted-foreground">{minutes}m</span></div>
                        <div className="flex min-w-0 flex-wrap gap-1.5">{refsOf(t).slice(0, 2).map((r, k) => <MaterialChip key={k} r={r} />)}</div>
                        <Button asChild size="sm" variant="outline"><Link to="/quiz" search={{ topic: t.id }}><PlayCircle /> Re-test</Link></Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.section>
          );
        })}
      </div>
    </div>
  );
}
