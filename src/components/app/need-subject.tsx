import { useState, type ReactNode } from "react";
import { FolderPlus } from "lucide-react";
import { useSubject } from "@/hooks/use-subject";
import { Button } from "@/components/ui/button";
import { EmptyState } from "./status";
import { NewSubjectDialog } from "./new-subject";
import type { Subject } from "@/lib/queries";

export function NeedSubject({ children }: { children: (s: Subject) => ReactNode }) {
  const { subject, loading } = useSubject();
  const [open, setOpen] = useState(false);
  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-muted" />;
  if (!subject)
    return (
      <>
        <EmptyState icon={FolderPlus} title="Add your first subject"><Button className="bg-brand shadow-glow" onClick={() => setOpen(true)}>New Subject</Button></EmptyState>
        <NewSubjectDialog open={open} onOpenChange={setOpen} />
      </>
    );
  return <>{children(subject)}</>;
}
