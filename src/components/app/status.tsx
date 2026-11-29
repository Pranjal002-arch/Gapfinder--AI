import { cn } from "@/lib/utils";
import { STATUS_LABEL, type Status } from "@/lib/mastery";
import { FileText } from "lucide-react";
import { openMaterial, type Ref } from "@/lib/queries";

export const STATUS_BG: Record<string, string> = { weak: "bg-weak", medium: "bg-medium", strong: "bg-strong", untested: "bg-untested" };
export const STATUS_TEXT: Record<string, string> = { weak: "text-weak", medium: "text-medium", strong: "text-strong", untested: "text-muted-foreground" };

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide", status === "untested" ? "bg-muted text-muted-foreground" : "bg-accent", STATUS_TEXT[status], className)}>
      <span className={cn("size-1.5 rounded-full", STATUS_BG[status])} />
      {STATUS_LABEL[status as Status] ?? status}
    </span>
  );
}

export function MaterialChip({ r }: { r: Ref }) {
  return (
    <button type="button" onClick={() => openMaterial(r.material_id, r.page)} className="inline-flex max-w-56 items-center gap-1 rounded-md bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground transition hover:bg-accent hover:text-accent-foreground">
      <FileText className="size-3.5 shrink-0" />
      <span className="truncate">{r.name.replace(/\.(pdf|txt)$/i, "")}</span>
      <span className="shrink-0 text-muted-foreground">p.{r.page}</span>
    </button>
  );
}

export function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
      </div>
      <div className="flex shrink-0 gap-2">{children}</div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children }: { icon: React.ComponentType<{ className?: string }>; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-brand text-primary-foreground shadow-glow"><Icon className="size-6" /></div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <div className="mt-4 flex gap-2">{children}</div>
    </div>
  );
}
