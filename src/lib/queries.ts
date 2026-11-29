import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { OPEN_MATERIAL_EVENT, type OpenMaterialDetail } from "@/components/app/material-viewer";

export type Subject = Database["public"]["Tables"]["subjects"]["Row"];
export type Material = Database["public"]["Tables"]["materials"]["Row"];
export type Topic = Database["public"]["Tables"]["topics"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Ref = { material_id: string; name: string; page: number };

function must<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

export const subjectsQuery = () =>
  queryOptions({ queryKey: ["subjects"], queryFn: async () => must(await supabase.from("subjects").select("*").order("created_at")) });

export const profileQuery = () =>
  queryOptions({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const { data } = await supabase.from("profiles").select("*").eq("id", u.user.id).maybeSingle();
      return data as Profile | null;
    },
  });

export const topicsQuery = (subjectId: string) =>
  queryOptions({ queryKey: ["topics", subjectId], queryFn: async () => must(await supabase.from("topics").select("*").eq("subject_id", subjectId).order("position")) });

export const materialsQuery = (subjectId: string) =>
  queryOptions({ queryKey: ["materials", subjectId], queryFn: async () => must(await supabase.from("materials").select("*").eq("subject_id", subjectId).order("created_at")) });

export const attemptsQuery = (subjectId: string) =>
  queryOptions({
    queryKey: ["attempts", subjectId],
    queryFn: async () =>
      must(await supabase.from("quiz_attempts").select("id,score,total,created_at,quiz_answers(topic_id,is_correct)").eq("subject_id", subjectId).order("created_at")),
  });

export const planDoneQuery = () =>
  queryOptions({ queryKey: ["plan_done"], queryFn: async () => new Set(must(await supabase.from("plan_done").select("topic_id")).map((r) => r.topic_id)) });

export function refsOf(t: Pick<Topic, "refs">): Ref[] {
  return Array.isArray(t.refs) ? (t.refs as unknown as Ref[]) : [];
}

export async function openMaterial(materialId: string, page?: number) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<OpenMaterialDetail>(OPEN_MATERIAL_EVENT, {
        detail: { materialId, page },
      }),
    );
  }
}
