import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { ExternalLink, FileText, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { NeedSubject } from "@/components/app/need-subject";
import { PageHeader } from "@/components/app/status";
import { KINDS, UploadZone } from "@/components/app/upload";
import { materialsQuery, openMaterial, type Subject, type Material } from "@/lib/queries";
import { processMaterialFn } from "@/lib/study.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/materials")({
  head: () => ({
    meta: [
      { title: "Materials · GapFinder AI" },
      { name: "description", content: "Upload syllabus, notes and past papers." },
      { property: "og:title", content: "Materials · GapFinder AI" },
      { property: "og:description", content: "Upload syllabus, notes and past papers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <NeedSubject>{(s) => <Materials subject={s} />}</NeedSubject>,
});

function Materials({ subject }: { subject: Subject }) {
  const { data: mats = [] } = useQuery(materialsQuery(subject.id));
  const [retrying, setRetrying] = useState<string | null>(null);
  const process = useServerFn(processMaterialFn);
  const qc = useQueryClient();

  async function remove(m: Material) {
    await supabase.storage.from("materials").remove([m.storage_path]);
    const { error } = await supabase.from("materials").delete().eq("id", m.id);
    if (error) return void toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["materials", subject.id] });
  }

  async function reprocess(m: Material) {
    setRetrying(m.id);
    try {
      await supabase.from("materials").update({ status: "processing" }).eq("id", m.id);
      qc.invalidateQueries({ queryKey: ["materials", subject.id] });
      const r = await process({ data: { materialId: m.id } });
      toast.success(`${m.name} · ${r.pages} pages extracted`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not extract file");
    } finally {
      setRetrying(null);
      qc.invalidateQueries({ queryKey: ["materials", subject.id] });
      qc.invalidateQueries({ queryKey: ["topics", subject.id] });
    }
  }

  return (
    <div>
      <PageHeader title="Materials" sub={subject.name} />
      <div className="grid gap-6 md:grid-cols-3">
        {KINDS.map((k) => {
          const list = mats.filter((m) => m.kind === k.kind);
          return (
            <div key={k.kind} className="space-y-3">
              <UploadZone subjectId={subject.id} {...k} />
              {list.map((m) => (
                <div key={m.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-3 shadow-card">
                  <button type="button" onClick={() => openMaterial(m.id)} aria-label={`Open ${m.name}`} className="cursor-pointer rounded-lg p-1 hover:bg-accent">
                    <FileText className="size-5 text-amber-600" />
                  </button>
                  <button type="button" onClick={() => openMaterial(m.id)} className="min-w-0 cursor-pointer text-left">
                    <div className="truncate text-sm font-medium hover:underline">{m.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {m.status === "processing" || retrying === m.id ? (
                        <span className="inline-flex items-center gap-1"><Loader2 className="size-3 animate-spin" /> Reading…</span>
                      ) : m.status === "failed" ? (
                        <span className="text-weak">Extraction failed — click retry</span>
                      ) : (
                        `${m.page_count} pages`
                      )}
                    </div>
                  </button>
                  <div className="flex shrink-0">
                    {m.status === "failed" && (
                      <button
                        type="button"
                        aria-label="Retry extraction"
                        title="Retry extraction"
                        disabled={retrying === m.id}
                        onClick={() => reprocess(m)}
                        className="cursor-pointer rounded-lg p-2 text-amber-700 hover:bg-accent disabled:opacity-50"
                      >
                        <RefreshCw className={`size-4 ${retrying === m.id ? "animate-spin" : ""}`} />
                      </button>
                    )}
                    <button type="button" aria-label="Open" title="View file" onClick={() => openMaterial(m.id)} className="cursor-pointer rounded-lg p-2 hover:bg-accent">
                      <ExternalLink className="size-4" />
                    </button>
                    <button type="button" aria-label="Delete" title="Delete file" onClick={() => remove(m)} className="cursor-pointer rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-weak">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
