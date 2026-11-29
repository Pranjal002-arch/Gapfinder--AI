import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/status";
import { AvatarBubble } from "@/components/app/profile-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { profileQuery } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile · GapFinder AI" }, { name: "description", content: "Your student profile." }, { property: "og:title", content: "Profile · GapFinder AI" }, { property: "og:description", content: "Your student profile." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Profile,
});

const FIELDS = [["full_name", "Full name"], ["institution", "Institution"], ["course", "Course"], ["year", "Year"], ["roll_no", "Roll no."], ["phone", "Phone"]] as const;

function Profile() {
  const { data: p } = useQuery(profileQuery());
  const qc = useQueryClient();
  const [f, setF] = useState<Record<string, string>>({});
  useEffect(() => { if (p) setF(Object.fromEntries(FIELDS.map(([k]) => [k, p[k] ?? ""]))); }, [p]);
  async function save() {
    if (!p) return;
    const { error } = await supabase.from("profiles").update(f).eq("id", p.id);
    if (error) return void toast.error(error.message);
    toast.success("Saved"); qc.invalidateQueries({ queryKey: ["profile"] });
  }
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Profile" />
      <div className="rounded-2xl border bg-card p-6 shadow-card">
        <div className="mb-6 flex items-center gap-4"><AvatarBubble name={f["full_name"] ?? ""} size="size-16" /><div className="text-sm text-muted-foreground">{p?.email}</div></div>
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map(([k, l]) => <div key={k} className="space-y-1.5"><Label htmlFor={k}>{l}</Label><Input id={k} value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>)}
        </div>
        <Button onClick={save} className="mt-6 bg-brand shadow-glow">Save</Button>
      </div>
    </div>
  );
}
