import { useEffect, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { DEMO } from "@/lib/study.functions";
import { Button } from "@/components/ui/button";

export const START_TOUR_EVENT = "gapfinder:start-tour";
const DEMO_TRIGGER_KEY = "gapfinder_tour_demo";
const SIGNUP_TRIGGER_KEY = "gapfinder_tour_signup";

export function queueDemoTour() {
  if (typeof window !== "undefined") sessionStorage.setItem(DEMO_TRIGGER_KEY, "1");
}

export function queueSignupTour() {
  if (typeof window !== "undefined") localStorage.setItem(SIGNUP_TRIGGER_KEY, "1");
}

export function triggerGuidedTour() {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(START_TOUR_EVENT));
}

type Step = {
  target: string;
  route?: "/dashboard" | "/materials" | "/topics" | "/quiz" | "/gaps" | "/plan" | "/tutor" | "/rag";
  title: string;
  description: string;
  preferredSide?: "right" | "bottom" | "top" | "left";
};

const STEPS: Step[] = [
  {
    target: '[data-tour="sidebar"]',
    route: "/dashboard",
    title: "Navigation",
    description: "Access every part of GapFinder AI from this sidebar—your Dashboard, Materials, Topic Map, Quiz, Gap Report, Plan, Tutor, and RAG guide.",
    preferredSide: "right",
  },
  {
    target: '[data-tour="nav-/dashboard"]',
    route: "/dashboard",
    title: "Dashboard",
    description: "See your overall mastery ring, priority Focus Next topic, topic-by-quiz Mastery Heatmap, and score Progress chart at a glance.",
    preferredSide: "right",
  },
  {
    target: '[data-tour="nav-/materials"]',
    route: "/materials",
    title: "Materials",
    description: "Upload your syllabus, lecture notes, and past papers (PDF or TXT), re-extract anytime, or click any file to preview it inside the app.",
    preferredSide: "right",
  },
  {
    target: '[data-tour="nav-/topics"]',
    route: "/topics",
    title: "Topic Map",
    description: "Browse every unit and topic extracted from your syllabus, along with exam question weights, mastery status, and clickable material page links.",
    preferredSide: "right",
  },
  {
    target: '[data-tour="nav-/quiz"]',
    route: "/quiz",
    title: "Diagnostic Quiz",
    description: "Take AI-generated multiple-choice quizzes grounded strictly in your uploaded notes—pick a smart mix or focus on a specific topic.",
    preferredSide: "right",
  },
  {
    target: '[data-tour="nav-/gaps"]',
    route: "/gaps",
    title: "Gap Report",
    description: "Inspect your weak, medium, strong, and untested topics broken down by unit so you know exactly which areas need attention.",
    preferredSide: "right",
  },
  {
    target: '[data-tour="nav-/plan"]',
    route: "/plan",
    title: "Revision Plan",
    description: "Follow an ordered day-by-day study schedule built from your available days and hours, prioritizing weak and high-weight topics first.",
    preferredSide: "right",
  },
  {
    target: '[data-tour="nav-/tutor"]',
    route: "/tutor",
    title: "AI Tutor",
    description: "Ask questions and get spoken explanations from your animated AI Tutor with live subtitles and cited page references from your notes.",
    preferredSide: "right",
  },
  {
    target: '[data-tour="nav-/rag"]',
    route: "/rag",
    title: "How RAG Works",
    description: "Learn how GapFinder AI chunks your files, retrieves relevant passages by keyword, generates grounded answers, and cites exact pages.",
    preferredSide: "right",
  },
  {
    target: '[data-tour="subject-panel"]',
    route: "/dashboard",
    title: "Subject & Profile",
    description: "Switch between your enrolled subjects, add a new subject with + New Subject, or open your student profile card.",
    preferredSide: "right",
  },
];

type Rect = { left: number; top: number; width: number; height: number };

function computeCardPosition(rect: Rect | null, preferred?: Step["preferredSide"]) {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const cardW = Math.min(340, vw - 24);
  const cardH = 215;
  const gap = 18;

  if (!rect) {
    return {
      left: Math.max(12, (vw - cardW) / 2),
      top: Math.max(12, (vh - cardH) / 2),
      width: cardW,
    };
  }

  let left = rect.left + rect.width + gap;
  let top = rect.top + Math.min(40, Math.max(0, rect.height / 2 - cardH / 2));

  if (preferred === "right" && rect.left + rect.width + gap + cardW <= vw - 12) {
    left = rect.left + rect.width + gap;
    top = rect.top + rect.height / 2 - cardH / 2;
  } else if (preferred === "left" && rect.left - gap - cardW >= 12) {
    left = rect.left - gap - cardW;
    top = rect.top + rect.height / 2 - cardH / 2;
  } else if (preferred === "bottom" && rect.top + rect.height + gap + cardH <= vh - 12) {
    left = rect.left + rect.width / 2 - cardW / 2;
    top = rect.top + rect.height + gap;
  } else if (preferred === "top" && rect.top - gap - cardH >= 12) {
    left = rect.left + rect.width / 2 - cardW / 2;
    top = rect.top - gap - cardH;
  } else if (rect.top + rect.height + gap + cardH <= vh - 12) {
    left = rect.left + rect.width / 2 - cardW / 2;
    top = rect.top + rect.height + gap;
  } else if (rect.top - gap - cardH >= 12) {
    left = rect.left + rect.width / 2 - cardW / 2;
    top = rect.top - gap - cardH;
  } else {
    left = (vw - cardW) / 2;
    top = (vh - cardH) / 2;
  }

  return {
    left: Math.max(12, Math.min(vw - cardW - 12, left)),
    top: Math.max(12, Math.min(vh - cardH - 12, top)),
    width: cardW,
  };
}

