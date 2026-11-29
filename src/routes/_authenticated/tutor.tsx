import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Loader2, Send, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { NeedSubject } from "@/components/app/need-subject";
import { MaterialChip, PageHeader } from "@/components/app/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { topicsQuery, type Ref, type Subject } from "@/lib/queries";
import { tutorAskFn } from "@/lib/study.functions";
import tutorSrc from "@/assets/tutor.jpg";

export const Route = createFileRoute("/_authenticated/tutor")({
  validateSearch: (s: Record<string, unknown>): { topic?: string } => (typeof s["topic"] === "string" ? { topic: s["topic"] } : {}),
  head: () => ({
    meta: [
      { title: "AI Tutor · GapFinder AI" },
      { name: "description", content: "A tutor that explains from your material." },
      { property: "og:title", content: "AI Tutor · GapFinder AI" },
      { property: "og:description", content: "A tutor that explains from your material." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <NeedSubject>{(s) => <Tutor key={s.id} subject={s} />}</NeedSubject>,
});

const FEMALE_HINTS = [
  "aria",
  "jenny",
  "sonia",
  "libby",
  "zira",
  "hazel",
  "susan",
  "samantha",
  "victoria",
  "karen",
  "moira",
  "tessa",
  "fiona",
  "serena",
  "emma",
  "claire",
  "natasha",
  "neerja",
  "heera",
  "google uk english female",
  "google us english",
  "female",
  "woman",
];

const MALE_HINTS = ["david", "mark", "george", "daniel", "ryan", "guy", "christopher", "eric", "richard", "prabhat", "ravi", "male"];

function voiceScore(v: SpeechSynthesisVoice): number {
  const n = v.name.toLowerCase();
  let score = v.lang.toLowerCase().startsWith("en") ? 20 : 0;
  if (n.includes("natural") || n.includes("online") || n.includes("neural")) score += 15;
  if (FEMALE_HINTS.some((h) => n.includes(h))) score += 50;
  if (MALE_HINTS.some((h) => n.includes(h)) && !n.includes("female")) score -= 60;
  return score;
}

function pickFemaleVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  return [...voices].sort((a, b) => voiceScore(b) - voiceScore(a))[0] ?? null;
}

const IMG_W = 768;
const IMG_H = 1376;

type EyeSpec = {
  x0: number;
  x1: number;
  skinTop: number;
  lashTop: number;
  lashBot: number;
  lowerLashY: number;
};

const EYES: EyeSpec[] = [
  { x0: 0.316, x1: 0.448, skinTop: 0.296, lashTop: 0.313, lashBot: 0.323, lowerLashY: 0.358 },
  { x0: 0.566, x1: 0.696, skinTop: 0.293, lashTop: 0.309, lashBot: 0.321, lowerLashY: 0.352 },
];

function drawRealEyeBlink(ctx: CanvasRenderingContext2D, img: HTMLImageElement, eye: EyeSpec, blink: number) {
  if (blink <= 0.01) return;
  const xStart = Math.round(eye.x0 * IMG_W);
  const xEnd = Math.round(eye.x1 * IMG_W);
  const skinTopY = eye.skinTop * IMG_H;
  const lashTopY = eye.lashTop * IMG_H;
  const lashBotY = eye.lashBot * IMG_H;
  const lowerY = eye.lowerLashY * IMG_H;
  const lashH = Math.max(4, lashBotY - lashTopY);
  const eyeOpenH = Math.max(10, lowerY - lashBotY);
  const span = xEnd - xStart;

  for (let x = xStart; x < xEnd; x += 2) {
    const u = (x - xStart) / span;
    const arch = Math.sin(u * Math.PI);
    const drop = blink * eyeOpenH * arch;
    if (drop <= 0.5) continue;

    // 1. Compress the visible eyeball slice downward toward the lower lash line
    const remainH = Math.max(2, eyeOpenH - drop);
    ctx.drawImage(img, x, lashBotY, 2, eyeOpenH, x, lowerY - remainH, 2, remainH);

    // 2. Pull the real upper-eyelid skin smoothly down over the covered region
    const lidCoverH = drop + (lashTopY - skinTopY);
    ctx.drawImage(img, x, skinTopY, 2, lashTopY - skinTopY, x, skinTopY, 2, lidCoverH);

    // 3. Sweep her real upper eyelashes downward along the eyelid edge
    ctx.drawImage(img, x, lashTopY, 2, lashH, x, lashTopY + drop, 2, lashH);
  }
}

function drawRealMouthMove(ctx: CanvasRenderingContext2D, img: HTMLImageElement, openness: number) {
  if (openness <= 0.01) return;
  const xStart = Math.round(0.432 * IMG_W);
  const xEnd = Math.round(0.580 * IMG_W);
  const span = xEnd - xStart;
  const chinBotY = 0.480 * IMG_H;
  const upperBandH = 18;
  const maxDrop = openness * 16;

  for (let x = xStart; x < xEnd; x += 2) {
    const u = (x - xStart) / span;
    const arch = Math.pow(Math.sin(u * Math.PI), 0.75);
    const drop = maxDrop * arch;
    const lift = maxDrop * 0.16 * arch;
    if (drop <= 0.4) continue;

    // Smile contour of her real lip seam (42.7% center, slightly higher at corners)
    const seamY = (0.427 - 0.004 * (1 - arch)) * IMG_H;
    const topEdge = seamY - lift;
    const botEdge = seamY + drop;

    // 1. Dark interior mouth cavity with subtle natural upper-teeth highlight
    const cavGrad = ctx.createLinearGradient(0, topEdge, 0, botEdge + 2);
    cavGrad.addColorStop(0, "#381214");
    cavGrad.addColorStop(0.5, "#541d20");
    cavGrad.addColorStop(1, "#441719");
    ctx.fillStyle = cavGrad;
    ctx.fillRect(x, topEdge - 1, 2, drop + lift + 3);

    if (drop > 3.5) {
      const teethH = Math.min(4.5, drop * 0.36);
      ctx.fillStyle = `rgba(244, 236, 233, ${Math.min(0.88, arch * 0.9)})`;
      ctx.fillRect(x, topEdge + 0.5, 2, teethH);
    }

    // 2. Lift her real upper lip slice
    ctx.drawImage(img, x, seamY - upperBandH, 2, upperBandH, x, seamY - upperBandH - lift, 2, upperBandH);

    // 3. Drop her real lower lip + chin slice while keeping the bottom jawline anchored
    const srcLowerH = chinBotY - seamY;
    const dstLowerH = Math.max(8, chinBotY + drop * 0.22 - botEdge);
    ctx.drawImage(img, x, seamY, 2, srcLowerH, x, botEdge, 2, dstLowerH);
  }
}

function RealTutorCanvas({ talking, pulseKey }: { talking: boolean; pulseKey: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const talkingRef = useRef(talking);
  const boostRef = useRef(0);
  const blinkRef = useRef(0);

  useEffect(() => {
    talkingRef.current = talking;
    if (talking) boostRef.current = 1;
  }, [talking, pulseKey]);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
    };
    img.src = tutorSrc;
    if (img.complete && img.naturalWidth > 0) imgRef.current = img;

    let blinkTimer = 0;
    let blinkStart = -1;
    let pendingDouble = false;

    function scheduleBlink() {
      const delay = 2300 + Math.random() * 2500;
      pendingDouble = Math.random() < 0.22;
      blinkTimer = window.setTimeout(() => {
        blinkStart = performance.now();
      }, delay);
    }
    scheduleBlink();

    let raf = 0;
    const render = (now: number) => {
      const canvas = canvasRef.current;
      const loadedImg = imgRef.current;
      if (canvas && loadedImg) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          // Update blink progress (170ms sine pulse)
          if (blinkStart >= 0) {
            const p = (now - blinkStart) / 170;
            if (p >= 1) {
              blinkRef.current = 0;
              blinkStart = -1;
              if (pendingDouble) {
                pendingDouble = false;
                blinkTimer = window.setTimeout(() => {
                  blinkStart = performance.now();
                }, 115);
              } else {
                scheduleBlink();
              }
            } else {
              blinkRef.current = Math.sin(p * Math.PI);
            }
          }

          // Update real-lip speaking openness
          let openness = 0;
          if (talkingRef.current) {
            const t = now / 1000;
            boostRef.current *= 0.88;
            const wave =
              0.42 +
              0.26 * Math.sin(t * 14.5) +
              0.18 * Math.sin(t * 23.0 + 1.1) +
              0.14 * Math.cos(t * 8.5);
            openness = Math.max(0.08, Math.min(1, wave * 0.72 + boostRef.current * 0.42));
          }

          ctx.clearRect(0, 0, IMG_W, IMG_H);
          ctx.drawImage(loadedImg, 0, 0, IMG_W, IMG_H);
          for (const eye of EYES) drawRealEyeBlink(ctx, loadedImg, eye, blinkRef.current);
          drawRealMouthMove(ctx, loadedImg, openness);
        }
      }
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(blinkTimer);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={IMG_W}
      height={IMG_H}
      aria-label="AI tutor"
      className="h-full w-full object-contain"
    />
  );
}

function Tutor({ subject }: { subject: Subject }) {
  const { topic } = Route.useSearch();
  const { data: topics = [] } = useQuery(topicsQuery(subject.id));
  const t = topics.find((x) => x.id === topic);
  const [q, setQ] = useState(t ? `Explain ${t.name}` : "");
  const [busy, setBusy] = useState(false);
  const [talking, setTalking] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const [muted, setMuted] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceUri, setVoiceUri] = useState<string>("");
  const [sub, setSub] = useState("Hi! Ask me anything from your material.");
  const [cites, setCites] = useState<Ref[]>([]);
  const hist = useRef<{ role: "user" | "assistant"; text: string }[]>([]);
  const fallbackTimerRef = useRef<number | null>(null);
  const ask = useServerFn(tutorAskFn);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    function syncVoices() {
      const list = window.speechSynthesis.getVoices();
      if (!list.length) return;
      const sorted = [...list].sort((a, b) => voiceScore(b) - voiceScore(a));
      setVoices(sorted);
      setVoiceUri((cur) => cur || pickFemaleVoice(sorted)?.voiceURI || sorted[0]?.voiceURI || "");
    }

    syncVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", syncVoices);
      window.speechSynthesis.cancel();
      if (fallbackTimerRef.current) window.clearTimeout(fallbackTimerRef.current);
    };
  }, []);

  function speak(text: string) {
    setSub(text);
    if (fallbackTimerRef.current) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }

    if (muted || typeof window === "undefined" || !("speechSynthesis" in window)) {
      setTalking(false);
      return;
    }

    const parts = (text.match(/[^.!?]+[.!?]*/g) ?? [text]).map((p) => p.trim()).filter(Boolean);
    if (!parts.length) return;

    const synth = window.speechSynthesis;
    synth.cancel();

    const selected =
      voices.find((v) => v.voiceURI === voiceUri) ??
      pickFemaleVoice(synth.getVoices());

    let started = false;
    setTalking(true);
    setPulseKey((k) => k + 1);

    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      if (selected) {
        u.voice = selected;
        u.lang = selected.lang;
      }
      u.pitch = 1.12;
      u.rate = 0.98;
      u.onstart = () => {
        started = true;
        setTalking(true);
        setSub(p);
        setPulseKey((k) => k + 1);
      };
      u.onboundary = () => {
        setPulseKey((k) => k + 1);
      };
      u.onerror = () => setTalking(false);
      if (i === parts.length - 1) {
        u.onend = () => {
          setTalking(false);
          setSub(text);
        };
      }
      synth.speak(u);
    });

    fallbackTimerRef.current = window.setTimeout(() => {
      if (!started && !synth.speaking) {
        const words = text.split(/\s+/).filter(Boolean).length;
        const ms = Math.min(8000, Math.max(1800, words * 250));
        fallbackTimerRef.current = window.setTimeout(() => setTalking(false), ms);
      }
    }, 450);
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    if (next && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setTalking(false);
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const prompt = q.trim();
    if (!prompt) return;
    setBusy(true);
    try {
      const r = await ask({
        data: { subjectId: subject.id, question: prompt, topicName: t?.name ?? null, history: hist.current },
      });
      hist.current.push({ role: "user", text: prompt }, { role: "assistant", text: r.answer });
      setCites(r.citations);
      setQ("");
      speak(r.answer);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const voiceChoices = (englishVoices.length ? englishVoices : voices).slice(0, 12);

  return (
    <div>
      <PageHeader title="AI Tutor" sub={t?.name ?? subject.name}>
        {voiceChoices.length > 0 && (
          <Select value={voiceUri} onValueChange={setVoiceUri}>
            <SelectTrigger aria-label="Tutor voice" className="h-9 w-44 text-xs">
              <SelectValue placeholder="Female voice" />
            </SelectTrigger>
            <SelectContent>
              {voiceChoices.map((v) => (
                <SelectItem key={v.voiceURI} value={v.voiceURI} className="text-xs">
                  {v.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Button type="button" variant="outline" size="sm" onClick={toggleMute}>
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          {muted ? "Muted" : "Voice on"}
        </Button>
      </PageHeader>
      <div className="mx-auto max-w-3xl">
        <div className="overflow-hidden rounded-3xl border bg-white shadow-card">
          <div className="flex justify-center bg-white pt-4">
            <div className={`relative w-full max-w-[300px] aspect-[768/1376] ${talking ? "animate-talk" : "animate-breathe"}`}>
              <RealTutorCanvas talking={talking} pulseKey={pulseKey} />
            </div>
          </div>
          <div className="border-t bg-[#111214] px-6 py-4 text-center">
            <p className="mx-auto flex max-w-xl items-center justify-center gap-2.5 text-sm font-medium leading-relaxed text-white md:text-base">
              {talking && <span className="size-2 shrink-0 animate-pulse rounded-full bg-[#facc15]" />}
              <span>{busy ? "Thinking…" : sub}</span>
            </p>
          </div>
        </div>
        {cites.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {cites.map((c, i) => (
              <MaterialChip key={i} r={c} />
            ))}
          </div>
        )}
        <form onSubmit={send} className="mt-4 flex gap-2">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask a question…" className="h-12" autoFocus />
          <Button type="submit" disabled={busy} className="h-12 bg-brand px-5 shadow-glow">
            {busy ? <Loader2 className="animate-spin" /> : <Send />}
          </Button>
        </form>
      </div>
    </div>
  );
}
