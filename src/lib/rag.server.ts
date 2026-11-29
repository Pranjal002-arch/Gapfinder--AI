export type Chunk = { id: string; material_id: string; page: number; content: string };
export type MaterialLite = { id: string; name: string; kind: string };

const STOP = new Set("the a an and or of to in on for is are be by with as at from that this it its into was were which what how why when can will using use".split(" "));

export function tokens(s: string): string[] {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
}

/** Retrieval step: keyword (BM25-like) scoring over the student's own chunks. */
export function retrieve(query: string, chunks: Chunk[], k = 5): Chunk[] {
  const q = [...new Set(tokens(query))];
  if (q.length === 0) return chunks.slice(0, k);
  const N = chunks.length || 1;
  const df = new Map<string, number>();
  const toks = chunks.map((c) => tokens(c.content));
  for (const t of toks) for (const w of new Set(t)) df.set(w, (df.get(w) ?? 0) + 1);
  const scored = chunks.map((c, i) => {
    const t = toks[i] ?? [];
    const tf = new Map<string, number>();
    for (const w of t) tf.set(w, (tf.get(w) ?? 0) + 1);
    let score = 0;
    for (const w of q) {
      const f = tf.get(w) ?? 0;
      if (!f) continue;
      const idf = Math.log(1 + N / (df.get(w) ?? 1));
      score += idf * ((f * 2.2) / (f + 1.2 * (0.25 + 0.75 * (t.length / 120))));
    }
    return { c, score };
  });
  return scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score).slice(0, k).map((s) => s.c);
}

export function splitPage(text: string, size = 900): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const out: string[] = [];
  for (let i = 0; i < clean.length; i += size) out.push(clean.slice(i, i + size + 100));
  return out;
}

export function cite(c: Chunk, mats: Map<string, MaterialLite>): string {
  return `${mats.get(c.material_id)?.name ?? "Material"}, p.${c.page}`;
}
