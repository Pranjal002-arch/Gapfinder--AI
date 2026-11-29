import { describe, it, expect } from "vitest";
import { buildPlan, statusFor } from "@/lib/mastery";

describe("mastery", () => {
  it("classifies scores into weak / medium / strong", () => {
    expect(statusFor(40)).toBe("weak");
    expect(statusFor(60)).toBe("medium");
    expect(statusFor(90)).toBe("strong");
  });
  it("orders the plan weak → medium → untested and skips strong", () => {
    const t = (id: string, status: string, w = 0) => ({ id, name: id, status, exam_weight: w, score: null });
    const plan = buildPlan([t("u", "untested"), t("s", "strong"), t("m", "medium"), t("w1", "weak", 1), t("w2", "weak", 5)], 5, 2);
    expect(plan.map((p) => p.topic.id)).toEqual(["w2", "w1", "m", "u"]);
  });
});
