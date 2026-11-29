import { createFileRoute } from "@tanstack/react-router";
import { Database, Search, Sparkles, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/app/status";

export const Route = createFileRoute("/_authenticated/rag")({
  head: () => ({ meta: [{ title: "How RAG Works · GapFinder AI" }, { name: "description", content: "Where retrieval and generation happen." }, { property: "og:title", content: "How RAG Works · GapFinder AI" }, { property: "og:description", content: "Where retrieval and generation happen." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => (
    <div>
      <PageHeader title="How RAG Works" />
      <div className="grid gap-4 md:grid-cols-4">
        {[[Database, "1. Store", "Your files are split into page-tagged pieces."], [Search, "2. Retrieve", "Matching pieces are found by keyword search — no AI."], [Sparkles, "3. Generate", "AI sees only those pieces to write questions & answers."], [ShieldCheck, "4. Cite", "Every result links back to the file and page."]].map(([I, t, d]) => {
          const Icon = I as typeof Database;
          return <div key={t as string} className="rounded-2xl border bg-card p-5 shadow-card"><div className="mb-3 grid size-10 place-items-center rounded-xl bg-brand text-primary-foreground"><Icon className="size-5" /></div><div className="font-semibold">{t as string}</div><p className="mt-1 text-sm text-muted-foreground">{d as string}</p></div>;
        })}
      </div>
    </div>
  ),
});
