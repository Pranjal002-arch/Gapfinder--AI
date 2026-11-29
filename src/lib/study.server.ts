import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { askJson } from "./ai.server";
import { retrieve, splitPage, cite, type Chunk, type MaterialLite } from "./rag.server";
import { statusFor, reasonFor } from "./mastery";

type DB = SupabaseClient<Database>;
type Ref = { material_id: string; name: string; page: number };

async function loadCorpus(db: DB, subjectId: string) {
  const [{ data: mats }, { data: chunks }] = await Promise.all([
    db.from("materials").select("id,name,kind").eq("subject_id", subjectId),
    db.from("chunks").select("id,material_id,page,content").eq("subject_id", subjectId).limit(3000),
  ]);
  const matMap = new Map<string, MaterialLite>((mats ?? []).map((m) => [m.id, m]));
  return { mats: mats ?? [], matMap, chunks: (chunks ?? []) as Chunk[] };
}

async function extractPages(bytes: Uint8Array, name: string): Promise<string[]> {
  if (name.toLowerCase().endsWith(".pdf")) {
    const { getDocumentProxy, extractText } = await import("unpdf");
    const pdf = await getDocumentProxy(bytes);
    const { text } = await extractText(pdf, { mergePages: false });
    return Array.isArray(text) ? text : [text];
  }
  const txt = new TextDecoder().decode(bytes);
  // Treat ~3000 chars as one "page" for plain text files.
  const pages: string[] = [];
  for (let i = 0; i < txt.length; i += 3000) pages.push(txt.slice(i, i + 3000));
  return pages;
}

export async function processMaterial(db: DB, userId: string, materialId: string) {
  const { data: m, error } = await db.from("materials").select("*").eq("id", materialId).single();
  if (error || !m) throw new Error("Material not found");
  try {
    const { data: file, error: dErr } = await db.storage.from("materials").download(m.storage_path);
    if (dErr || !file) throw new Error("Could not read the file");
    const pages = await extractPages(new Uint8Array(await file.arrayBuffer()), m.name);
    const rows = pages.flatMap((p, i) =>
      splitPage(p).map((content) => ({ user_id: userId, subject_id: m.subject_id, material_id: m.id, page: i + 1, content })),
    );
    if (rows.length === 0) throw new Error("No readable text found in this file");
    await db.from("chunks").delete().eq("material_id", m.id);
    for (let i = 0; i < rows.length; i += 200) {
      const { error: iErr } = await db.from("chunks").insert(rows.slice(i, i + 200));
      if (iErr) throw new Error(iErr.message);
    }
    await db.from("materials").update({ status: "ready", page_count: pages.length }).eq("id", m.id);

    const { count } = await db.from("topics").select("id", { count: "exact", head: true }).eq("subject_id", m.subject_id);
    if (m.kind === "syllabus" || !count) await buildTopicMap(db, userId, m.subject_id);
    else {
      if (m.kind === "past_paper") await weightTopics(db, m.subject_id);
      await refreshRefs(db, m.subject_id);
    }
    return { ok: true, pages: pages.length };
  } catch (e) {
    await db.from("materials").update({ status: "failed" }).eq("id", m.id);
    throw e;
  }
}

export async function buildTopicMap(db: DB, userId: string, subjectId: string) {
  const { mats, chunks } = await loadCorpus(db, subjectId);
  const syl = new Set(mats.filter((m) => m.kind === "syllabus").map((m) => m.id));
  const base = chunks.filter((c) => (syl.size ? syl.has(c.material_id) : true));
  const text = base.map((c) => c.content).join("\n").slice(0, 9000);
  if (!text) return;
  const res = await askJson<{ units: { unit: string; topics: { name: string }[] }[] }>({
    name: "topic_map",
    instructions:
      "You build a syllabus topic map. Use ONLY the provided text. Group into units/modules in syllabus order. Topic names must be short (2-6 words). 4-8 units, 2-6 topics each.",
    input: `SYLLABUS TEXT:\n${text}`,
    schema: {
      type: "object",
      additionalProperties: false,
      required: ["units"],
      properties: {
        units: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["unit", "topics"],
            properties: {
              unit: { type: "string" },
              topics: { type: "array", items: { type: "object", additionalProperties: false, required: ["name"], properties: { name: { type: "string" } } } },
            },
          },
        },
      },
    },
  });
  await db.from("topics").delete().eq("subject_id", subjectId);
  let pos = 0;
  const rows = res.units.flatMap((u) => u.topics.map((t) => ({ user_id: userId, subject_id: subjectId, unit: u.unit, name: t.name, position: pos++ })));
  if (rows.length) {
    const { error } = await db.from("topics").insert(rows);
    if (error) throw new Error(error.message);
  }
  if (mats.some((m) => m.kind === "past_paper")) await weightTopics(db, subjectId);
  await refreshRefs(db, subjectId);
}