export function ProductTour() {
  const [active, setActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  function beginTour() {
    setStepIndex(0);
    setActive(true);
  }

  useEffect(() => {
    let mounted = true;

    async function checkAutoStart() {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!mounted || !user) return;
      setUserId(user.id);

      const isDemoTrigger = sessionStorage.getItem(DEMO_TRIGGER_KEY) === "1";
      const seenKey = `gapfinder_tour_seen:${user.id}`;
      const hasSeen = localStorage.getItem(seenKey) === "1";
      const isSignupTrigger = localStorage.getItem(SIGNUP_TRIGGER_KEY) === "1";
      const createdAtMs = user.created_at ? Date.parse(user.created_at) : 0;
      const isFreshUser = createdAtMs > 0 && Date.now() - createdAtMs < 15 * 60 * 1000;

      if (isDemoTrigger) {
        sessionStorage.removeItem(DEMO_TRIGGER_KEY);
        beginTour();
        return;
      }

      if (!hasSeen && (isSignupTrigger || (isFreshUser && user.email !== DEMO.email))) {
        localStorage.removeItem(SIGNUP_TRIGGER_KEY);
        beginTour();
      }
    }

    void checkAutoStart();

    function onStart() {
      beginTour();
    }

    window.addEventListener(START_TOUR_EVENT, onStart);
    return () => {
      mounted = false;
      window.removeEventListener(START_TOUR_EVENT, onStart);
    };
  }, []);

  const step = STEPS[stepIndex] ?? STEPS[0]!;

  useEffect(() => {
    if (!active) return;

    if (step.route && pathname !== step.route) {
      void navigate({ to: step.route });
    }

    function measure() {
      const el = document.querySelector(step.target) as HTMLElement | null;
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) {
        setRect(null);
        return;
      }
      setRect({ left: r.left, top: r.top, width: r.width, height: r.height });
    }

    const el = document.querySelector(step.target) as HTMLElement | null;
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    const t1 = window.setTimeout(measure, 60);
    const t2 = window.setTimeout(measure, 280);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [active, step.target, step.route, stepIndex, pathname, navigate]);

  function closeTour() {
    if (userId) localStorage.setItem(`gapfinder_tour_seen:${userId}`, "1");
    localStorage.removeItem(SIGNUP_TRIGGER_KEY);
    sessionStorage.removeItem(DEMO_TRIGGER_KEY);
    setActive(false);
    if (pathname !== "/dashboard") {
      void navigate({ to: "/dashboard" });
    }
  }

  function next() {
    if (stepIndex >= STEPS.length - 1) {
      closeTour();
    } else {
      setStepIndex((i) => i + 1);
    }
  }

  function prev() {
    setStepIndex((i) => Math.max(0, i - 1));
  }

  useEffect(() => {
    if (!active) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeTour();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!active) return null;

  const pad = 6;
  const pos = computeCardPosition(rect, step.preferredSide);
  const isLast = stepIndex === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Guided tour: ${step.title}`}>
      {rect ? (
        <div
          className="pointer-events-none fixed rounded-2xl border-2 border-[#facc15] transition-all duration-300 ease-out"
          style={{
            left: rect.left - pad,
            top: rect.top - pad,
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
            boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.68), 0 0 28px 2px rgba(250, 204, 21, 0.45)",
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-black/70" />
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={stepIndex}
          initial={{ opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.2 }}
          className="fixed z-10 rounded-2xl border border-[#facc15]/35 bg-[#111214] p-5 text-white shadow-[0_24px_55px_rgba(0,0,0,0.75),0_0_24px_rgba(250,204,21,0.16)] transition-all duration-300"
          style={{ left: pos.left, top: pos.top, width: pos.width }}
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-xs font-bold tracking-wider text-white uppercase">
              {step.title}
            </h3>
            <span className="shrink-0 rounded-full border border-[#facc15]/30 bg-[#facc15]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#facc15]">
              Step {stepIndex + 1} of {STEPS.length}
            </span>
          </div>

          <p className="mt-2.5 text-sm leading-relaxed text-neutral-300">{step.description}</p>

          <div className="mt-5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={closeTour}
              className="cursor-pointer text-[11px] font-semibold tracking-wider text-neutral-400 uppercase transition-colors hover:text-white"
            >
              Skip tour
            </button>

            <div className="flex items-center gap-2">
              {stepIndex > 0 && (
                <button
                  type="button"
                  onClick={prev}
                  className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white"
                >
                  Back
                </button>
              )}
              <Button
                type="button"
                size="sm"
                onClick={next}
                className="h-8 rounded-lg bg-[#facc15] px-4 text-xs font-bold tracking-wide text-[#111214] uppercase hover:bg-[#eab308]"
              >
                {isLast ? "Finish" : "Next"}
              </Button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
