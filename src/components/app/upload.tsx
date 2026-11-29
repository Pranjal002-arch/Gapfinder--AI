import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { BookOpen, FileQuestion, ListTree, Loader2, UploadCloud } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { processMaterialFn } from "@/lib/study.functions";
import { cn } from "@/lib/utils";

export const KINDS = [
  { kind: "syllabus", label: "Syllabus", hint: "Builds your topic map", icon: ListTree, required: true },
  { kind: "notes", label: "Notes & Chapters", hint: "Used for quizzes & tutor", icon: BookOpen, required: true },
  { kind: "past_paper", label: "Past Papers", hint: "Finds exam-frequent topics", icon: FileQuestion, required: false },
] as const;

export function UploadZone({ subjectId, kind, label, hint, icon: Icon, required }: (typeof KINDS)[number] & { subjectId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const qc = useQueryClient();
  const process = useServerFn(processMaterialFn);

  async function handle(files: FileList | null) {
    if (!files?.length) return;
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    for (const f of Array.from(files)) {
      if (!/\.(pdf|txt)$/i.test(f.name)) { toast.error(`${f.name}: only PDF or TXT`); continue; }
      if (f.size > 20 * 1024 * 1024) { toast.error(`${f.name}: max 20 MB`); continue; }
      setBusy(f.name);
      const path = `${u.user.id}/${subjectId}/${crypto.randomUUID()}-${f.name.replace(/[^\w.-]+/g, "_")}`;
      const contentType = f.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : f.type || "text/plain";
      const up = await supabase.storage.from("materials").upload(path, f, { contentType });
      if (up.error) { toast.error(up.error.message); continue; }
      const { data: m, error } = await supabase.from("materials").insert({ subject_id: subjectId, kind, name: f.name, storage_path: path }).select("id").single();
      if (error || !m) { toast.error(error?.message ?? "Upload failed"); continue; }
      qc.invalidateQueries({ queryKey: ["materials", subjectId] });
      try {
        const r = await process({ data: { materialId: m.id } });
        toast.success(`${f.name} · ${r.pages} pages read`);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Could not read file");
      }
      qc.invalidateQueries({ queryKey: ["materials", subjectId] });
      qc.invalidateQueries({ queryKey: ["topics", subjectId] });
    }
    setBusy(null);
    if (input.current) input.current.value = "";
  }

  return (
    <button
      type="button"
      onClick={() => input.current?.click()}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); handle(e.dataTransfer.files); }}
      disabled={!!busy}
      className={cn("group relative flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed bg-card p-5 text-center transition hover:border-primary hover:bg-accent/40", busy && "border-primary")}
    >
      <input ref={input} type="file" accept=".pdf,.txt" multiple className="hidden" onChange={(e) => handle(e.target.files)} />
      <div className="grid size-11 place-items-center rounded-xl bg-brand text-primary-foreground shadow-glow transition group-hover:scale-105">
        {busy ? <Loader2 className="size-5 animate-spin" /> : <Icon className="size-5" />}
      </div>
      <div className="font-semibold">{label} {required ? <span className="text-weak">*</span> : <span className="text-xs font-normal text-muted-foreground">(optional)</span>}</div>
      <div className="text-xs text-muted-foreground">{busy ? `Reading ${busy}…` : hint}</div>
      <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground"><UploadCloud className="size-3" /> PDF / TXT · max 20 MB</div>
    </button>
  );
}