export async function weightTopics(db: DB, subjectId: string) {
  const { mats, chunks } = await loadCorpus(db, subjectId);
  const pp = new Set(mats.filter((m) => m.kind === "past_paper").map((m) => m.id));
  const paper = chunks.filter((c) => pp.has(c.material_id)).map((c) => c.content).join("\n").slice(0, 9000);
  const { data: topics } = await db.from("topics").select("id,name").eq("subject_id", subjectId).order("position");
  if (!paper || !topics?.length) return;
  const res = await askJson<{ counts: { topic_number: number; questions: number }[] }>({
    name: "paper_map",
    instructions: "Map every exam question in the past paper text to the single best matching topic number. Return how many questions map to each topic. Use only the given text.",
    input: `TOPICS:\n${topics.map((t, i) => `${i + 1}. ${t.name}`).join("\n")}\n\nPAST PAPERS:\n${paper}`,
    schema: {
      type: "object", additionalProperties: false, required: ["counts"],
      properties: { counts: { type: "array", items: { type: "object", additionalProperties: false, required: ["topic_number", "questions"], properties: { topic_number: { type: "integer" }, questions: { type: "integer" } } } } },
    },
  });
  for (const c of res.counts) {
    const t = topics[c.topic_number - 1];
    if (t) await db.from("topics").update({ exam_weight: c.questions }).eq("id", t.id);
  }
}

export async function refreshRefs(db: DB, subjectId: string) {
  const { mats, matMap, chunks } = await loadCorpus(db, subjectId);
  const study = chunks.filter((c) => matMap.get(c.material_id)?.kind !== "past_paper");
  const pool = study.length ? study : chunks;
  const { data: topics } = await db.from("topics").select("id,name,unit").eq("subject_id", subjectId);
  if (!mats.length) return;
  await Promise.all(
    (topics ?? []).map((t) => {
      const seen = new Set<string>();
      const refs: Ref[] = [];
      for (const c of retrieve(`${t.name} ${t.name} ${t.unit}`, pool, 6)) {
        const key = `${c.material_id}:${c.page}`;
        if (seen.has(key) || refs.length >= 3) continue;
        seen.add(key);
        refs.push({ material_id: c.material_id, name: matMap.get(c.material_id)?.name ?? "", page: c.page });
      }
      return db.from("topics").update({ refs }).eq("id", t.id);
    }),
  );
}

export type QuizQuestion = {
  topic_id: string; topic_name: string; question: string; options: string[];
  correct_index: number; explanation: string; citation: string; ref: Ref | null;
};

export async function generateQuiz(db: DB, subjectId: string, topicId: string | null, count: number): Promise<QuizQuestion[]> {
  const { matMap, chunks } = await loadCorpus(db, subjectId);
  const study = chunks.filter((c) => matMap.get(c.material_id)?.kind !== "past_paper");
  const pool = study.length ? study : chunks;
  if (!pool.length) throw new Error("Upload study material first");
  const { data: all } = await db.from("topics").select("id,name,unit,status,exam_weight").eq("subject_id", subjectId);
  const order = { weak: 0, untested: 1, medium: 2, strong: 3 } as Record<string, number>;
  let picked = (all ?? []).filter((t) => (topicId ? t.id === topicId : true));
  picked.sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9) || b.exam_weight - a.exam_weight);
  picked = picked.slice(0, topicId ? 1 : Math.min(count, 8));
  if (!picked.length) throw new Error("No topics yet. Upload a syllabus first.");

  const labeled: { label: string; chunk: Chunk }[] = [];
  const ctx = picked.map((t, i) => {
    const got = retrieve(`${t.name} ${t.unit}`, pool, 3);
    const parts = got.map((c) => {
      const label = `C${labeled.length + 1}`;
      labeled.push({ label, chunk: c });
      return `[${label}] (${cite(c, matMap)}) ${c.content}`;
    });
    return `TOPIC ${i + 1}: ${t.name}\n${parts.join("\n") || "(no material found)"}`;
  }).join("\n\n");

  const res = await askJson<{ questions: { topic_number: number; question: string; options: string[]; correct_index: number; explanation: string; source_label: string }[] }>({
    name: "quiz",
    instructions:
      `Write ${count} diagnostic multiple-choice questions spread across the topics. Every question, option and explanation must be grounded ONLY in the given context chunks, never outside knowledge. Exactly 4 options, one correct. Explanation: 1-2 short sentences saying why the right answer is right. source_label is the chunk label like C3 the question came from. Skip topics with no material.`,
    input: ctx,
    schema: {
      type: "object", additionalProperties: false, required: ["questions"],
      properties: {
        questions: {
          type: "array",
          items: {
            type: "object", additionalProperties: false,
            required: ["topic_number", "question", "options", "correct_index", "explanation", "source_label"],
            properties: {
              topic_number: { type: "integer" }, question: { type: "string" },
              options: { type: "array", items: { type: "string" } }, correct_index: { type: "integer" },
              explanation: { type: "string" }, source_label: { type: "string" },
            },
          },
        },
      },
    },
  });
  return res.questions
    .filter((q) => q.options.length >= 2 && q.correct_index >= 0 && q.correct_index < q.options.length)
    .map((q) => {
      const t = picked[q.topic_number - 1] ?? picked[0]!;
      const src = labeled.find((l) => l.label === q.source_label.replace(/[\[\]]/g, ""))?.chunk;
      return {
        topic_id: t.id, topic_name: t.name, question: q.question, options: q.options.slice(0, 4),
        correct_index: q.correct_index, explanation: q.explanation,
        citation: src ? cite(src, matMap) : "",
        ref: src ? { material_id: src.material_id, name: matMap.get(src.material_id)?.name ?? "", page: src.page } : null,
      };
    });
}

