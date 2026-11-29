export type Status = "weak" | "medium" | "strong" | "untested";

export function statusFor(pct: number): Status {
  if (pct < 50) return "weak";
  if (pct < 80) return "medium";
  return "strong";
}

export function reasonFor(right: number, total: number): string {
  const wrong = total - right;
  if (wrong === 0) return `All ${total} correct`;
  return `${wrong} of ${total} wrong`;
}

export const STATUS_LABEL: Record<Status, string> = { weak: "Weak", medium: "Medium", strong: "Strong", untested: "Untested" };

export type PlanTopic = { id: string; name: string; status: string; exam_weight: number; score: number | null };
export type PlanItem<T extends PlanTopic> = { topic: T; minutes: number; day: number };

const MINUTES: Record<string, number> = { weak: 60, medium: 40, untested: 30 };
const RANK: Record<string, number> = { weak: 0, medium: 1, untested: 2 };

/** Revision order: weak → medium → untested; inside a group, most exam-frequent and lowest score first. Strong topics are skipped. */
export function buildPlan<T extends PlanTopic>(topics: T[], days: number, hoursPerDay: number): PlanItem<T>[] {
  const todo = topics
    .filter((t) => t.status in RANK)
    .sort((a, b) => (RANK[a.status] ?? 9) - (RANK[b.status] ?? 9) || b.exam_weight - a.exam_weight || (a.score ?? 0) - (b.score ?? 0));
  const cap = Math.max(30, Math.round(hoursPerDay * 60));
  const maxDay = Math.max(1, days);
  const out: PlanItem<T>[] = [];
  let day = 1;
  let used = 0;
  for (const t of todo) {
    const minutes = MINUTES[t.status] ?? 30;
    if (used + minutes > cap && used > 0 && day < maxDay) {
      day++;
      used = 0;
    }
    out.push({ topic: t, minutes, day });
    used += minutes;
  }
  return out;
}
