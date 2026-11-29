import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Bot, Flame, Layers, Loader2, PlayCircle, RefreshCw } from "lucide-react";
import { NeedSubject } from "@/components/app/need-subject";
import { EmptyState, MaterialChip, PageHeader, StatusBadge } from "@/components/app/status";
import { Button } from "@/components/ui/button";
import { refsOf, topicsQuery, type Subject } from "@/lib/queries";
import { rebuildTopicsFn } from "@/lib/study.functions";

export const Route = createFileRoute("/_authenticated/topics")({
  head: () => ({ meta: [{ title: "Topic Map · GapFinder AI" }, { name: "description", content: "Your syllabus as a clear topic map." }, { property: "og:title", content: "Topic Map · GapFinder AI" }, { property: "og:description", content: "Your syllabus as a clear topic map." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <NeedSubject>{(s) => <Topics subject={s} />}</NeedSubject>,
});

function Topics({ subject }: { subject: Subject }) {
  const { data: topics = [] } = useQuery(topicsQuery(subject.id));
  const rebuild = useServerFn(rebuildTopicsFn);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const units = [...new Set(topics.map((t) => t.unit))];
  const maxW = Math.max(1, ...topics.map((t) => t.exam_weight));

  async function regen() {
    setBusy(true);
    try { await rebuild({ data: { subjectId: subject.id } }); await qc.invalidateQueries({ queryKey: ["topics", subject.id] }); toast.success("Topic map rebuilt"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
    setBusy(false);
  }

  if (!topics.length)
    return <EmptyState icon={Layers} title="Upload a syllabus to build your topic map"><Button asChild className="bg-brand shadow-glow"><Link to="/materials">Upload</Link></Button></EmptyState>;

  return (
    <div>
      <PageHeader title="Topic Map" sub={`${units.length} units · ${topics.length} topics`}>
        <Button variant="outline" onClick={regen} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <RefreshCw />} Rebuild</Button>
      </PageHeader>
      <div className="space-y-6">
        {units.map((u, ui) => (
          <motion.section key={u} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: ui * 0.05 }} className="overflow-hidden rounded-2xl border bg-card shadow-card">
            <div className="flex items-center gap-3 border-b bg-secondary/60 px-5 py-3">
              <span className="grid size-8 place-items-center rounded-lg bg-brand font-display text-sm font-bold text-primary-foreground">{ui + 1}</span>
              <h2 className="font-semibold">{u.replace(/^unit\s*\d+\s*[:.-]\s*/i, "") || `Unit ${ui + 1}`}</h2>
              <span className="ml-auto text-xs text-muted-foreground">{topics.filter((t) => t.unit === u).length} topics</span>
            </div>
            <div className="divide-y">
              {topics.filter((t) => t.unit === u).map((t, i) => (
                <div key={t.id} className="grid gap-3 px-5 py-4 md:grid-cols-[2rem_minmax(0,1.4fr)_7rem_minmax(0,1.4fr)_auto] md:items-center">
                  <span className="hidden text-sm font-semibold text-muted-foreground md:block">{ui + 1}.{i + 1}</span>
                  <div className="min-w-0">
                    <div className="truncate font-medium">{t.name}</div>
                    <StatusBadge status={t.status} className="mt-1" />
                  </div>
                  <div title={`${t.exam_weight} exam questions`} className="flex items-center gap-2">
                    <Flame className={t.exam_weight ? "size-4 text-weak" : "size-4 text-muted-foreground"} />
                    <div className="h-1.5 flex-1 rounded-full bg-muted"><div className="h-full rounded-full bg-linear-to-r from-medium to-weak" style={{ width: `${(t.exam_weight / maxW) * 100}%` }} /></div>
                    <span className="w-4 text-xs text-muted-foreground">{t.exam_weight}</span>
                  </div>
                  <div className="flex min-w-0 flex-wrap gap-1.5">{refsOf(t).map((r, k) => <MaterialChip key={k} r={r} />)}</div>
                  <div className="flex shrink-0 gap-1.5">
                    <Button asChild size="sm" variant="outline"><Link to="/quiz" search={{ topic: t.id }}><PlayCircle /> Quiz</Link></Button>
                    <Button asChild size="sm" variant="ghost"><Link to="/tutor" search={{ topic: t.id }}><Bot /> Explain</Link></Button>
                  </div>
                </div>
              ))}
            </div>
          </motion.section>
        ))}
      </div>
    </div>
  );
}
