import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import * as S from "./study.server";

export const processMaterialFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ materialId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => S.processMaterial(context.supabase, context.userId, data.materialId));

export const rebuildTopicsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ subjectId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await S.buildTopicMap(context.supabase, context.userId, data.subjectId);
    return { ok: true };
  });

export const generateQuizFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ subjectId: z.string().uuid(), topicId: z.string().uuid().nullable(), count: z.number().int().min(3).max(20) }).parse(d))
  .handler(async ({ data, context }) => S.generateQuiz(context.supabase, data.subjectId, data.topicId, data.count));

const ref = z.object({ material_id: z.string(), name: z.string(), page: z.number() }).nullable();
export const submitQuizFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      subjectId: z.string().uuid(),
      answers: z.array(z.object({
        topic_id: z.string().uuid(), topic_name: z.string(), question: z.string(), options: z.array(z.string()),
        correct_index: z.number().int(), chosen_index: z.number().int().nullable(), explanation: z.string(), citation: z.string(), ref: ref.optional(),
      })).min(1),
    }).parse(d),
  )
  .handler(async ({ data, context }) =>
    S.submitQuiz(context.supabase, context.userId, data.subjectId, data.answers.map(({ ref: _r, ...a }) => a)),
  );

export const tutorAskFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      subjectId: z.string().uuid(), question: z.string().min(1).max(1000), topicName: z.string().nullable(),
      history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string() })).max(20),
    }).parse(d),
  )
  .handler(async ({ data, context }) => S.tutorAsk(context.supabase, data.subjectId, data.question, data.topicName, data.history));

export const DEMO = { email: "demo@gapfinder.app", password: "Demo@2026" };

/** Public: makes sure the shared demo account exists so judges can sign in. Returns no private data. */
export const ensureDemoFn = createServerFn({ method: "POST" }).handler(async () => {
  const { ensureDemo } = await import("./demo.server");
  await ensureDemo(DEMO.email, DEMO.password);
  return { ok: true };
});
