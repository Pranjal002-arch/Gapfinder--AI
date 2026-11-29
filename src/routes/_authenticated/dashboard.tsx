import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, CheckCircle2, PlayCircle } from "lucide-react";
import { NeedSubject } from "@/components/app/need-subject";
import { PageHeader } from "@/components/app/status";
import { Button } from "@/components/ui/button";
import { attemptsQuery, topicsQuery, profileQuery, type Subject } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · GapFinder AI" }, { name: "description", content: "Your mastery at a glance." }, { property: "og:title", content: "Dashboard · GapFinder AI" }, { property: "og:description", content: "Your mastery at a glance." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <NeedSubject>{(s) => <Dashboard subject={s} />}</NeedSubject>,
});

function heatClass(pct: number | null) {
  if (pct === null) return "bg-muted";
  if (pct < 25) return "bg-weak";
  if (pct < 50) return "bg-weak/60";
  if (pct < 65) return "bg-medium/70";
  if (pct < 80) return "bg-medium";
  if (pct < 95) return "bg-strong/70";
  return "bg-strong";
}

function Dashboard({ subject }: { subject: Subject }) {
  const { data: topics = [] } = useQuery(topicsQuery(subject.id));
  const { data: attempts = [] } = useQuery(attemptsQuery(subject.id));
  const { data: profile } = useQuery(profileQuery());

  const tested = topics.filter((t) => t.score !== null);
  const mastery = tested.length ? Math.round(tested.reduce((a, t) => a + Number(t.score), 0) / tested.length) : 0;
  const count = (s: string) => topics.filter((t) => t.status === s).length;
  const series = attempts.map((a, i) => ({ name: `#${i + 1}`, score: a.total ? Math.round((a.score / a.total) * 100) : 0 }));
  const delta = series.length > 1 ? series[series.length - 1]!.score - series[0]!.score : 0;

  const grid = topics.map((t) => ({
    t,
    cells: attempts.map((a) => {
      const rows = a.quiz_answers.filter((q) => q.topic_id === t.id);
      return rows.length ? Math.round((rows.filter((r) => r.is_correct).length / rows.length) * 100) : null;
    }),
  }));

  const weakest = [...tested].sort((a, b) => Number(a.score) - Number(b.score))[0] ?? topics[0];

  return (
    <div>
      <PageHeader title={`Hi, ${(profile?.full_name || "there").split(" ")[0]}`} sub={`${subject.name}${subject.code ? ` · ${subject.code}` : ""}`}>
        <Button asChild className="bg-blue-600 text-white shadow-sm hover:bg-blue-700"><Link to="/quiz"><PlayCircle /> Take Quiz</Link></Button>
      </PageHeader>

      <div data-tour="dashboard-summary" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_13rem]">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-5 rounded-2xl bg-[#111214] p-5 text-white shadow-card">
          <div className="relative size-24 shrink-0">
            <svg viewBox="0 0 36 36" className="size-full -rotate-90">
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3.2" />
              <motion.circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--cyan)" strokeWidth="3.2" strokeLinecap="round" strokeDasharray="97.4 97.4" initial={{ strokeDashoffset: 97.4 }} animate={{ strokeDashoffset: 97.4 - (97.4 * mastery) / 100 }} transition={{ duration: 1 }} />
            </svg>
            <div className="absolute inset-0 grid place-items-center font-display text-xl font-bold text-white">{mastery}%</div>
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-neutral-400">Overall mastery</div>
            <div className="mt-1 font-display text-3xl font-extrabold text-[#facc15]">{delta >= 0 ? "+" : ""}{delta}%</div>
            <div className="mt-0.5 text-xs text-neutral-400">{attempts.length > 1 ? "since Quiz 1" : `${tested.length} topics tested`}</div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }} className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-[#facc15] p-5 text-[#111214] shadow-card">
          <div className="pointer-events-none absolute -right-6 top-1/2 size-36 -translate-y-1/2 rounded-full bg-[#eab308]/40" />
          <div className="pointer-events-none absolute right-6 top-1/2 size-12 -translate-y-1/2 rounded-full bg-[#111214]" />
          <div className="relative max-w-[75%]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#111214]/75">Focus next</div>
            <div className="mt-1 truncate font-display text-xl font-bold">{weakest ? weakest.name : "Upload study material"}</div>
            <p className="mt-1 text-xs text-[#111214]/80">
              {weakest ? (weakest.score !== null ? `Your weakest topic at ${Number(weakest.score)}%. About 15 minutes of revision.` : "Untested topic ready for a quick check.") : "Add a syllabus or notes to get started."}
            </p>
          </div>
          <div className="relative mt-4">
            <Button asChild size="sm" className="rounded-lg bg-[#111214] px-4 text-xs font-semibold text-white hover:bg-[#222428]">
              <Link to={weakest ? "/plan" : "/materials"}>{weakest ? "Start revision" : "Upload material"}</Link>
            </Button>
          </div>
        </motion.div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="rounded-2xl border bg-card px-5 py-3.5 shadow-card">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">Weak topics<AlertTriangle className="size-3.5 text-weak" /></div>
            <div className="mt-1 font-display text-2xl font-bold text-weak">{count("weak")}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }} className="rounded-2xl border bg-card px-5 py-3.5 shadow-card">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">Strong topics<CheckCircle2 className="size-3.5 text-strong" /></div>
            <div className="mt-1 font-display text-2xl font-bold text-strong">{count("strong")}</div>
          </motion.div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section data-tour="dashboard-heatmap" className="rounded-2xl border bg-card p-5 shadow-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Mastery Heatmap</h2>
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              0%{["bg-weak", "bg-weak/60", "bg-medium/70", "bg-medium", "bg-strong/70", "bg-strong"].map((c) => <span key={c} className={`size-3.5 rounded ${c}`} />)}100%
              <span className="ml-2 size-3.5 rounded bg-muted" /> not tested
            </div>
          </div>
          {topics.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Upload a syllabus to see your heatmap.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-1.5">
                <thead><tr><th className="w-1/3" />{attempts.map((_, i) => <th key={i} className="text-xs font-medium text-muted-foreground">Quiz {i + 1}</th>)}<th className="text-xs font-semibold text-foreground">Now</th></tr></thead>
                <tbody>
                  {grid.map(({ t, cells }, r) => (
                    <tr key={t.id}>
                      <td className="max-w-48 truncate pr-2 text-sm font-medium" title={t.name}>{t.name}</td>
                      {cells.map((c, i) => (
                        <td key={i}>
                          <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: r * 0.03 + i * 0.05 }} title={c === null ? "Not tested" : `${c}%`}
                            className={cn("grid h-9 min-w-12 place-items-center rounded-lg text-[11px] font-bold text-white transition hover:scale-110 hover:ring-2 hover:ring-ring", heatClass(c), c === null && "text-muted-foreground")}>
                            {c === null ? "–" : c}
                          </motion.div>
                        </td>
                      ))}
                      <td><div className={cn("grid h-9 min-w-12 place-items-center rounded-lg text-[11px] font-bold text-white ring-2 ring-primary/40", heatClass(t.score === null ? null : Number(t.score)), t.score === null && "text-muted-foreground")}>{t.score === null ? "–" : Number(t.score)}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div data-tour="dashboard-insights" className="space-y-6">
          <section className="rounded-2xl border bg-card p-5 shadow-card">
            <h2 className="mb-3 text-lg font-semibold">Progress</h2>
            {series.length ? (
              <div className="h-52">
                <ResponsiveContainer>
                  <AreaChart data={series} margin={{ left: -20, right: 8, top: 8 }}>
                    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.45} /><stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0.04} /></linearGradient></defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" fontSize={12} stroke="var(--muted-foreground)" />
                    <YAxis domain={[0, 100]} fontSize={12} stroke="var(--muted-foreground)" />
                    <Tooltip formatter={(v) => `${v}%`} />
                    <Area type="monotone" dataKey="score" stroke="var(--chart-1)" strokeWidth={3} fill="url(#g)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="py-10 text-center text-sm text-muted-foreground">No quizzes yet.</p>}
          </section>
          <section className="rounded-2xl border bg-card p-5 shadow-card">
            <h2 className="mb-4 text-lg font-semibold">Topic split</h2>
            <div className="flex h-4 overflow-hidden rounded-full bg-muted">
              {(["weak", "medium", "strong", "untested"] as const).map((s) => <div key={s} className={`bg-${s} transition-all`} style={{ width: `${topics.length ? (count(s) / topics.length) * 100 : 0}%` }} />)}
            </div>
            <div className="mt-4 grid grid-cols-4 gap-2 text-center">
              {(["weak", "medium", "strong", "untested"] as const).map((s) => (
                <div key={s}><div className="font-display text-2xl font-bold">{count(s)}</div><div className="flex items-center justify-center gap-1 text-xs capitalize text-muted-foreground"><span className={`size-2 rounded-full bg-${s}`} />{s}</div></div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
