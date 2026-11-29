import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useSubject } from "@/hooks/use-subject";
import { KINDS, UploadZone } from "./upload";

export function NewSubjectDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [id, setId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [f, setF] = useState({ name: "", code: "", area: "", exam_date: "", days: "5", hours: "2" });
  const qc = useQueryClient();
  const { setSubjectId } = useSubject();
  const navigate = useNavigate();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  function close(v: boolean) {
    onOpenChange(v);
    if (!v) { setStep(1); setId(null); setF({ name: "", code: "", area: "", exam_date: "", days: "5", hours: "2" }); }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { data, error } = await supabase.from("subjects").insert({
      name: f.name.trim(), code: f.code.trim(), area: f.area.trim(), exam_date: f.exam_date || null,
      days_available: Math.max(1, Number(f.days) || 5), hours_per_day: Math.max(0.5, Number(f.hours) || 2),
    }).select("id").single();
    setSaving(false);
    if (error || !data) return void toast.error(error?.message ?? "Could not create");
    await qc.invalidateQueries({ queryKey: ["subjects"] });
    setSubjectId(data.id);
    setId(data.id);
    setStep(2);
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">New Subject</DialogTitle>
          <div className="mt-2 flex items-center gap-2 text-xs font-medium">
            {["Details", "Materials"].map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <span className={`grid size-6 place-items-center rounded-full ${step > i ? "bg-brand text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{step > i + 1 ? <Check className="size-3.5" /> : i + 1}</span>
                <span className={step > i ? "text-foreground" : "text-muted-foreground"}>{s}</span>
                {i === 0 && <span className="h-px w-8 bg-border" />}
              </div>
            ))}
          </div>
        </DialogHeader>
        {step === 1 ? (
          <form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2 space-y-1.5"><Label htmlFor="sn">Subject name *</Label><Input id="sn" required placeholder="Operating Systems" value={f.name} onChange={set("name")} /></div>
            <div className="space-y-1.5"><Label htmlFor="sc">Course code</Label><Input id="sc" placeholder="CS-301" value={f.code} onChange={set("code")} /></div>
            <div className="space-y-1.5"><Label htmlFor="sa">Subject area *</Label><Input id="sa" required placeholder="Computer Science" value={f.area} onChange={set("area")} /></div>
            <div className="space-y-1.5"><Label htmlFor="se">Exam date</Label><Input id="se" type="date" value={f.exam_date} onChange={set("exam_date")} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label htmlFor="sd">Study days *</Label><Input id="sd" type="number" min={1} max={60} required value={f.days} onChange={set("days")} /></div>
              <div className="space-y-1.5"><Label htmlFor="sh">Hours / day *</Label><Input id="sh" type="number" min={0.5} max={12} step={0.5} required value={f.hours} onChange={set("hours")} /></div>
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => close(false)}>Cancel</Button>
              <Button type="submit" disabled={saving} className="bg-brand shadow-glow">Next: Upload</Button>
            </div>
          </form>
        ) : id ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">{KINDS.map((k) => <UploadZone key={k.kind} subjectId={id} {...k} />)}</div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => { close(false); navigate({ to: "/materials" }); }}>Later</Button>
              <Button className="bg-brand shadow-glow" onClick={() => { close(false); navigate({ to: "/topics" }); }}>Done · View Topic Map</Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
