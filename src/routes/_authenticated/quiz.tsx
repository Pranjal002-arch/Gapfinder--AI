import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { Activity, ArrowLeft, ArrowRight, CheckCircle2, Loader2, PlayCircle, RotateCcw, XCircle } from "lucide-react";
import { NeedSubject } from "@/components/app/need-subject";
import { MaterialChip, PageHeader } from "@/components/app/status";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { topicsQuery, type Subject } from "@/lib/queries";
import { generateQuizFn, submitQuizFn } from "@/lib/study.functions";
import type { QuizQuestion } from "@/lib/study.server";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/quiz")({
  validateSearch: (s: Record<string, unknown>): { topic?: string } => (typeof s["topic"] === "string" ? { topic: s["topic"] } : {}),
  head: () => ({ meta: [{ title: "Diagnostic Quiz · GapFinder AI" }, { name: "description", content: "Quiz grounded in your own material." }, { property: "og:title", content: "Diagnostic Quiz · GapFinder AI" }, { property: "og:description", content: "Quiz grounded in your own material." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <NeedSubject>{(s) => <Quiz key={s.id} subject={s} />}</NeedSubject>,
});

const LETTERS = ["A", "B", "C", "D"];

function Quiz({ subject }: { subject: Subject }) {
  const search = Route.useSearch();
  const { data: topics = [] } = useQuery(topicsQuery(subject.id));
  const [focus, setFocus] = useState<string>(search.topic ?? "auto");
  const [count, setCount] = useState("8");
  const [qs, setQs] = useState<QuizQuestion[] | null>(null);
  const [ans, setAns] = useState<(number | null)[]>([]);
  const [cur, setCur] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ score: number; total: number } | null>(null);
  const gen = useServerFn(generateQuizFn);
  const submit = useServerFn(submitQuizFn);
  const qc = useQueryClient();

  async function start() {
    setBusy(true);
    try {
      const r = await gen({ data: { subjectId: subject.id, topicId: focus === "auto" ? null : focus, count: Number(count) } });
      if (!r.length) throw new Error("Not enough material to build questions");
      setQs(r); setAns(r.map(() => null)); setCur(0); setResult(null);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not create quiz"); }
    setBusy(false);
  }

  async function finish() {
    if (!qs) return;
    setBusy(true);
    try {
      const r = await submit({ data: { subjectId: subject.id, answers: qs.map((q, i) => ({ ...q, chosen_index: ans[i] ?? null })) } });
      setResult({ score: r.score, total: r.total });
      qc.invalidateQueries({ queryKey: ["topics", subject.id] });
      qc.invalidateQueries({ queryKey: ["attempts", subject.id] });
      qc.invalidateQueries({ queryKey: ["plan_done"] });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not save"); }
    setBusy(false);
  }

  if (result && qs) {
    const pct = Math.round((result.score / result.total) * 100);
    return (
      <div className="mx-auto max-w-xl rounded-3xl border bg-card p-10 text-center shadow-card">
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto grid size-36 place-items-center rounded-full bg-brand text-primary-foreground shadow-glow">
          <div><div className="font-display text-4xl font-extrabold">{pct}%</div><div className="text-sm opacity-80">{result.score}/{result.total}</div></div>
        </motion.div>
        <h2 className="mt-6 text-2xl font-bold">Quiz complete</h2>
        <div className="mt-6 flex justify-center gap-2">
          <Button asChild className="bg-brand shadow-glow"><Link to="/gaps"><Activity /> Gap Report</Link></Button>
          <Button variant="outline" onClick={() => { setQs(null); setResult(null); }}><RotateCcw /> New Quiz</Button>
        </div>
      </div>
    );
  }

  if (!qs)
    return (
      <div>
        <PageHeader title="Diagnostic Quiz" sub={subject.name} />
        <div className="mx-auto max-w-lg rounded-3xl border bg-card p-8 shadow-card">
          <div className="mx-auto mb-6 grid size-16 place-items-center rounded-2xl bg-brand text-primary-foreground shadow-glow"><PlayCircle className="size-8" /></div>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="focus">Focus</label>
              <Select value={focus} onValueChange={setFocus}>
                <SelectTrigger id="focus"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Smart mix (weak & untested first)</SelectItem>
                  {topics.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Questions</span>
              <div className="grid grid-cols-4 gap-2">{["5", "8", "10", "15"].map((c) => <button key={c} type="button" onClick={() => setCount(c)} className={cn("rounded-xl border py-2 font-semibold transition", count === c ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted")}>{c}</button>)}</div>
            </div>
            <Button onClick={start} disabled={busy || !topics.length} className="h-12 w-full bg-brand text-base shadow-glow">{busy ? <><Loader2 className="animate-spin" /> Generating from your material…</> : "Start Quiz"}</Button>
          </div>
        </div>
      </div>
    );

  const q = qs[cur]!;
  const chosen = ans[cur] ?? null;
  const answered = chosen !== null;
  const done = ans.filter((a) => a !== null).length;

  return (
    <div className="rounded-3xl bg-brand p-3 shadow-glow md:p-6">
      <div className="rounded-2xl bg-card p-4 md:p-6">
        <div className="mb-5 text-center font-display text-lg font-semibold">{subject.name} · Diagnostic</div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="min-w-0 space-y-4">
            <AnimatePresence mode="wait">
              <motion.div key={cur} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }} className="space-y-3">
                <div className="rounded-xl border-2 border-primary/50 bg-card p-5 shadow-card">
                  <div className="mb-1 flex items-center justify-between text-sm font-bold">Question {cur + 1}<span className="truncate pl-3 text-xs font-medium text-amber-700">{q.topic_name}</span></div>
                  <p className="text-[15px] leading-relaxed">{q.question}</p>
                </div>
                {q.options.map((o, i) => {
                  const right = answered && i === q.correct_index;
                  const wrong = answered && i === chosen && i !== q.correct_index;
                  return (
                    <button key={i} type="button" disabled={answered} onClick={() => setAns(ans.map((a, k) => (k === cur ? i : a)))}
                      className={cn("grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-4 py-3 text-left text-sm shadow-card transition",
                        !answered && "bg-card hover:-translate-y-0.5 hover:bg-accent",
                        right && "bg-strong/15 ring-2 ring-strong", wrong && "bg-weak/15 ring-2 ring-weak", answered && !right && !wrong && "bg-card opacity-60")}>
                      <span className={cn("grid size-7 place-items-center rounded-full text-xs font-bold", right ? "bg-strong text-white" : wrong ? "bg-weak text-white" : "bg-secondary text-secondary-foreground")}>{LETTERS[i]}</span>
                      <span>{o}</span>
                      {right ? <CheckCircle2 className="size-5 text-strong" /> : wrong ? <XCircle className="size-5 text-weak" /> : <span />}
                    </button>
                  );
                })}
              </motion.div>
            </AnimatePresence>
            <div className="flex justify-center gap-4 py-1">
              <Button variant="outline" className="shadow-card" disabled={cur === 0} onClick={() => setCur(cur - 1)}><ArrowLeft /> Prev</Button>
              {cur < qs.length - 1 ? <Button variant="outline" className="shadow-card" onClick={() => setCur(cur + 1)}>Next <ArrowRight /></Button>
                : <Button className="bg-brand shadow-glow" disabled={busy} onClick={finish}>{busy && <Loader2 className="animate-spin" />} Submit</Button>}
            </div>
            <div className="min-h-28 rounded-xl bg-card p-5 shadow-card ring-1 ring-border">
              <div className="mb-1 text-sm font-bold">Explanation</div>
              {answered ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                  <p className={cn("text-sm font-semibold", chosen === q.correct_index ? "text-strong" : "text-weak")}>{chosen === q.correct_index ? "Correct!" : `Answer: ${LETTERS[q.correct_index]}`}</p>
                  <p className="text-sm leading-relaxed text-muted-foreground">{q.explanation}</p>
                  {q.ref && <MaterialChip r={q.ref} />}
                </motion.div>
              ) : <p className="text-sm text-muted-foreground">Pick an answer.</p>}
            </div>
          </div>

          <aside className="h-fit rounded-xl bg-card p-5 shadow-card ring-1 ring-border">
            <div className="mb-4 flex items-center justify-between text-sm font-medium"><span>Question {cur + 1}/{qs.length}</span><span className="text-muted-foreground">{done} done</span></div>
            <div className="grid grid-cols-5 gap-2.5">
              {qs.map((qq, i) => {
                const a = ans[i];
                return (
                  <button key={i} type="button" onClick={() => setCur(i)} aria-label={`Question ${i + 1}`}
                    className={cn("grid size-9 place-items-center rounded-full text-xs font-semibold transition hover:scale-110",
                      a === null || a === undefined ? "bg-muted text-foreground" : a === qq.correct_index ? "bg-strong/80 text-white" : "bg-weak/80 text-white",
                      i === cur && "ring-2 ring-primary ring-offset-2")}>{i + 1}</button>
                );
              })}
            </div>
            <div className="mt-5 space-y-1.5 text-xs text-muted-foreground">
              <div className="flex items-center gap-2"><span className="size-3 rounded-full bg-strong/80" /> Correct</div>
              <div className="flex items-center gap-2"><span className="size-3 rounded-full bg-weak/80" /> Wrong</div>
              <div className="flex items-center gap-2"><span className="size-3 rounded-full bg-muted" /> Not answered</div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