export type SubmittedAnswer = Omit<QuizQuestion, "ref"> & { chosen_index: number | null };

export async function submitQuiz(db: DB, userId: string, subjectId: string, answers: SubmittedAnswer[]) {
  const score = answers.filter((a) => a.chosen_index === a.correct_index).length;
  const { data: attempt, error } = await db.from("quiz_attempts").insert({ user_id: userId, subject_id: subjectId, score, total: answers.length }).select("id").single();
  if (error || !attempt) throw new Error(error?.message ?? "Could not save attempt");
  const { error: aErr } = await db.from("quiz_answers").insert(
    answers.map((a) => ({
      user_id: userId, attempt_id: attempt.id, topic_id: a.topic_id, topic_name: a.topic_name, question: a.question,
      options: a.options, correct_index: a.correct_index, chosen_index: a.chosen_index,
      is_correct: a.chosen_index === a.correct_index, explanation: a.explanation, citation: a.citation,
    })),
  );
  if (aErr) throw new Error(aErr.message);
  const byTopic = new Map<string, { right: number; total: number }>();
  for (const a of answers) {
    const s = byTopic.get(a.topic_id) ?? { right: 0, total: 0 };
    s.total++;
    if (a.chosen_index === a.correct_index) s.right++;
    byTopic.set(a.topic_id, s);
  }
  await Promise.all(
    [...byTopic].map(([id, s]) => {
      const pct = Math.round((s.right / s.total) * 100);
      return db.from("topics").update({ score: pct, status: statusFor(pct), reason: reasonFor(s.right, s.total) }).eq("id", id);
    }),
  );
  await db.from("plan_done").delete().in("topic_id", [...byTopic.keys()]);
  return { attemptId: attempt.id, score, total: answers.length };
}

export async function tutorAsk(db: DB, subjectId: string, question: string, topicName: string | null, history: { role: "user" | "assistant"; text: string }[]) {
  const { matMap, chunks } = await loadCorpus(db, subjectId);
  const got = retrieve(`${question} ${topicName ?? ""}`, chunks, 5);
  if (!got.length) return { answer: "I couldn't find this in your uploaded material. Try uploading notes for this topic.", citations: [] as Ref[] };
  const ctx = got.map((c, i) => `[S${i + 1}] (${cite(c, matMap)}) ${c.content}`).join("\n");
  const res = await askJson<{ answer: string; sources: string[] }>({
    name: "tutor",
    instructions:
      "You are a warm spoken tutor. Answer ONLY from the provided sources from the student's own material. If the sources do not cover it, say so. Speak naturally in plain sentences (no markdown, no lists), under 110 words. sources: labels like S1 you used.",
    input: `${history.slice(-6).map((h) => `${h.role}: ${h.text}`).join("\n")}\n\nSOURCES:\n${ctx}\n\n${topicName ? `Topic: ${topicName}\n` : ""}Question: ${question}`,
    schema: { type: "object", additionalProperties: false, required: ["answer", "sources"], properties: { answer: { type: "string" }, sources: { type: "array", items: { type: "string" } } } },
  });
  const citations = res.sources
    .map((s) => got[Number(s.replace(/\D/g, "")) - 1])
    .filter((c): c is Chunk => !!c)
    .map((c) => ({ material_id: c.material_id, name: matMap.get(c.material_id)?.name ?? "", page: c.page }));
  return { answer: res.answer, citations };
}
