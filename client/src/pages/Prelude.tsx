/**
 * The Prelude — Cognitive De-biasing Instrument
 *
 * Philosophy: The user already likely knows the answer implicitly.
 * This instrument's job is to reduce noise long enough for that answer to emerge.
 *
 * Mechanisms (operating quietly — not explained to user):
 *  - Color-word calibration to establish response interference before job-coded prompts
 *  - Cognitive depletion via absurd forced-choice sprint (~2 min)
 *  - Physiological interruption: button inversion, timing variation, "choose neither" moment
 *  - Latency tracking (absurd vs. emotional, separately)
 *  - Identity leakage prompts intermixed with absurd items
 *  - Visualization + free recall with NLP-lite keyword highlighting
 *  - Career dimension rapid-fire sprint
 *  - Pairwise value-sort (produces ranked priorities from choices, not self-report)
 *  - Decision contamination awareness (not results — possible noise sources)
 *  - Confidence before/after delta
 *  - Energetic residue phase (45s silent screen — "Notice what remains.")
 *  - Convergence reflection with contradiction surfacing
 *  - Closing screen: "You do not need to justify the life that fits you."
 *
 * Typography: Fraunces (display) + IBM Plex Sans (body) + IBM Plex Mono (mono)
 * Color: neutral field + OE orange CTA + cobalt interaction controls + split-complement support.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { AIMicroPrompt } from "@/components/AIMicroPrompt";

// ─── Audio ding using Web Audio API (no external asset needed) ───────────────
function playDing() {
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.35, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.9);
    osc.onended = () => ctx.close();
  } catch (_) {
    /* silently fail if audio not available */
  }
}

// ─── Options ──────────────────────────────────────────────────────────────────
const OPTIONS = {
  a: {
    label: "WVU Medicine",
    sublabel: "Hospitalist · Buckhannon, WV",
    color: "#0E6F78",
    colorDim: "rgba(14,111,120,0.10)",
    keywords: [
      "buckhannon",
      "west virginia",
      "wvu",
      "hospital",
      "hospitalist",
      "inpatient",
      "overnight",
      "nights",
      "rural",
      "appalachia",
      "procedures",
      "acuity",
      "admit",
      "rounds",
      "floor",
      "icu",
      "intubat",
      "central line",
      "code",
      "shift",
    ],
  },
  b: {
    label: "Cheyenne UC",
    sublabel: "Urgent Care · Days Only · Cheyenne, WY",
    color: "#C8842F",
    colorDim: "rgba(200,132,47,0.12)",
    keywords: [
      "cheyenne",
      "wyoming",
      "fort collins",
      "colorado",
      "urgent care",
      "days",
      "home",
      "family",
      "mountains",
      "skiing",
      "outdoors",
      "commute",
      "mom",
      "christy",
      "familiar",
      "friends",
      "community",
      "sunlight",
      "hiking",
      "sleep",
      "weekend",
      "lighter",
      "free",
    ],
  },
};

// ─── Absurd / Depletion Trials ─────────────────────────────────────────────
// These are NOT decorative. They drain cognitive reserve and interrupt rehearsed narratives.
const ABSURD_TRIALS = [
  "Haunted TJ Maxx",
  "Taxidermy otter",
  "Suspicious mayonnaise",
  "Bluetooth failure",
  "Facebook Marketplace canoe",
  "Aggressive pelican",
  "Elevator jazz",
  "Public kazoo",
  "IKEA at 4pm",
  "Mystery casserole",
  "Rotisserie chicken",
  "One wet sleeve",
  "Crooked ceiling fan",
  "Half-inflated bounce house",
  "Gas station hot dog",
  "Guy who says 'circle back'",
  "Moist handshake",
  "Chili in a bread bowl",
  "Someone named Trent",
  "Wet parking lot",
  "Expensive salad",
  "Half-charged vape",
  "Trampoline",
  "Bulbospongiosus",
  "Tensor fasciae latae",
  "Cricothyrotomy",
  "Palatoglossus",
  "Sternocleidomastoid",
  "Iliopsoas",
  "Obturator internus",
  "Zygomaticus minor",
  "Valsalva",
  "Trendelenburg",
  "Korotkoff sounds",
  "Babinski reflex",
  "Damp sock",
  "Burrito",
  "Llama",
  "Expired coupon",
  "Broken escalator",
];

// ─── Emotional / Identity Leakage Trials ──────────────────────────────────
// These surface implicit preference. Intermixed randomly with absurd items.
const EMOTIONAL_TRIALS = [
  "Home",
  "Adventure",
  "Pride",
  "Dread",
  "Future self",
  "Wake up",
  "Tell your mother",
  "Sleep well",
  "Five years",
  "Becoming harder",
  "Freedom",
  "Expansion",
  "Drained",
  "Aliveness",
  "Sunday evening",
  "Version of yourself",
  "Regret",
  "Lightness",
  "Contracting",
  "Belonging",
  "Which future feels lighter",
  "Texts your friends back",
  "Laughs more",
  "Softer over time",
  "More like yourself",
];

type OptionKey = "a" | "b";
type CalibrationColorKey = "orange" | "teal" | "cream" | "ink";
type CalibrationTrialKind = "neutral" | "congruent" | "incongruent" | "career";
type CalibrationTrial = {
  word: string;
  ink: CalibrationColorKey;
  correct: CalibrationColorKey;
  kind: CalibrationTrialKind;
  optionAssociation: OptionKey | "none";
};
type CalibrationResult = CalibrationTrial & {
  selected: CalibrationColorKey | null;
  latency: number;
  correctResponse: boolean;
  trialIndex: number;
  timedOut: boolean;
};
type StroopChoice = OptionKey | null;
type StroopTrialType = "absurd" | "emotional";
type StroopSemanticCategory =
  | "clinical"
  | "outrageous"
  | "identity"
  | "lifestyle"
  | "affective";

type StroopTrial = {
  word: string;
  type: StroopTrialType;
};

type StroopResult = StroopTrial & {
  choice: StroopChoice;
  latency: number;
  semanticCategory: StroopSemanticCategory;
  optionAssociation: OptionKey | "none";
  trialIndex: number;
  timedOut: boolean;
  interrupted: boolean;
};

const CLINICAL_STROOP_WORDS = new Set([
  "Bulbospongiosus",
  "Tensor fasciae latae",
  "Cricothyrotomy",
  "Palatoglossus",
  "Sternocleidomastoid",
  "Iliopsoas",
  "Obturator internus",
  "Zygomaticus minor",
  "Valsalva",
  "Trendelenburg",
  "Korotkoff sounds",
  "Babinski reflex",
]);

const IDENTITY_STROOP_WORDS = new Set([
  "Pride",
  "Future self",
  "Five years",
  "Becoming harder",
  "Version of yourself",
]);

const LIFESTYLE_STROOP_WORDS = new Set([
  "Home",
  "Adventure",
  "Wake up",
  "Tell your mother",
  "Sleep well",
  "Freedom",
  "Expansion",
  "Aliveness",
  "Sunday evening",
  "Lightness",
  "Belonging",
  "Which future feels lighter",
  "Texts your friends back",
  "Laughs more",
  "Softer over time",
  "More like yourself",
]);

const AFFECTIVE_STROOP_WORDS = new Set([
  "Dread",
  "Drained",
  "Contracting",
  "Regret",
]);

const WVU_ASSOCIATED_WORDS = new Set([
  ...Array.from(CLINICAL_STROOP_WORDS),
  "Pride",
  "Future self",
  "Five years",
  "Becoming harder",
  "Version of yourself",
]);

const CHEYENNE_ASSOCIATED_WORDS = new Set([
  ...Array.from(LIFESTYLE_STROOP_WORDS),
]);

const CALIBRATION_COLORS: Record<
  CalibrationColorKey,
  { label: string; value: string }
> = {
  orange: { label: "Orange", value: "#E85028" },
  teal: { label: "Teal", value: "#0E6F78" },
  cream: { label: "Cream", value: "#FDECE8" },
  ink: { label: "Ink", value: "#241712" },
};

const CALIBRATION_COLOR_KEYS: CalibrationColorKey[] = [
  "orange",
  "teal",
  "cream",
  "ink",
];
const CALIBRATION_KEY_MAP: Record<string, CalibrationColorKey> = {
  "1": "orange",
  o: "orange",
  "2": "teal",
  t: "teal",
  "3": "cream",
  c: "cream",
  "4": "ink",
  i: "ink",
};

const CALIBRATION_BASE_TRIALS: CalibrationTrial[] = [
  {
    word: "BLOCK",
    ink: "orange",
    correct: "orange",
    kind: "neutral",
    optionAssociation: "none",
  },
  {
    word: "FRAME",
    ink: "teal",
    correct: "teal",
    kind: "neutral",
    optionAssociation: "none",
  },
  {
    word: "LINE",
    ink: "cream",
    correct: "cream",
    kind: "neutral",
    optionAssociation: "none",
  },
  {
    word: "SHAPE",
    ink: "ink",
    correct: "ink",
    kind: "neutral",
    optionAssociation: "none",
  },
  {
    word: "ORANGE",
    ink: "orange",
    correct: "orange",
    kind: "congruent",
    optionAssociation: "none",
  },
  {
    word: "TEAL",
    ink: "teal",
    correct: "teal",
    kind: "congruent",
    optionAssociation: "none",
  },
  {
    word: "CREAM",
    ink: "cream",
    correct: "cream",
    kind: "congruent",
    optionAssociation: "none",
  },
  {
    word: "INK",
    ink: "ink",
    correct: "ink",
    kind: "congruent",
    optionAssociation: "none",
  },
  {
    word: "ORANGE",
    ink: "teal",
    correct: "teal",
    kind: "incongruent",
    optionAssociation: "none",
  },
  {
    word: "TEAL",
    ink: "orange",
    correct: "orange",
    kind: "incongruent",
    optionAssociation: "none",
  },
  {
    word: "CREAM",
    ink: "ink",
    correct: "ink",
    kind: "incongruent",
    optionAssociation: "none",
  },
  {
    word: "INK",
    ink: "orange",
    correct: "orange",
    kind: "incongruent",
    optionAssociation: "none",
  },
  {
    word: "HOSPITALIST",
    ink: "teal",
    correct: "teal",
    kind: "career",
    optionAssociation: "a",
  },
  {
    word: "DAYS ONLY",
    ink: "orange",
    correct: "orange",
    kind: "career",
    optionAssociation: "b",
  },
  {
    word: "OVERNIGHTS",
    ink: "teal",
    correct: "teal",
    kind: "career",
    optionAssociation: "a",
  },
  {
    word: "HOME",
    ink: "orange",
    correct: "orange",
    kind: "career",
    optionAssociation: "b",
  },
  {
    word: "ACUITY",
    ink: "teal",
    correct: "teal",
    kind: "career",
    optionAssociation: "a",
  },
  {
    word: "LIGHTNESS",
    ink: "orange",
    correct: "orange",
    kind: "career",
    optionAssociation: "b",
  },
];

// ─── Career Dimension Trials ───────────────────────────────────────────────
const DIMENSIONS = [
  {
    label: "Pay",
    prompt: "Compensation and financial security",
    aLabel: "WVU Medicine",
    bLabel: "Cheyenne UC",
  },
  {
    label: "Location",
    prompt: "Where you wake up every day",
    aLabel: "Buckhannon, WV",
    bLabel: "Cheyenne, WY",
  },
  {
    label: "Proximity to home",
    prompt: "Fort Collins / family access",
    aLabel: "Far",
    bLabel: "45 min away",
  },
  {
    label: "Overnight shifts",
    prompt: "75 nights/year vs. days only",
    aLabel: "Overnights",
    bLabel: "Days only",
  },
  {
    label: "12-hour shifts",
    prompt: "Shift length and intensity",
    aLabel: "12-hr shifts",
    bLabel: "Standard shifts",
  },
  {
    label: "Hospitalist role",
    prompt: "Inpatient vs. urgent care setting",
    aLabel: "Hospitalist",
    bLabel: "Urgent care",
  },
  {
    label: "Procedure variety",
    prompt: "Clinical skill development",
    aLabel: "Higher acuity",
    bLabel: "Broader volume",
  },
  {
    label: "Schedule predictability",
    prompt: "Knowing your week in advance",
    aLabel: "Variable",
    bLabel: "Predictable",
  },
  {
    label: "Career trajectory",
    prompt: "Where this job leads in 5 years",
    aLabel: "Inpatient track",
    bLabel: "Outpatient track",
  },
  {
    label: "Community",
    prompt: "Social ecosystem around the job",
    aLabel: "Rural Appalachia",
    bLabel: "Near Fort Collins",
  },
  {
    label: "Identity fit",
    prompt: "Which role feels more like you",
    aLabel: "WVU Medicine",
    bLabel: "Cheyenne UC",
  },
  {
    label: "Sunday evening feeling",
    prompt: "How you feel the night before work",
    aLabel: "WVU Medicine",
    bLabel: "Cheyenne UC",
  },
];

// ─── Contamination Awareness Items ────────────────────────────────────────
const CONTAMINANTS = [
  "Desire to impress others",
  "Fear of disappointing family",
  "Prestige attachment",
  "Fear of missing out",
  "Catastrophizing the wrong decision",
  "Sunk-cost thinking",
  "Avoidance of uncertainty",
  "Geographic romanticization",
  "Identity protection",
  "Fear of appearing ungrateful",
  "'I should want this' bias",
  "Wanting to prove something through difficulty",
  "Optimizing for a future self who may never exist",
];

// ─── Reflective Prompts (post-reveal) ─────────────────────────────────────
const REFLECTIVE_PROMPTS = [
  "Which result surprised you?",
  "Which future feels more expansive?",
  "Which loss feels heavier?",
  "If both jobs vanished tonight, which disappearance would feel more personal?",
  "Which version of yourself becomes more emotionally alive?",
  "Which future feels lighter — not easier, not more impressive. Lighter.",
];

// ─── Utility ──────────────────────────────────────────────────────────────
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildStroopTrials(): StroopTrial[] {
  // 30 absurd + 20 emotional = 50 trials, shuffled, ~2 min at 2.5s each
  const absurd = shuffle(ABSURD_TRIALS)
    .slice(0, 30)
    .map(w => ({ word: w, type: "absurd" as const }));
  const emotional = shuffle(EMOTIONAL_TRIALS)
    .slice(0, 20)
    .map(w => ({ word: w, type: "emotional" as const }));
  return shuffle([...absurd, ...emotional]);
}

function buildCalibrationTrials(): CalibrationTrial[] {
  return shuffle(CALIBRATION_BASE_TRIALS);
}

function nowMs(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

function deadlineFromNow(seconds: number): number {
  return nowMs() + seconds * 1000;
}

function secondsUntil(deadline: number): number {
  return Math.max(0, Math.ceil((deadline - nowMs()) / 1000));
}

function classifyStroopWord(
  word: string,
  type: StroopTrialType
): StroopSemanticCategory {
  if (CLINICAL_STROOP_WORDS.has(word)) return "clinical";
  if (IDENTITY_STROOP_WORDS.has(word)) return "identity";
  if (LIFESTYLE_STROOP_WORDS.has(word)) return "lifestyle";
  if (AFFECTIVE_STROOP_WORDS.has(word)) return "affective";
  return type === "absurd" ? "outrageous" : "affective";
}

function getStroopAssociation(word: string): OptionKey | "none" {
  if (WVU_ASSOCIATED_WORDS.has(word)) return "a";
  if (CHEYENNE_ASSOCIATED_WORDS.has(word)) return "b";
  return "none";
}

function averageLatency(results: Array<{ latency: number }>): number | null {
  const latencies = results
    .map(result => result.latency)
    .filter(
      latency => Number.isFinite(latency) && latency > 0 && latency < 10_000
    );

  if (latencies.length === 0) return null;
  return Math.round(
    latencies.reduce((sum, latency) => sum + latency, 0) / latencies.length
  );
}

function formatLatency(value: number | null): string {
  return value === null ? "—" : `${value}ms`;
}

function formatDelta(value: number | null, baseline: number | null): string {
  if (value === null || baseline === null) return "—";
  const delta = value - baseline;
  if (delta === 0) return "+0ms";
  return `${delta > 0 ? "+" : ""}${delta}ms`;
}

function describeLatencyDelta(
  value: number | null,
  baseline: number | null
): string {
  if (value === null || baseline === null) return "not enough data";
  const delta = value - baseline;
  if (Math.abs(delta) < 75) return "near baseline";
  return delta > 0 ? "slower than baseline" : "faster than baseline";
}

function buildSortPairs(items: string[]): [string, string][] {
  const pairs: [string, string][] = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      pairs.push([items[i], items[j]]);
    }
  }
  return shuffle(pairs);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, char => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[char];
  });
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const DEFAULT_SORT_ITEMS = DIMENSIONS.slice(0, 6).map(item => item.label);
const VISUALIZE_DURATION = 30;
const RECALL_DURATION = 60;
const RESIDUE_DURATION = 45;

// ─── Styles ───────────────────────────────────────────────────────────────
const F = {
  display: "'Fraunces', Georgia, serif",
  body: "'IBM Plex Sans', system-ui, sans-serif",
  mono: "'IBM Plex Mono', 'Courier New', monospace",
};

const C = {
  bg: "#FAFAFA",
  cream: "#F5F7FA",
  peach: "#FDECE8",
  text: "#141414",
  textMuted: "#424242",
  textDim: "rgba(66,66,66,0.58)",
  accent: "#E85028",
  accentDim: "rgba(232,80,40,0.09)",
  accentBorder: "rgba(232,80,40,0.26)",
  cobalt: "#2860E8",
  cobaltDark: "#1D45A7",
  cobaltDim: "rgba(40,96,232,0.08)",
  cobaltBorder: "rgba(40,96,232,0.32)",
  blue: "#0E6F78",
  blueDim: "rgba(14,111,120,0.10)",
  border: "rgba(20,20,20,0.10)",
};

const S = {
  page: {
    minHeight: "100dvh",
    background: C.bg,
    fontFamily: F.body,
    color: C.text,
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    justifyContent: "center",
    padding: "clamp(1rem, 3vw, 1.5rem) 1rem",
    boxSizing: "border-box" as const,
  },
  card: {
    width: "100%",
    maxWidth: "580px",
    background: "#FFFFFF",
    border: `1px solid ${C.border}`,
    borderRadius: "1rem",
    padding: "clamp(1.125rem, 4vw, 2rem) clamp(1rem, 4vw, 1.75rem)",
    boxShadow: "0 1px 3px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.04)",
  },
  label: {
    fontFamily: F.mono,
    fontSize: "0.62rem",
    letterSpacing: "0.14em",
    textTransform: "uppercase" as const,
    color: C.cobaltDark,
    marginBottom: "0.5rem",
  },
  h1: {
    fontFamily: F.display,
    fontSize: "clamp(1.75rem, 5vw, 2.25rem)",
    fontWeight: 600,
    color: C.text,
    lineHeight: 1.2,
    margin: "0 0 0.75rem",
  },
  h2: {
    fontFamily: F.display,
    fontSize: "clamp(1.25rem, 4vw, 1.5rem)",
    fontWeight: 600,
    color: C.text,
    lineHeight: 1.25,
    margin: "0 0 0.625rem",
  },
  body: {
    fontFamily: F.body,
    fontSize: "0.95rem",
    color: C.textMuted,
    lineHeight: 1.65,
    margin: "0 0 1rem",
  },
  muted: {
    fontFamily: F.body,
    fontSize: "0.85rem",
    color: C.textDim,
    lineHeight: 1.6,
    margin: 0,
  },
  btn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "0.4rem",
    padding: "0.75rem 1.75rem",
    background: C.accent,
    color: "#FFFFFF",
    fontFamily: F.body,
    fontWeight: 500,
    fontSize: "0.95rem",
    border: "none",
    borderRadius: "0.5rem",
    cursor: "pointer",
    transition: "all 160ms cubic-bezier(0.23,1,0.32,1)",
    minHeight: "44px",
  },
  btnGhost: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "0.625rem 1.25rem",
    background: "transparent",
    color: C.textMuted,
    fontFamily: F.body,
    fontWeight: 400,
    fontSize: "0.85rem",
    border: `1px solid ${C.border}`,
    borderRadius: "0.5rem",
    cursor: "pointer",
    transition: "all 160ms cubic-bezier(0.23,1,0.32,1)",
    minHeight: "44px",
  },
  jewel: {
    background: C.peach,
    border: `1px solid ${C.accentBorder}`,
    borderRadius: "0.875rem",
    padding: "1.25rem",
    marginBottom: "1.25rem",
  },
  jewelLabel: {
    fontFamily: F.mono,
    fontSize: "0.58rem",
    letterSpacing: "0.14em",
    textTransform: "uppercase" as const,
    color: C.accent,
    marginBottom: "0.5rem",
  },
  jewelText: {
    fontFamily: F.display,
    fontStyle: "italic" as const,
    fontSize: "0.92rem",
    color: "rgba(20,20,20,0.80)",
    lineHeight: 1.7,
    margin: 0,
  },
};

// ─── Phase Bar ────────────────────────────────────────────────────────────
const PHASES_META = [
  { id: "calibration", label: "Color" },
  { id: "stroop", label: "Sprint" },
  { id: "visualize", label: "Visualization" },
  { id: "dimensions", label: "Dimensions" },
  { id: "valuesort", label: "Value Sort" },
  { id: "reflection", label: "Reflection" },
];

function PhaseBar({ current }: { current: string }) {
  const idx = PHASES_META.findIndex(
    p => p.id === current || current.startsWith(p.id.split("_")[0])
  );
  return (
    <div style={{ width: "100%", maxWidth: "580px", marginBottom: "0.75rem" }}>
      <div style={{ display: "flex", gap: "4px" }}>
        {PHASES_META.map((p, i) => (
          <div
            key={p.id}
            style={{
              flex: 1,
              height: "2px",
              borderRadius: "1px",
              background: i <= idx ? C.cobalt : C.border,
              transition: "background 400ms ease",
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Jewel Component ──────────────────────────────────────────────────────
function Jewel({
  text,
  label = "Jonathan's Jewel",
}: {
  text: React.ReactNode;
  label?: string;
}) {
  return (
    <div style={S.jewel}>
      <div style={S.jewelLabel}>{label}</div>
      <p style={S.jewelText}>{text}</p>
    </div>
  );
}

function MethodDebrief() {
  const rows = [
    {
      title: "Random and clinical words",
      body: "The strange prompts are there to make the task noisy on purpose. The clinical terms are included because they live close to your training identity, while the outrageous words create a low-stakes baseline for comparison.",
    },
    {
      title: "Color calibration and Stroop-like sprint",
      body: "A classic Stroop task creates interference when one automatic process competes with another. The first color section asks you to select the font color, not the word, so the readout has a cleaner interference baseline. The later sprint is not diagnostic; it uses speed, distraction, occasional button inversion, and forced choice to reduce over-editing and show where hesitation or ease appears.",
    },
    {
      title: "Milliseconds and conflict cost",
      body: "The timing is browser-measured in milliseconds. The useful signal is relative: which categories slowed down compared with neutral prompts, which option-coded words carried more drag, and whether fatigue changed the pattern late in the sprint.",
    },
    {
      title: "Visualization and recall",
      body: "The eyes-closed section gives your mind a chance to produce imagery before you organize it into arguments. The recall highlight is meant to show what language appeared naturally, not to score you.",
    },
    {
      title: "Dimensions, value sort, and contamination",
      body: "The career prompts and value sort compare fast responses with more explicit priorities. The contamination check names possible noise - prestige, fear, proving something, disappointing people - so those pressures are easier to separate from signal.",
    },
    {
      title: "The matrix and AI read",
      body: "The weighted matrix gives your rational brain a proper seat at the table. The AI read is there to synthesize patterns, contradictions, and decisive factors, but it should be treated as a reflection aid rather than a verdict.",
    },
  ];

  return (
    <div
      style={{
        background: "#FFFFFF",
        border: `1px solid ${C.border}`,
        borderRadius: "1rem",
        padding: "1.5rem",
        marginBottom: "1.5rem",
      }}
    >
      <h3
        style={{
          fontFamily: F.display,
          fontSize: "1rem",
          fontWeight: 600,
          color: C.text,
          marginBottom: "0.625rem",
        }}
      >
        What was included, and why
      </h3>
      <p style={{ ...S.muted, fontSize: "0.8rem", marginBottom: "1rem" }}>
        This is not trying to prove the right answer. It is trying to show where
        your attention, body, language, and reasoning converge or diverge.
      </p>
      {rows.map(row => (
        <div key={row.title} style={{ marginBottom: "0.85rem" }}>
          <div
            style={{
              fontFamily: F.body,
              fontWeight: 600,
              fontSize: "0.82rem",
              color: C.text,
              marginBottom: "0.2rem",
            }}
          >
            {row.title}
          </div>
          <p
            style={{
              fontFamily: F.body,
              fontSize: "0.8rem",
              color: C.textMuted,
              lineHeight: 1.65,
              margin: 0,
            }}
          >
            {row.body}
          </p>
        </div>
      ))}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────
type Phase =
  | "intro"
  | "calibration"
  | "stroop"
  | "between_stroop_viz"
  | "visualize"
  | "recall"
  | "between_viz_dim"
  | "dimensions"
  | "between_dim_sort"
  | "valuesort"
  | "contamination"
  | "confidence_before"
  | "energetic_residue"
  | "reflection"
  | "closing";

export default function Prelude() {
  const [, navigate] = useLocation();

  // ── Phase state ──
  const [phase, setPhase] = useState<Phase>("intro");

  // ── Confidence before ──
  const [confidenceBefore, setConfidenceBefore] = useState<number | null>(null);
  const [confidenceAfter, setConfidenceAfter] = useState<number | null>(null);

  // ── True Stroop calibration state ──
  const [calibrationTrials] = useState(() => buildCalibrationTrials());
  const [calibrationIndex, setCalibrationIndex] = useState(0);
  const [calibrationFlash, setCalibrationFlash] =
    useState<CalibrationColorKey | null>(null);
  const [calibrationResults, setCalibrationResults] = useState<
    CalibrationResult[]
  >([]);
  const calibrationStartRef = useRef<number>(0);
  const calibrationAutoRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const calibrationLockedRef = useRef(false);

  // ── Stroop state ──
  const [stroopTrials] = useState(() => buildStroopTrials());
  const [stroopIndex, setStroopIndex] = useState(0);
  const [showWord, setShowWord] = useState(true);
  const [flashChoice, setFlashChoice] = useState<"a" | "b" | null>(null);
  const [stroopResults, setStroopResults] = useState<StroopResult[]>([]);
  const trialStartRef = useRef<number>(0);
  const autoAdvanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Physiological interruption: button inversion at specific trial indices
  const [invertButtons, setInvertButtons] = useState(false);
  // "Choose neither" moment
  const [showNeither, setShowNeither] = useState(false);
  const neitherTrialIdx = useRef(Math.floor(stroopTrials.length * 0.55));

  // ── Visualization state ──
  const [vizCountdown, setVizCountdown] = useState(VISUALIZE_DURATION);
  const vizDeadlineRef = useRef<number | null>(null);

  // ── Recall state ──
  const [recallText, setRecallText] = useState("");
  const [recallCountdown, setRecallCountdown] = useState(RECALL_DURATION);
  const recallDeadlineRef = useRef<number | null>(null);

  // ── Dimension state ──
  const [dimIndex, setDimIndex] = useState(0);
  const [dimShowWord, setDimShowWord] = useState(true);
  const [dimFlash, setDimFlash] = useState<"a" | "b" | null>(null);
  const [dimResults, setDimResults] = useState<
    Array<{ label: string; choice: "a" | "b" | null }>
  >([]);
  const dimAutoRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Value sort state ──
  const [sortItems, setSortItems] = useState<string[]>([]);
  const [sortPairs, setSortPairs] = useState<[string, string][]>([]);
  const [sortPairIndex, setSortPairIndex] = useState(0);
  const [sortWins, setSortWins] = useState<Record<string, number>>({});
  const [sortFlash, setSortFlash] = useState<0 | 1 | null>(null);
  const [rankedValues, setRankedValues] = useState<
    Array<{ label: string; wins: number }>
  >([]);
  const sortLockedRef = useRef(false);
  const sortTransitionRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Contamination state ──
  const [selectedContaminants, setSelectedContaminants] = useState<string[]>(
    []
  );

  // ── Reflection state ──
  const [truthfulness, setTruthfulness] = useState(7);
  const [surpriseText, setSurpriseText] = useState("");

  // ── Energetic residue countdown ──
  const [residueCountdown, setResidueCountdown] = useState(RESIDUE_DURATION);
  const [residueDone, setResidueDone] = useState(false);
  const residueDeadlineRef = useRef<number | null>(null);

  // ── Derived signals ──
  const calibrationNeutralLatency = averageLatency(
    calibrationResults.filter(r => r.kind === "neutral" && r.selected !== null)
  );
  const calibrationCongruentLatency = averageLatency(
    calibrationResults.filter(
      r => r.kind === "congruent" && r.selected !== null
    )
  );
  const calibrationIncongruentLatency = averageLatency(
    calibrationResults.filter(
      r => r.kind === "incongruent" && r.selected !== null
    )
  );
  const calibrationCareerLatency = averageLatency(
    calibrationResults.filter(r => r.kind === "career" && r.selected !== null)
  );
  const calibrationWvuLatency = averageLatency(
    calibrationResults.filter(
      r => r.optionAssociation === "a" && r.selected !== null
    )
  );
  const calibrationCheyenneLatency = averageLatency(
    calibrationResults.filter(
      r => r.optionAssociation === "b" && r.selected !== null
    )
  );
  const calibrationInterference =
    calibrationIncongruentLatency !== null && calibrationNeutralLatency !== null
      ? calibrationIncongruentLatency - calibrationNeutralLatency
      : null;
  const calibrationAccuracy =
    calibrationResults.length > 0
      ? Math.round(
          (calibrationResults.filter(r => r.correctResponse).length /
            calibrationResults.length) *
            100
        )
      : null;
  const calibrationTimeouts = calibrationResults.filter(r => r.timedOut).length;

  const stroopWinner = (() => {
    const emotional = stroopResults.filter(r => r.type === "emotional");
    const aCount = emotional.filter(r => r.choice === "a").length;
    const bCount = emotional.filter(r => r.choice === "b").length;
    if (aCount > bCount) return "a";
    if (bCount > aCount) return "b";
    return "tie";
  })();

  const dimWinner = (() => {
    const aCount = dimResults.filter(r => r.choice === "a").length;
    const bCount = dimResults.filter(r => r.choice === "b").length;
    if (aCount > bCount) return "a";
    if (bCount > aCount) return "b";
    return "tie";
  })();

  const fastestEmotional = stroopResults
    .filter(r => r.type === "emotional" && r.latency > 0 && r.latency < 2400)
    .sort((a, b) => a.latency - b.latency)
    .slice(0, 3);

  const hesitations = stroopResults.filter(r => r.choice === null).length;
  const neutralLatency = averageLatency(
    stroopResults.filter(
      r => r.semanticCategory === "outrageous" && r.choice !== null
    )
  );
  const clinicalLatency = averageLatency(
    stroopResults.filter(
      r => r.semanticCategory === "clinical" && r.choice !== null
    )
  );
  const lifestyleLatency = averageLatency(
    stroopResults.filter(
      r => r.semanticCategory === "lifestyle" && r.choice !== null
    )
  );
  const identityLatency = averageLatency(
    stroopResults.filter(
      r => r.semanticCategory === "identity" && r.choice !== null
    )
  );
  const affectiveLatency = averageLatency(
    stroopResults.filter(
      r => r.semanticCategory === "affective" && r.choice !== null
    )
  );
  const wvuAssociatedLatency = averageLatency(
    stroopResults.filter(r => r.optionAssociation === "a" && r.choice !== null)
  );
  const cheyenneAssociatedLatency = averageLatency(
    stroopResults.filter(r => r.optionAssociation === "b" && r.choice !== null)
  );
  const loadedLatency = averageLatency(
    stroopResults.filter(
      r => r.semanticCategory !== "outrageous" && r.choice !== null
    )
  );
  const conflictCost =
    loadedLatency !== null && neutralLatency !== null
      ? loadedLatency - neutralLatency
      : null;
  const earlyLatency = averageLatency(
    stroopResults
      .slice(0, Math.ceil(stroopResults.length / 3))
      .filter(r => r.choice !== null)
  );
  const lateLatency = averageLatency(
    stroopResults
      .slice(Math.floor((stroopResults.length * 2) / 3))
      .filter(r => r.choice !== null)
  );
  const lateStageDrift =
    lateLatency !== null && earlyLatency !== null
      ? lateLatency - earlyLatency
      : null;
  const slowestStroop = stroopResults
    .filter(r => r.choice !== null && r.latency > 0 && r.latency < 10_000)
    .sort((a, b) => b.latency - a.latency)
    .slice(0, 5);
  const fastestStroop = stroopResults
    .filter(r => r.choice !== null && r.latency > 0 && r.latency < 10_000)
    .sort((a, b) => a.latency - b.latency)
    .slice(0, 5);

  // Recall keyword highlighting
  const highlightedRecall = (() => {
    if (!recallText) return "";
    let text = escapeHtml(recallText);
    const allKeywords = Array.from(
      new Set([...OPTIONS.a.keywords, ...OPTIONS.b.keywords])
    ).sort((a, b) => b.length - a.length);
    allKeywords.forEach(kw => {
      const re = new RegExp(`(${escapeRegExp(kw)})`, "gi");
      text = text.replace(
        re,
        `<mark style="background:rgba(40,96,232,0.14);border-radius:2px;padding:0 2px">$1</mark>`
      );
    });
    return text;
  })();

  const recallACount = OPTIONS.a.keywords.filter(kw =>
    recallText.toLowerCase().includes(kw)
  ).length;
  const recallBCount = OPTIONS.b.keywords.filter(kw =>
    recallText.toLowerCase().includes(kw)
  ).length;

  // Contradiction detection
  const contradiction =
    stroopWinner !== "tie" && dimWinner !== "tie" && stroopWinner !== dimWinner;

  const startCalibration = () => {
    setCalibrationIndex(0);
    setCalibrationResults([]);
    setCalibrationFlash(null);
    calibrationLockedRef.current = false;
    calibrationStartRef.current = nowMs();
    setPhase("calibration");
  };

  const startVisualization = () => {
    vizDeadlineRef.current = deadlineFromNow(VISUALIZE_DURATION);
    recallDeadlineRef.current = null;
    setVizCountdown(VISUALIZE_DURATION);
    setRecallCountdown(RECALL_DURATION);
    setPhase("visualize");
  };

  const startEnergeticResidue = () => {
    residueDeadlineRef.current = deadlineFromNow(RESIDUE_DURATION);
    setResidueCountdown(RESIDUE_DURATION);
    setResidueDone(false);
    setPhase("energetic_residue");
  };

  // ── True Stroop calibration auto-advance ──
  const advanceCalibration = useCallback(
    (selected: CalibrationColorKey | null) => {
      if (calibrationLockedRef.current) return;
      calibrationLockedRef.current = true;
      if (calibrationAutoRef.current) clearTimeout(calibrationAutoRef.current);

      const current = calibrationTrials[calibrationIndex];
      const startTime = calibrationStartRef.current || nowMs();
      const latency = Math.max(0, Math.round(nowMs() - startTime));

      setCalibrationFlash(selected);
      setCalibrationResults(prev => [
        ...prev,
        {
          ...current,
          selected,
          latency,
          correctResponse: selected === current.correct,
          trialIndex: calibrationIndex,
          timedOut: selected === null,
        },
      ]);

      setTimeout(() => {
        setCalibrationFlash(null);
        const next = calibrationIndex + 1;
        if (next >= calibrationTrials.length) {
          trialStartRef.current = nowMs();
          setPhase("stroop");
        } else {
          setCalibrationIndex(next);
          calibrationStartRef.current = nowMs();
          calibrationLockedRef.current = false;
        }
      }, 180);
    },
    [calibrationIndex, calibrationTrials]
  );

  useEffect(() => {
    if (phase !== "calibration") return;
    calibrationAutoRef.current = setTimeout(
      () => advanceCalibration(null),
      2200
    );
    return () => {
      if (calibrationAutoRef.current) clearTimeout(calibrationAutoRef.current);
    };
  }, [phase, calibrationIndex, advanceCalibration]);

  useEffect(() => {
    if (phase !== "calibration") return;
    const handler = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const selected = CALIBRATION_KEY_MAP[key];
      if (selected) advanceCalibration(selected);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [phase, advanceCalibration]);

  // ── Stroop auto-advance ──
  const advanceStroop = useCallback(
    (choice: "a" | "b" | null) => {
      if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
      const current = stroopTrials[stroopIndex];
      const startTime = trialStartRef.current || nowMs();
      const latency = Math.max(0, Math.round(nowMs() - startTime));

      // Physiological interruption: "choose neither" at ~55% through
      if (stroopIndex === neitherTrialIdx.current && !showNeither) {
        setShowNeither(true);
        setFlashChoice(null);
        return;
      }

      setFlashChoice(choice);
      setStroopResults(prev => [
        ...prev,
        {
          word: current.word,
          type: current.type,
          choice,
          latency,
          semanticCategory: classifyStroopWord(current.word, current.type),
          optionAssociation: getStroopAssociation(current.word),
          trialIndex: stroopIndex,
          timedOut: choice === null && !showNeither,
          interrupted: showNeither,
        },
      ]);

      setTimeout(() => {
        setFlashChoice(null);
        setShowWord(false);
        setTimeout(() => {
          const next = stroopIndex + 1;
          if (next >= stroopTrials.length) {
            setPhase("between_stroop_viz");
          } else {
            setStroopIndex(next);
            setShowWord(true);
            trialStartRef.current = nowMs();
            // Invert buttons randomly between 40–70% of trials
            const pct = next / stroopTrials.length;
            if (pct > 0.4 && pct < 0.7 && Math.random() < 0.25) {
              setInvertButtons(v => !v);
            }
          }
        }, 150);
      }, 180);
    },
    [stroopIndex, stroopTrials, showNeither]
  );

  // Auto-advance stroop after 2.5s
  useEffect(() => {
    if (phase !== "stroop") return;
    if (showNeither) return;
    autoAdvanceRef.current = setTimeout(() => advanceStroop(null), 2500);
    return () => {
      if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
    };
  }, [phase, stroopIndex, showNeither, advanceStroop]);

  // Keyboard support for stroop
  useEffect(() => {
    if (phase !== "stroop") return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        advanceStroop(invertButtons ? "b" : "a");
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        advanceStroop(invertButtons ? "a" : "b");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [phase, advanceStroop, invertButtons]);

  // Visualization countdown — deadline-based so it keeps moving through re-renders.
  useEffect(() => {
    if (phase !== "visualize") return;
    if (vizDeadlineRef.current === null) {
      vizDeadlineRef.current = deadlineFromNow(VISUALIZE_DURATION);
      setVizCountdown(VISUALIZE_DURATION);
    }

    let interval: ReturnType<typeof setInterval> | null = null;
    const tick = () => {
      const deadline = vizDeadlineRef.current;
      if (deadline === null) return;
      const remaining = secondsUntil(deadline);
      setVizCountdown(remaining);
      if (remaining <= 0) {
        if (interval) clearInterval(interval);
        vizDeadlineRef.current = null;
        recallDeadlineRef.current = deadlineFromNow(RECALL_DURATION);
        setRecallCountdown(RECALL_DURATION);
        playDing();
        setPhase("recall");
      }
    };

    tick();
    interval = setInterval(tick, 250);
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [phase]);

  // Recall countdown
  useEffect(() => {
    if (phase !== "recall") return;
    if (recallDeadlineRef.current === null) {
      recallDeadlineRef.current = deadlineFromNow(RECALL_DURATION);
      setRecallCountdown(RECALL_DURATION);
    }

    let interval: ReturnType<typeof setInterval> | null = null;
    const tick = () => {
      const deadline = recallDeadlineRef.current;
      if (deadline === null) return;
      const remaining = secondsUntil(deadline);
      setRecallCountdown(remaining);
      if (remaining <= 0) {
        if (interval) clearInterval(interval);
        recallDeadlineRef.current = null;
        setPhase("between_viz_dim");
      }
    };

    tick();
    interval = setInterval(tick, 250);
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [phase]);

  // Dimension auto-advance
  const advanceDim = useCallback(
    (choice: "a" | "b" | null) => {
      if (dimAutoRef.current) clearTimeout(dimAutoRef.current);
      const current = DIMENSIONS[dimIndex];
      setDimFlash(choice);
      setDimResults(prev => [...prev, { label: current.label, choice }]);
      setTimeout(() => {
        setDimFlash(null);
        setDimShowWord(false);
        setTimeout(() => {
          const next = dimIndex + 1;
          if (next >= DIMENSIONS.length) {
            setPhase("between_dim_sort");
          } else {
            setDimIndex(next);
            setDimShowWord(true);
          }
        }, 150);
      }, 200);
    },
    [dimIndex]
  );

  useEffect(() => {
    if (phase !== "dimensions") return;
    dimAutoRef.current = setTimeout(() => advanceDim(null), 2500);
    return () => {
      if (dimAutoRef.current) clearTimeout(dimAutoRef.current);
    };
  }, [phase, dimIndex, advanceDim]);

  useEffect(() => {
    if (phase !== "dimensions") return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A")
        advanceDim("a");
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D")
        advanceDim("b");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [phase, advanceDim]);

  // Build value sort from top dimension lean
  useEffect(() => {
    if (phase !== "between_dim_sort") return;
    if (sortTransitionRef.current) {
      clearTimeout(sortTransitionRef.current);
      sortTransitionRef.current = null;
    }
    sortLockedRef.current = false;
    const bLeaning = dimResults.filter(r => r.choice === "b").map(r => r.label);
    const aLeaning = dimResults.filter(r => r.choice === "a").map(r => r.label);
    // Take top 6 by lean strength (b-leaning first since that's usually the signal)
    const chosenItems = Array.from(new Set([...bLeaning, ...aLeaning])).slice(
      0,
      6
    );
    const items = chosenItems.length >= 2 ? chosenItems : DEFAULT_SORT_ITEMS;
    setSortItems(items);
    const pairs = buildSortPairs(items);
    setSortPairs(pairs);
    setSortPairIndex(0);
    setRankedValues([]);
    setSortFlash(null);
    const wins: Record<string, number> = {};
    items.forEach(i => {
      wins[i] = 0;
    });
    setSortWins(wins);
  }, [phase, dimResults]);

  // Advance value sort
  const advanceSort = useCallback(
    (idx: 0 | 1) => {
      if (sortLockedRef.current) return;
      const pair = sortPairs[sortPairIndex];
      if (!pair) return;
      sortLockedRef.current = true;
      const winner = pair[idx];
      const nextWins = { ...sortWins, [winner]: (sortWins[winner] || 0) + 1 };
      const next = sortPairIndex + 1;
      setSortFlash(idx);
      setSortWins(nextWins);
      if (sortTransitionRef.current) clearTimeout(sortTransitionRef.current);
      sortTransitionRef.current = setTimeout(() => {
        setSortFlash(null);
        sortTransitionRef.current = null;
        if (next >= sortPairs.length) {
          // Build ranked list
          const ranked = sortItems
            .map(label => ({ label, wins: nextWins[label] || 0 }))
            .sort((a, b) => b.wins - a.wins);
          setRankedValues(ranked);
          sortLockedRef.current = false;
          setPhase("contamination");
        } else {
          setSortPairIndex(next);
          sortLockedRef.current = false;
        }
      }, 200);
    },
    [sortPairs, sortPairIndex, sortItems, sortWins]
  );

  useEffect(() => {
    return () => {
      if (sortTransitionRef.current) clearTimeout(sortTransitionRef.current);
    };
  }, []);

  useEffect(() => {
    if (phase !== "valuesort") return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A")
        advanceSort(0);
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D")
        advanceSort(1);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [phase, advanceSort]);

  // Energetic residue countdown — play ding when done
  useEffect(() => {
    if (phase !== "energetic_residue" || residueDone) return;
    if (residueDeadlineRef.current === null) {
      residueDeadlineRef.current = deadlineFromNow(RESIDUE_DURATION);
      setResidueCountdown(RESIDUE_DURATION);
    }

    let interval: ReturnType<typeof setInterval> | null = null;
    const tick = () => {
      const deadline = residueDeadlineRef.current;
      if (deadline === null) return;
      const remaining = secondsUntil(deadline);
      setResidueCountdown(remaining);
      if (remaining <= 0) {
        if (interval) clearInterval(interval);
        residueDeadlineRef.current = null;
        playDing();
        setResidueDone(true);
      }
    };

    tick();
    interval = setInterval(tick, 250);
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [phase, residueDone]);

  // ── RENDER ─────────────────────────────────────────────────────────────

  // ── INTRO ──
  if (phase === "intro") {
    return (
      <div style={S.page}>
        <div
          style={{ ...S.card, textAlign: "center", maxWidth: "520px" }}
          className="animate-fade-up"
        >
          <div style={S.label}>The Prelude</div>
          <h1
            style={{
              ...S.h1,
              fontSize: "clamp(2rem, 6vw, 2.75rem)",
              marginBottom: "1.25rem",
            }}
          >
            Don't overthink this.
          </h1>
          <p style={{ ...S.body, fontSize: "1rem", marginBottom: "0.5rem" }}>
            Seriously.
          </p>
          <p style={{ ...S.body, marginBottom: "2rem" }}>
            The point is to respond before your brain begins explaining itself.
          </p>

          <div
            style={{
              background: "#FFFFFF",
              border: `1px solid ${C.border}`,
              borderRadius: "0.875rem",
              padding: "1rem 1.125rem",
              marginBottom: "2rem",
              textAlign: "left",
            }}
          >
            <p
              style={{
                fontFamily: F.body,
                fontSize: "0.9rem",
                color: C.text,
                margin: "0 0 0.625rem",
                lineHeight: 1.65,
                fontWeight: 500,
              }}
            >
              Hi Jan,
            </p>
            <p
              style={{
                fontFamily: F.body,
                fontSize: "0.86rem",
                color: C.textMuted,
                margin: 0,
                lineHeight: 1.7,
              }}
            >
              This is meant to help with a very specific kind of decision: two
              real options, both good enough to defend, and neither one cleanly
              letting go. It puts your rational analysis next to the fast,
              embodied, harder-to-edit signals that show up when you stop trying
              to make the answer sound respectable. I'm looking forward to
              hearing what the results read, and what your thoughts are on the
              data collected as you work through this.
            </p>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.625rem",
              marginBottom: "2rem",
              textAlign: "left",
            }}
          >
            {[
              {
                n: "1",
                t: "Color Calibration",
                d: "font color only · ignore the word",
              },
              {
                n: "2",
                t: "Extended Sprint",
                d: "~2 min · respond fast · no thinking",
              },
              {
                n: "3",
                t: "Eyes Closed",
                d: "30 seconds · let something appear",
              },
              { n: "4", t: "Career Dimensions", d: "12 prompts · same rules" },
              { n: "5", t: "Value Sort", d: "pairs · which matters more?" },
              { n: "6", t: "Reflection", d: "patterns, not conclusions" },
            ].map(item => (
              <div
                key={item.n}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.875rem",
                }}
              >
                <div
                  style={{
                    width: "26px",
                    height: "26px",
                    borderRadius: "50%",
                    background: C.cobaltDim,
                    border: `1px solid ${C.cobaltBorder}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      fontFamily: F.mono,
                      fontSize: "0.65rem",
                      color: C.cobaltDark,
                      fontWeight: 600,
                    }}
                  >
                    {item.n}
                  </span>
                </div>
                <div>
                  <span
                    style={{
                      fontFamily: F.body,
                      fontWeight: 500,
                      fontSize: "0.88rem",
                      color: C.text,
                    }}
                  >
                    {item.t}
                  </span>
                  <span
                    style={{
                      fontFamily: F.body,
                      fontSize: "0.82rem",
                      color: C.textDim,
                    }}
                  >
                    {" "}
                    — {item.d}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              background: C.peach,
              border: `1px solid ${C.accentBorder}`,
              borderRadius: "0.625rem",
              padding: "0.875rem 1rem",
              marginBottom: "2rem",
              textAlign: "left",
            }}
          >
            <p
              style={{
                fontFamily: F.body,
                fontSize: "0.82rem",
                color: C.textMuted,
                margin: 0,
                lineHeight: 1.6,
              }}
            >
              <strong style={{ color: C.text }}>
                No scores are shown until the very end.
              </strong>{" "}
              Do the full reflection after this, then come back to see whether
              your fast brain and slow brain agree.
            </p>
          </div>

          <AIMicroPrompt
            location="prelude_intro"
            title="Claude micro-prompt"
            buttonLabel="Prime a neutral question"
            context={{
              phase: "Before starting the Prelude",
              focus:
                "Entering a two-offer decision without rehearsing a defensible answer",
              currentQuestion:
                "How can Jan-Lukas begin without steering himself toward either offer?",
            }}
            style={{ marginBottom: "1.25rem", textAlign: "left" }}
          />

          <Jewel
            text={
              <>
                "Remember why you show up. It's easy to focus on the{" "}
                <em>what</em> — the title, the salary, the schedule. But before
                you begin, ask yourself:{" "}
                <strong>why are you showing up?</strong> Not for the paycheck.
                The answer to that question is the only compass that doesn't
                break."
              </>
            }
          />

          <div style={{ marginBottom: "1.25rem" }}>
            <p
              style={{
                fontFamily: F.body,
                fontSize: "0.85rem",
                color: C.textMuted,
                marginBottom: "0.75rem",
              }}
            >
              Before you begin — how certain do you feel about your decision
              right now?
            </p>
            <div
              style={{
                display: "flex",
                gap: "0.375rem",
                justifyContent: "center",
                flexWrap: "wrap",
              }}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                <button
                  key={n}
                  onClick={() => setConfidenceBefore(n)}
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "50%",
                    border: `1px solid ${confidenceBefore === n ? C.cobalt : C.cobaltBorder}`,
                    background:
                      confidenceBefore === n ? C.cobalt : "transparent",
                    color: confidenceBefore === n ? "#FFFFFF" : C.cobaltDark,
                    fontFamily: F.mono,
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    transition: "all 160ms ease",
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
            <p
              style={{
                fontFamily: F.mono,
                fontSize: "0.62rem",
                color: C.textDim,
                textAlign: "center",
                marginTop: "0.375rem",
              }}
            >
              1 = no idea · 10 = completely certain
            </p>
          </div>

          <button
            style={S.btn}
            onClick={startCalibration}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.transform = "scale(1.02)";
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.transform = "scale(1)";
            }}
            onMouseDown={e => {
              (e.currentTarget as HTMLElement).style.transform = "scale(0.97)";
            }}
            onMouseUp={e => {
              (e.currentTarget as HTMLElement).style.transform = "scale(1.02)";
            }}
          >
            Begin →
          </button>
        </div>
      </div>
    );
  }

  // ── TRUE STROOP COLOR CALIBRATION ──
  if (phase === "calibration") {
    const current = calibrationTrials[calibrationIndex];
    const progress = (calibrationIndex / calibrationTrials.length) * 100;
    const textColor = CALIBRATION_COLORS[current.ink].value;
    const wordBackdrop = current.ink === "cream" ? C.text : "#FFFFFF";

    return (
      <div style={{ ...S.page, gap: "1.25rem" }}>
        <PhaseBar current="calibration" />
        <div style={{ width: "100%", maxWidth: "580px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "0.4rem",
            }}
          >
            <span
              style={{
                fontFamily: F.mono,
                fontSize: "0.65rem",
                color: C.textDim,
              }}
            >
              {calibrationIndex + 1} / {calibrationTrials.length}
            </span>
            <span
              style={{
                fontFamily: F.mono,
                fontSize: "0.65rem",
                color: C.cobaltDark,
              }}
            >
              Font color only
            </span>
          </div>
          <div
            style={{
              height: "2px",
              background: C.border,
              borderRadius: "1px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${progress}%`,
                background: C.cobalt,
                borderRadius: "1px",
                transition: "width 200ms ease",
              }}
            />
          </div>
        </div>

        <div style={{ width: "100%", maxWidth: "580px", textAlign: "center" }}>
          <p
            style={{
              fontFamily: F.mono,
              fontSize: "0.7rem",
              letterSpacing: "0.08em",
              textTransform: "uppercase" as const,
              color: C.textDim,
              marginBottom: "1rem",
            }}
          >
            Select the font color, not the word.
          </p>
          <div
            style={{
              minHeight: "132px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: wordBackdrop,
              border: `1px solid ${C.border}`,
              borderRadius: "0.875rem",
              padding: "1rem",
              boxSizing: "border-box" as const,
            }}
          >
            <div
              key={calibrationIndex}
              className="animate-fade-up"
              style={{
                fontFamily: F.display,
                fontSize: "clamp(2rem, 8vw, 3.5rem)",
                fontWeight: 700,
                color: textColor,
                textAlign: "center",
                lineHeight: 1.05,
              }}
            >
              {current.word}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(68px, 1fr))",
            gap: "0.625rem",
            width: "100%",
            maxWidth: "580px",
          }}
        >
          {CALIBRATION_COLOR_KEYS.map((key, index) => {
            const color = CALIBRATION_COLORS[key];
            const selected = calibrationFlash === key;
            const selectedText = key === "cream" ? C.text : "#FFFFFF";
            return (
              <button
                key={key}
                onClick={() => advanceCalibration(key)}
                style={{
                  minHeight: "58px",
                  borderRadius: "0.75rem",
                  border: `1.5px solid ${selected ? color.value : C.border}`,
                  background: selected ? color.value : "#FFFFFF",
                  color: selected ? selectedText : C.textMuted,
                  fontFamily: F.body,
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 150ms ease",
                  transform: selected ? "scale(0.97)" : "scale(1)",
                  display: "flex",
                  flexDirection: "column" as const,
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.3rem",
                }}
              >
                <span
                  style={{
                    width: "16px",
                    height: "16px",
                    borderRadius: "50%",
                    background: color.value,
                    border: `1px solid ${key === "cream" ? "rgba(26,26,26,0.18)" : "transparent"}`,
                  }}
                />
                <span>{color.label}</span>
                <span
                  style={{
                    fontFamily: F.mono,
                    fontSize: "0.55rem",
                    opacity: 0.55,
                  }}
                >
                  {index + 1}
                </span>
              </button>
            );
          })}
        </div>
        <p
          style={{
            fontFamily: F.mono,
            fontSize: "0.62rem",
            color: C.textDim,
            textAlign: "center",
            margin: 0,
          }}
        >
          Keyboard: 1/O Orange · 2/T Teal · 3/C Cream · 4/I Ink
        </p>
      </div>
    );
  }

  // ── STROOP SPRINT ──
  if (phase === "stroop") {
    const current = stroopTrials[stroopIndex];
    const progress = (stroopIndex / stroopTrials.length) * 100;

    // "Choose neither" interruption
    if (showNeither) {
      return (
        <div style={{ ...S.page, gap: "1.5rem" }}>
          <div
            style={{
              width: "100%",
              maxWidth: "580px",
              height: "2px",
              background: C.border,
              borderRadius: "1px",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${progress}%`,
                background: C.cobalt,
                borderRadius: "1px",
                transition: "width 200ms ease",
              }}
            />
          </div>
          <div
            style={{ textAlign: "center", maxWidth: "400px" }}
            className="animate-fade-up"
          >
            <p
              style={{
                fontFamily: F.display,
                fontStyle: "italic",
                fontSize: "clamp(1.1rem, 4vw, 1.4rem)",
                color: C.textMuted,
                marginBottom: "1.5rem",
                lineHeight: 1.6,
              }}
            >
              Neither.
            </p>
            <p style={{ ...S.muted, marginBottom: "2rem" }}>
              Sometimes neither option is the right frame.
            </p>
            <button
              style={S.btn}
              onClick={() => {
                setShowNeither(false);
                advanceStroop(null);
              }}
            >
              Continue →
            </button>
          </div>
        </div>
      );
    }

    const optA = invertButtons ? "b" : "a";
    const optB = invertButtons ? "a" : "b";

    return (
      <div style={{ ...S.page, gap: "1.25rem" }}>
        <PhaseBar current="stroop" />
        <div style={{ width: "100%", maxWidth: "580px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "0.4rem",
            }}
          >
            <span
              style={{
                fontFamily: F.mono,
                fontSize: "0.65rem",
                color: C.textDim,
              }}
            >
              {stroopIndex + 1} / {stroopTrials.length}
            </span>
            <span
              style={{
                fontFamily: F.mono,
                fontSize: "0.65rem",
                color: current.type === "emotional" ? C.cobaltDark : C.textDim,
              }}
            >
              {current.type === "emotional" ? "●" : "○"}
            </span>
          </div>
          <div
            style={{
              height: "2px",
              background: C.border,
              borderRadius: "1px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${progress}%`,
                background: C.cobalt,
                borderRadius: "1px",
                transition: "width 200ms ease",
              }}
            />
          </div>
        </div>

        <div
          style={{
            minHeight: "100px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {showWord && (
            <div
              key={stroopIndex}
              className="animate-fade-up"
              style={{
                fontFamily: F.display,
                fontSize: "clamp(1.75rem, 7vw, 3rem)",
                fontWeight: current.type === "emotional" ? 600 : 400,
                color: current.type === "emotional" ? C.text : C.textMuted,
                textAlign: "center",
                letterSpacing: "-0.01em",
                lineHeight: 1.2,
              }}
            >
              {current.word}
            </div>
          )}
        </div>

        <div
          className="option-btn-row"
          style={{
            display: "flex",
            gap: "0.875rem",
            width: "100%",
            maxWidth: "580px",
          }}
        >
          {([optA, optB] as const).map((opt, i) => (
            <button
              key={opt}
              onClick={() => advanceStroop(opt)}
              style={{
                flex: 1,
                padding: "1.1rem 0.875rem",
                borderRadius: "0.75rem",
                border: `1.5px solid ${flashChoice === opt ? OPTIONS[opt].color : C.border}`,
                background:
                  flashChoice === opt ? OPTIONS[opt].colorDim : "transparent",
                color: flashChoice === opt ? OPTIONS[opt].color : C.textMuted,
                fontFamily: F.body,
                fontWeight: 500,
                fontSize: "0.88rem",
                cursor: "pointer",
                transition: "all 150ms ease",
                transform: flashChoice === opt ? "scale(0.97)" : "scale(1)",
                textAlign: "center" as const,
                minHeight: "52px",
              }}
            >
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: "0.55rem",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase" as const,
                  opacity: 0.4,
                  marginBottom: "0.25rem",
                }}
              >
                {i === 0 ? "← A" : "B →"}
              </div>
              {OPTIONS[opt].label}
            </button>
          ))}
        </div>
        <p
          style={{
            fontFamily: F.mono,
            fontSize: "0.62rem",
            color: C.textDim,
            textAlign: "center",
          }}
        >
          Keyboard: ← / A &nbsp;·&nbsp; → / D
        </p>
      </div>
    );
  }

  // ── BETWEEN STROOP → VIZ ──
  if (phase === "between_stroop_viz") {
    return (
      <div style={S.page}>
        <div
          style={{ ...S.card, textAlign: "center" }}
          className="animate-fade-up"
        >
          <div
            style={{
              fontSize: "1.5rem",
              marginBottom: "1rem",
              color: C.cobalt,
            }}
          >
            ✓
          </div>
          <h2 style={S.h2}>Sprint complete.</h2>
          <p style={{ ...S.body, marginBottom: "2rem" }}>
            Now close your eyes for 30 seconds. Don't choose a job — just let an
            image appear. Notice what shows up without directing it.
          </p>
          <AIMicroPrompt
            location="prelude_transition"
            title="Claude micro-prompt"
            buttonLabel="Offer one neutral noticing cue"
            context={{
              phase: "After fast-response sprint, before visualization",
              focus:
                "Transitioning from rapid selections into imagery and recall",
              responseSummary: `Fast sprint recorded ${stroopResults.length} responses with ${hesitations} hesitations.`,
            }}
            style={{ marginBottom: "1.5rem", textAlign: "left" }}
          />
          <button
            style={S.btn}
            onClick={startVisualization}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.transform = "scale(1.02)";
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.transform = "scale(1)";
            }}
          >
            Start visualization →
          </button>
        </div>
      </div>
    );
  }

  // ── VISUALIZATION ──
  if (phase === "visualize") {
    const pct = (vizCountdown / VISUALIZE_DURATION) * 100;
    return (
      <div style={S.page}>
        <div
          style={{ ...S.card, textAlign: "center" }}
          className="animate-fade-up"
        >
          <p
            style={{
              fontFamily: F.display,
              fontStyle: "italic",
              fontSize: "clamp(1rem, 3.5vw, 1.2rem)",
              color: C.textMuted,
              lineHeight: 1.75,
              marginBottom: "2rem",
            }}
          >
            "You are six months into your new job.
            <br />
            Do not choose intentionally.
            <br />
            Allow the environment to appear."
          </p>
          <div
            style={{
              width: "88px",
              height: "88px",
              borderRadius: "50%",
              margin: "0 auto 1rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
            }}
          >
            <svg
              viewBox="0 0 36 36"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                transform: "rotate(-90deg)",
              }}
            >
              <circle
                cx="18"
                cy="18"
                r="15.9"
                fill="none"
                stroke={C.border}
                strokeWidth="1.5"
              />
              <circle
                cx="18"
                cy="18"
                r="15.9"
                fill="none"
                stroke={C.cobalt}
                strokeWidth="1.5"
                strokeDasharray={`${pct} 100`}
                strokeLinecap="round"
                style={{ transition: "stroke-dasharray 1s linear" }}
              />
            </svg>
            <span
              style={{
                fontFamily: F.mono,
                fontSize: "1.35rem",
                color: C.cobaltDark,
              }}
            >
              {vizCountdown}
            </span>
          </div>
          <p style={{ ...S.muted }}>
            Close your eyes. The timer will continue.
          </p>
        </div>
      </div>
    );
  }

  // ── RECALL ──
  if (phase === "recall") {
    return (
      <div style={S.page}>
        <div style={S.card} className="animate-fade-up">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "0.875rem",
            }}
          >
            <h2 style={{ ...S.h2, margin: 0 }}>What appeared?</h2>
            <span
              style={{
                fontFamily: F.mono,
                fontSize: "1rem",
                color: recallCountdown < 15 ? "#C94E28" : C.accent,
              }}
            >
              {recallCountdown}s
            </span>
          </div>
          <p style={{ ...S.body, marginBottom: "1rem" }}>
            Write quickly. Do not edit.
          </p>
          <textarea
            autoFocus
            value={recallText}
            onChange={e => setRecallText(e.target.value)}
            placeholder="I saw..."
            style={{
              width: "100%",
              minHeight: "140px",
              background: C.cream,
              border: `1px solid ${C.border}`,
              borderRadius: "0.5rem",
              padding: "0.875rem",
              color: C.text,
              fontFamily: F.body,
              fontSize: "0.95rem",
              lineHeight: 1.65,
              resize: "vertical",
              outline: "none",
              boxSizing: "border-box" as const,
            }}
          />
          <div style={{ textAlign: "right", marginTop: "1rem" }}>
            <button
              style={{
                ...S.btn,
                padding: "0.625rem 1.25rem",
                fontSize: "0.88rem",
              }}
              onClick={() => {
                recallDeadlineRef.current = null;
                setPhase("between_viz_dim");
              }}
            >
              Done →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── BETWEEN VIZ → DIMENSIONS ──
  if (phase === "between_viz_dim") {
    return (
      <div style={S.page}>
        <div style={S.card} className="animate-fade-up">
          <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
            <div style={S.label}>Phase 4</div>
            <h2 style={S.h2}>Career Dimensions</h2>
            <p style={{ ...S.body, marginBottom: 0 }}>
              12 specific career factors. Same rules — tap as fast as you can.
              No deliberating.
            </p>
          </div>
          <AIMicroPrompt
            location="prelude_transition"
            title="Claude micro-prompt"
            buttonLabel="Generate a non-leading bridge"
            context={{
              phase: "After visualization recall, before career dimensions",
              focus:
                "Moving from imagery and recall into concrete career factors",
              responseSummary: recallText
                ? `Recall text contained ${recallACount} WVU-coded references and ${recallBCount} Cheyenne-coded references.`
                : "Recall was blank or skipped.",
            }}
            style={{ marginBottom: "1.25rem" }}
          />
          <Jewel
            text={
              <>
                "We often speak to the <em>what</em>. If we're lucky, we get to
                the <em>how</em>. But we remain fearful of the <em>why</em>. If
                you can answer <strong>why</strong> — the how and the what
                always fall into line."
              </>
            }
          />
          <div style={{ textAlign: "center" }}>
            <button
              style={S.btn}
              onClick={() => setPhase("dimensions")}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.transform =
                  "scale(1.02)";
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.transform = "scale(1)";
              }}
            >
              Begin Dimensions →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── DIMENSIONS ──
  if (phase === "dimensions") {
    const current = DIMENSIONS[dimIndex];
    const progress = (dimIndex / DIMENSIONS.length) * 100;
    return (
      <div style={{ ...S.page, gap: "1.25rem" }}>
        <PhaseBar current="dimensions" />
        <div style={{ width: "100%", maxWidth: "580px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "0.4rem",
            }}
          >
            <span
              style={{
                fontFamily: F.mono,
                fontSize: "0.65rem",
                color: C.textDim,
              }}
            >
              {dimIndex + 1} / {DIMENSIONS.length}
            </span>
            <span
              style={{
                fontFamily: F.mono,
                fontSize: "0.65rem",
                color: C.textDim,
              }}
            >
              Career Dimensions
            </span>
          </div>
          <div
            style={{
              height: "2px",
              background: C.border,
              borderRadius: "1px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${progress}%`,
                background: C.cobalt,
                borderRadius: "1px",
                transition: "width 200ms ease",
              }}
            />
          </div>
        </div>
        <div
          style={{
            width: "100%",
            maxWidth: "580px",
            textAlign: "center",
            minHeight: "100px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {dimShowWord && (
            <div key={dimIndex} className="animate-fade-up">
              <div
                style={{
                  fontFamily: F.display,
                  fontSize: "clamp(1.5rem, 5vw, 2.25rem)",
                  fontWeight: 600,
                  color: C.text,
                  marginBottom: "0.5rem",
                }}
              >
                {current.label}
              </div>
              <p
                style={{
                  fontFamily: F.body,
                  fontSize: "0.85rem",
                  color: C.textMuted,
                  lineHeight: 1.5,
                  maxWidth: "380px",
                }}
              >
                {current.prompt}
              </p>
            </div>
          )}
        </div>
        <div
          className="option-btn-row"
          style={{
            display: "flex",
            gap: "0.875rem",
            width: "100%",
            maxWidth: "580px",
          }}
        >
          {(["a", "b"] as const).map(opt => (
            <button
              key={opt}
              onClick={() => advanceDim(opt)}
              style={{
                flex: 1,
                padding: "1.1rem 0.875rem",
                borderRadius: "0.75rem",
                border: `1.5px solid ${dimFlash === opt ? OPTIONS[opt].color : C.border}`,
                background:
                  dimFlash === opt ? OPTIONS[opt].colorDim : "transparent",
                color: dimFlash === opt ? OPTIONS[opt].color : C.textMuted,
                fontFamily: F.body,
                fontWeight: 500,
                fontSize: "0.85rem",
                cursor: "pointer",
                transition: "all 150ms ease",
                transform: dimFlash === opt ? "scale(0.97)" : "scale(1)",
                textAlign: "center" as const,
                minHeight: "52px",
              }}
            >
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: "0.55rem",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase" as const,
                  opacity: 0.4,
                  marginBottom: "0.25rem",
                }}
              >
                {opt === "a" ? "← A" : "B →"}
              </div>
              <div>{opt === "a" ? current.aLabel : current.bLabel}</div>
            </button>
          ))}
        </div>
        <p
          style={{
            fontFamily: F.mono,
            fontSize: "0.62rem",
            color: C.textDim,
            textAlign: "center",
          }}
        >
          Keyboard: ← / A &nbsp;·&nbsp; → / D
        </p>
      </div>
    );
  }

  // ── BETWEEN DIM → SORT ──
  if (phase === "between_dim_sort") {
    return (
      <div style={S.page}>
        <div
          style={{ ...S.card, textAlign: "center" }}
          className="animate-fade-up"
        >
          <div style={S.label}>Phase 5</div>
          <h2 style={S.h2}>Value Sort</h2>
          <p style={{ ...S.body, marginBottom: "1.5rem" }}>
            Your top priorities from Phase 3 have been identified. You'll see
            them in pairs — choose which matters more. No context, just the
            choice.
          </p>
          <p style={{ ...S.muted, marginBottom: "1.5rem" }}>
            There are no right answers. The ranking that emerges is built
            entirely from your choices.
          </p>
          <Jewel
            label="Jonathan's Jewel — Capacity vs. Image"
            text={
              <>
                "Do not build a life that photographs well but leaves you
                emotionally exhausted to maintain it. A meaningful life has to
                match your actual human capacity — not just your ambition."
              </>
            }
          />
          <button
            style={S.btn}
            onClick={() => setPhase("valuesort")}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.transform = "scale(1.02)";
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.transform = "scale(1)";
            }}
          >
            Begin Value Sort →
          </button>
        </div>
      </div>
    );
  }

  // ── VALUE SORT ──
  if (phase === "valuesort") {
    if (sortPairs.length === 0) {
      return (
        <div style={S.page}>
          <div
            style={{ ...S.card, textAlign: "center" }}
            className="animate-fade-up"
          >
            <h2 style={S.h2}>Value Sort skipped.</h2>
            <p style={{ ...S.body, marginBottom: "1.5rem" }}>
              There were not enough distinct choices to build a pairwise
              ranking.
            </p>
            <button style={S.btn} onClick={() => setPhase("contamination")}>
              Continue →
            </button>
          </div>
        </div>
      );
    }
    const pair = sortPairs[sortPairIndex];
    const progress = (sortPairIndex / sortPairs.length) * 100;
    return (
      <div style={{ ...S.page, gap: "1.25rem" }}>
        <PhaseBar current="valuesort" />
        <div style={{ width: "100%", maxWidth: "580px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "0.4rem",
            }}
          >
            <span
              style={{
                fontFamily: F.mono,
                fontSize: "0.65rem",
                color: C.textDim,
              }}
            >
              {sortPairIndex + 1} / {sortPairs.length}
            </span>
            <span
              style={{
                fontFamily: F.mono,
                fontSize: "0.65rem",
                color: C.textDim,
              }}
            >
              Value Sort
            </span>
          </div>
          <div
            style={{
              height: "2px",
              background: C.border,
              borderRadius: "1px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${progress}%`,
                background: C.cobalt,
                borderRadius: "1px",
                transition: "width 200ms ease",
              }}
            />
          </div>
        </div>
        <p
          style={{
            fontFamily: F.display,
            fontStyle: "italic",
            fontSize: "0.95rem",
            color: C.textMuted,
            textAlign: "center",
          }}
        >
          Which matters more to you right now?
        </p>
        <div
          className="option-btn-row"
          style={{
            display: "flex",
            gap: "0.875rem",
            width: "100%",
            maxWidth: "580px",
          }}
        >
          {pair.map((item, idx) => (
            <button
              key={`${sortPairIndex}-${item}-${idx}`}
              onClick={() => advanceSort(idx as 0 | 1)}
              disabled={sortFlash !== null}
              style={{
                flex: 1,
                padding: "1.5rem 1rem",
                borderRadius: "0.875rem",
                border: `1.5px solid ${sortFlash === idx ? C.accent : C.border}`,
                background: sortFlash === idx ? C.accentDim : "transparent",
                color: sortFlash === idx ? C.accent : C.text,
                fontFamily: F.display,
                fontWeight: 600,
                fontSize: "clamp(0.85rem, 3vw, 1rem)",
                cursor: sortFlash !== null ? "wait" : "pointer",
                transition: "all 150ms ease",
                transform: sortFlash === idx ? "scale(0.97)" : "scale(1)",
                textAlign: "center" as const,
                lineHeight: 1.4,
                minHeight: "64px",
              }}
            >
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: "0.55rem",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase" as const,
                  opacity: 0.35,
                  marginBottom: "0.4rem",
                }}
              >
                {idx === 0 ? "← A" : "B →"}
              </div>
              {item}
            </button>
          ))}
        </div>
        <p
          style={{
            fontFamily: F.mono,
            fontSize: "0.62rem",
            color: C.textDim,
            textAlign: "center",
          }}
        >
          Keyboard: ← / A &nbsp;·&nbsp; → / D
        </p>
      </div>
    );
  }

  // ── CONTAMINATION AWARENESS ──
  if (phase === "contamination") {
    return (
      <div
        style={{
          ...S.page,
          justifyContent: "flex-start",
          padding: "2rem 1rem",
        }}
      >
        <div
          style={{ width: "100%", maxWidth: "580px" }}
          className="animate-fade-up"
        >
          <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
            <div style={S.label}>Before the reveal</div>
            <h2 style={S.h2}>What's been talking the loudest?</h2>
            <p style={{ ...S.body, marginBottom: 0 }}>
              These are possible sources of noise — not judgment. Select any
              that may have been influencing your thinking.
            </p>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap" as const,
              gap: "0.5rem",
              marginBottom: "2rem",
            }}
          >
            {CONTAMINANTS.map(c => {
              const selected = selectedContaminants.includes(c);
              return (
                <button
                  key={c}
                  onClick={() =>
                    setSelectedContaminants(prev =>
                      selected ? prev.filter(x => x !== c) : [...prev, c]
                    )
                  }
                  style={{
                    padding: "0.5rem 0.875rem",
                    borderRadius: "2rem",
                    border: `1px solid ${selected ? C.accent : C.border}`,
                    background: selected ? C.accentDim : "transparent",
                    color: selected ? C.accent : C.textMuted,
                    fontFamily: F.body,
                    fontSize: "0.82rem",
                    cursor: "pointer",
                    transition: "all 160ms ease",
                    minHeight: "36px",
                  }}
                >
                  {c}
                </button>
              );
            })}
          </div>
          {selectedContaminants.length > 0 && (
            <div
              style={{
                background: C.cream,
                borderRadius: "0.75rem",
                padding: "1rem 1.25rem",
                marginBottom: "1.5rem",
              }}
            >
              <p
                style={{
                  fontFamily: F.display,
                  fontStyle: "italic",
                  fontSize: "0.88rem",
                  color: C.textMuted,
                  margin: 0,
                  lineHeight: 1.65,
                }}
              >
                Naming these doesn't eliminate them. But it creates a small gap
                between the noise and the signal — and that gap is where clarity
                lives.
              </p>
            </div>
          )}
          <Jewel
            label="Jonathan's Jewel — The Slow Drift"
            text={
              <>
                "Most people don't ruin their lives through catastrophe. They
                drift. Quietly. Repeatedly. One compromise at a time. Pay
                attention to drift. The direction matters more than the speed."
              </>
            }
          />
          <div style={{ textAlign: "center" }}>
            <button
              style={S.btn}
              onClick={startEnergeticResidue}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.transform =
                  "scale(1.02)";
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.transform = "scale(1)";
              }}
            >
              Continue →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── ENERGETIC RESIDUE ──
  if (phase === "energetic_residue") {
    return (
      <div style={{ ...S.page, background: C.bg, padding: "2rem 1rem" }}>
        <div
          style={{ textAlign: "center", maxWidth: "400px" }}
          className="animate-fade-up"
        >
          <p
            style={{
              fontFamily: F.display,
              fontStyle: "italic",
              fontSize: "clamp(1.25rem, 4vw, 1.75rem)",
              color: C.textMuted,
              lineHeight: 1.7,
              marginBottom: "2rem",
            }}
          >
            Notice what remains.
          </p>
          {!residueDone ? (
            <>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: "2rem",
                  color: C.textDim,
                  marginBottom: "1rem",
                }}
              >
                {residueCountdown}
              </div>
              <p style={{ ...S.muted }}>No prompts. No buttons. Just this.</p>
            </>
          ) : (
            <button
              style={S.btn}
              onClick={() => setPhase("reflection")}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.transform =
                  "scale(1.02)";
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.transform = "scale(1)";
              }}
            >
              See the patterns →
            </button>
          )}
        </div>
      </div>
    );
  }

  // ── REFLECTION ──
  if (phase === "reflection") {
    // reflection wrapper uses explicit padding to avoid shorthand conflict
    const stroopWinnerSafe: "a" | "b" =
      stroopWinner === "tie" ? "a" : stroopWinner;
    const dimWinnerSafe: "a" | "b" = dimWinner === "tie" ? "a" : dimWinner;
    const agree = stroopWinnerSafe === dimWinnerSafe;

    const stroopEmotionalA = stroopResults.filter(
      r => r.type === "emotional" && r.choice === "a"
    ).length;
    const stroopEmotionalB = stroopResults.filter(
      r => r.type === "emotional" && r.choice === "b"
    ).length;
    const stroopAbsurdA = stroopResults.filter(
      r => r.type === "absurd" && r.choice === "a"
    ).length;
    const stroopAbsurdB = stroopResults.filter(
      r => r.type === "absurd" && r.choice === "b"
    ).length;
    const latencyRows = [
      {
        label: "Outrageous baseline",
        value: neutralLatency,
        delta: null,
        detail: "low-stakes absurd prompts",
      },
      {
        label: "Clinical language",
        value: clinicalLatency,
        delta: clinicalLatency,
        detail: describeLatencyDelta(clinicalLatency, neutralLatency),
      },
      {
        label: "Life-fit language",
        value: lifestyleLatency,
        delta: lifestyleLatency,
        detail: describeLatencyDelta(lifestyleLatency, neutralLatency),
      },
      {
        label: "Identity language",
        value: identityLatency,
        delta: identityLatency,
        detail: describeLatencyDelta(identityLatency, neutralLatency),
      },
      {
        label: "Affective drag",
        value: affectiveLatency,
        delta: affectiveLatency,
        detail: describeLatencyDelta(affectiveLatency, neutralLatency),
      },
    ];
    const optionLabel = (value: OptionKey | "tie") =>
      value === "tie" ? "Mixed / no clear lean" : OPTIONS[value].label;
    const recallWinner: OptionKey | "tie" =
      recallACount > recallBCount
        ? "a"
        : recallBCount > recallACount
          ? "b"
          : "tie";
    const recallSignal =
      recallWinner === "tie"
        ? recallACount + recallBCount > 0
          ? `Evenly split (${recallACount} / ${recallBCount})`
          : "No obvious keyword lean"
        : `${OPTIONS[recallWinner].label} (${recallWinner === "a" ? recallACount : recallBCount} references)`;
    const topValues = rankedValues.slice(0, 3).map(item => item.label);
    const topValueText =
      topValues.length > 0
        ? topValues.join(", ")
        : "Not enough value-sort data";
    const fastBrainLean = optionLabel(stroopWinner);
    const slowBrainLean = optionLabel(dimWinner);
    const calibrationDrag =
      calibrationInterference === null
        ? "Not enough calibration data"
        : `${calibrationInterference > 0 ? "+" : ""}${calibrationInterference}ms vs neutral`;
    const unresolvedTension = contradiction
      ? `The fast sprint leaned ${fastBrainLean}, while the career-dimension choices leaned ${slowBrainLean}. That disagreement is the part to discuss, not force flat.`
      : stroopWinner === "tie" || dimWinner === "tie"
        ? "At least one layer stayed mixed. That may mean both offers are legitimately defensible, or that the task did not create enough separation."
        : `The fast sprint and career-dimension choices both leaned ${fastBrainLean}. Treat that as convergence to examine, not permission to stop thinking.`;
    const timelineItems = [
      {
        label: "Opening certainty",
        value:
          confidenceBefore !== null ? `${confidenceBefore}/10` : "Not recorded",
        color: C.textDim,
      },
      {
        label: "Color calibration",
        value:
          calibrationInterference === null
            ? "Insufficient data"
            : `${calibrationInterference > 0 ? "+" : ""}${calibrationInterference}ms interference`,
        color: C.cobalt,
      },
      {
        label: "Fast sprint",
        value: fastBrainLean,
        color: stroopWinner === "tie" ? C.textDim : OPTIONS[stroopWinner].color,
      },
      {
        label: "Visualization recall",
        value: recallSignal,
        color: recallWinner === "tie" ? C.textDim : OPTIONS[recallWinner].color,
      },
      {
        label: "Career dimensions",
        value: slowBrainLean,
        color: dimWinner === "tie" ? C.textDim : OPTIONS[dimWinner].color,
      },
      {
        label: "Value sort",
        value: topValueText,
        color: C.blue,
      },
      {
        label: "Final certainty",
        value:
          confidenceAfter !== null
            ? `${confidenceAfter}/10`
            : "Choose below after reading",
        color: C.textDim,
      },
    ];
    const debriefPrompts = [
      "What surprised you?",
      "Which result do you trust least, and why?",
      "Which result are you trying to explain away?",
      "What would make this decision feel peaceful six months from now?",
      "What should Jonathan ask you again after you sleep on it?",
    ];

    return (
      <div
        style={{
          ...S.page,
          justifyContent: "flex-start",
          padding: "2rem 1rem",
        }}
      >
        <div
          style={{ width: "100%", maxWidth: "580px" }}
          className="animate-fade-up"
        >
          <div style={{ textAlign: "center", marginBottom: "2rem" }}>
            <div style={S.label}>The Prelude — Patterns</div>
            <h1 style={{ ...S.h1, marginBottom: "0.5rem" }}>What surfaced.</h1>
            <p
              style={{
                fontFamily: F.body,
                fontSize: "0.82rem",
                color: C.textDim,
                fontStyle: "italic",
              }}
            >
              This is not revealing objective truth. It is surfacing patterns,
              tensions, impulses, and emotional asymmetries that may otherwise
              remain hidden beneath analysis and performance.
            </p>
          </div>

          {/* Decision readout */}
          <div
            style={{
              background: "#FFFFFF",
              border: `1px solid ${C.border}`,
              borderRadius: "1rem",
              padding: "1.5rem",
              marginBottom: "1rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: "1rem",
                marginBottom: "1rem",
              }}
            >
              <div>
                <h3
                  style={{
                    fontFamily: F.display,
                    fontSize: "1.1rem",
                    fontWeight: 600,
                    color: C.text,
                    marginBottom: "0.375rem",
                  }}
                >
                  Decision readout
                </h3>
                <p style={{ ...S.muted, fontSize: "0.78rem" }}>
                  A compact read of the layers, not a verdict.
                </p>
              </div>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: "0.62rem",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase" as const,
                  color: C.cobaltDark,
                  paddingTop: "0.25rem",
                }}
              >
                Pattern map
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                gap: "0.625rem",
                marginBottom: "1rem",
              }}
            >
              {[
                { label: "Fast brain", value: fastBrainLean },
                { label: "Slow brain", value: slowBrainLean },
                { label: "Recall language", value: recallSignal },
                { label: "Top values", value: topValueText },
                {
                  label: "Latency drag",
                  value:
                    conflictCost === null
                      ? "Insufficient data"
                      : `${conflictCost > 0 ? "+" : ""}${conflictCost}ms`,
                },
                { label: "Calibration", value: calibrationDrag },
              ].map(row => (
                <div
                  key={row.label}
                  style={{
                    background: C.cream,
                    border: `1px solid ${C.border}`,
                    borderRadius: "0.625rem",
                    padding: "0.75rem",
                  }}
                >
                  <div
                    style={{
                      fontFamily: F.mono,
                      fontSize: "0.58rem",
                      letterSpacing: "0.08em",
                      textTransform: "uppercase" as const,
                      color: C.textDim,
                      marginBottom: "0.3rem",
                    }}
                  >
                    {row.label}
                  </div>
                  <div
                    style={{
                      fontFamily: F.body,
                      fontWeight: 600,
                      fontSize: "0.82rem",
                      color: C.text,
                      lineHeight: 1.4,
                    }}
                  >
                    {row.value}
                  </div>
                </div>
              ))}
            </div>
            <p
              style={{
                fontFamily: F.body,
                fontSize: "0.84rem",
                color: C.textMuted,
                lineHeight: 1.65,
                margin: 0,
              }}
            >
              <strong style={{ color: C.text }}>Unresolved tension:</strong>{" "}
              {unresolvedTension}
            </p>
          </div>

          <AIMicroPrompt
            location="prelude_results"
            title="Claude micro-prompt"
            buttonLabel="Ask for one neutral follow-up"
            context={{
              phase: "Prelude results",
              focus:
                "Helping Jan-Lukas reflect on the pattern map without treating it as a verdict",
              responseSummary: [
                `Fast brain: ${fastBrainLean}.`,
                `Slow brain: ${slowBrainLean}.`,
                `Recall: ${recallSignal}.`,
                `Top values: ${topValueText}.`,
                `Calibration interference: ${calibrationDrag}.`,
                `Unresolved tension: ${unresolvedTension}`,
              ].join(" "),
            }}
            style={{ marginBottom: "1rem" }}
          />

          {/* Timeline of drift */}
          <div
            style={{
              background: "#FFFFFF",
              border: `1px solid ${C.border}`,
              borderRadius: "1rem",
              padding: "1.5rem",
              marginBottom: "1rem",
            }}
          >
            <h3
              style={{
                fontFamily: F.display,
                fontSize: "1rem",
                fontWeight: 600,
                color: C.text,
                marginBottom: "0.875rem",
              }}
            >
              Timeline of drift
            </h3>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
              }}
            >
              {timelineItems.map((item, index) => (
                <div
                  key={item.label}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "24px minmax(0, 1fr)",
                    gap: "0.75rem",
                    alignItems: "start",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      minHeight: "38px",
                    }}
                  >
                    <span
                      style={{
                        width: "11px",
                        height: "11px",
                        borderRadius: "50%",
                        background: item.color,
                        border: `2px solid #FFFFFF`,
                        boxShadow: `0 0 0 1px ${C.border}`,
                      }}
                    />
                    {index < timelineItems.length - 1 && (
                      <span
                        style={{
                          width: "1px",
                          flex: 1,
                          minHeight: "24px",
                          background: C.border,
                          marginTop: "0.25rem",
                        }}
                      />
                    )}
                  </div>
                  <div>
                    <div
                      style={{
                        fontFamily: F.body,
                        fontWeight: 600,
                        fontSize: "0.83rem",
                        color: C.text,
                        marginBottom: "0.15rem",
                      }}
                    >
                      {item.label}
                    </div>
                    <div
                      style={{
                        fontFamily: F.body,
                        fontSize: "0.8rem",
                        color: C.textMuted,
                        lineHeight: 1.45,
                      }}
                    >
                      {item.value}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <AIMicroPrompt
            location="prelude_results"
            mode="narrative"
            title="Claude narrative — timeline"
            buttonLabel="Generate what this means"
            intro="Ask Claude for a neutral read of the drift timeline without treating the sequence as proof."
            context={{
              phase: "Prelude results: timeline of drift",
              focus:
                "Interpreting how confidence, calibration, fast responses, recall, dimensions, and value sort moved across the exercise",
              responseSummary: timelineItems
                .map(item => `${item.label}: ${item.value}`)
                .join(" | "),
            }}
            style={{ marginBottom: "1rem" }}
          />

          {/* Color calibration */}
          <div
            style={{
              background: "#FFFFFF",
              border: `1px solid ${C.border}`,
              borderRadius: "1rem",
              padding: "1.5rem",
              marginBottom: "1rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: "1rem",
                marginBottom: "1rem",
              }}
            >
              <div>
                <h3
                  style={{
                    fontFamily: F.display,
                    fontSize: "1rem",
                    fontWeight: 600,
                    color: C.text,
                    marginBottom: "0.375rem",
                  }}
                >
                  True Stroop calibration
                </h3>
                <p style={{ ...S.muted, fontSize: "0.78rem" }}>
                  He selected the ink color first, so the later job-coded sprint
                  has a cleaner baseline for interference.
                </p>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: "1.15rem",
                    color:
                      calibrationAccuracy !== null && calibrationAccuracy < 80
                        ? C.accent
                        : C.text,
                  }}
                >
                  {calibrationAccuracy === null
                    ? "—"
                    : `${calibrationAccuracy}%`}
                </div>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: "0.58rem",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase" as const,
                    color: C.textDim,
                  }}
                >
                  accuracy
                </div>
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
                gap: "0.625rem",
                marginBottom: "1rem",
              }}
            >
              {[
                {
                  label: "Neutral",
                  value: formatLatency(calibrationNeutralLatency),
                },
                {
                  label: "Congruent",
                  value: formatLatency(calibrationCongruentLatency),
                },
                {
                  label: "Incongruent",
                  value: formatLatency(calibrationIncongruentLatency),
                },
                { label: "Interference", value: calibrationDrag },
                {
                  label: "Career-coded",
                  value: formatLatency(calibrationCareerLatency),
                },
                { label: "Timeouts", value: String(calibrationTimeouts) },
              ].map(row => (
                <div
                  key={row.label}
                  style={{
                    background: C.cream,
                    border: `1px solid ${C.border}`,
                    borderRadius: "0.625rem",
                    padding: "0.75rem",
                  }}
                >
                  <div
                    style={{
                      fontFamily: F.body,
                      fontSize: "0.76rem",
                      color: C.textMuted,
                      marginBottom: "0.25rem",
                    }}
                  >
                    {row.label}
                  </div>
                  <div
                    style={{
                      fontFamily: F.mono,
                      fontSize: "0.92rem",
                      color: C.text,
                    }}
                  >
                    {row.value}
                  </div>
                </div>
              ))}
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                gap: "0.75rem",
              }}
            >
              <div
                style={{
                  background: OPTIONS.a.colorDim,
                  border: `1px solid ${OPTIONS.a.color}22`,
                  borderRadius: "0.625rem",
                  padding: "0.75rem",
                }}
              >
                <div
                  style={{
                    fontFamily: F.body,
                    fontSize: "0.78rem",
                    color: OPTIONS.a.color,
                    fontWeight: 600,
                    marginBottom: "0.25rem",
                  }}
                >
                  WVU-coded color words
                </div>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: "1rem",
                    color: C.text,
                  }}
                >
                  {formatLatency(calibrationWvuLatency)}
                </div>
              </div>
              <div
                style={{
                  background: OPTIONS.b.colorDim,
                  border: `1px solid ${OPTIONS.b.color}22`,
                  borderRadius: "0.625rem",
                  padding: "0.75rem",
                }}
              >
                <div
                  style={{
                    fontFamily: F.body,
                    fontSize: "0.78rem",
                    color: OPTIONS.b.color,
                    fontWeight: 600,
                    marginBottom: "0.25rem",
                  }}
                >
                  Cheyenne-coded color words
                </div>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: "1rem",
                    color: C.text,
                  }}
                >
                  {formatLatency(calibrationCheyenneLatency)}
                </div>
              </div>
            </div>
          </div>

          <AIMicroPrompt
            location="prelude_results"
            mode="narrative"
            title="Claude narrative — calibration"
            buttonLabel="Generate what this means"
            intro="Ask Claude for a concise explanation of the color calibration pattern and what it does, or does not, imply."
            context={{
              phase: "Prelude results: true Stroop calibration",
              focus:
                "Color-word interference baseline before job-coded prompts",
              responseSummary: [
                `Accuracy: ${calibrationAccuracy === null ? "not recorded" : `${calibrationAccuracy}%`}.`,
                `Neutral latency: ${formatLatency(calibrationNeutralLatency)}.`,
                `Congruent latency: ${formatLatency(calibrationCongruentLatency)}.`,
                `Incongruent latency: ${formatLatency(calibrationIncongruentLatency)}.`,
                `Interference: ${calibrationDrag}.`,
                `Career-coded latency: ${formatLatency(calibrationCareerLatency)}.`,
                `WVU-coded color words: ${formatLatency(calibrationWvuLatency)}.`,
                `Cheyenne-coded color words: ${formatLatency(calibrationCheyenneLatency)}.`,
                `Timeouts: ${calibrationTimeouts}.`,
              ].join(" "),
            }}
            style={{ marginBottom: "1rem" }}
          />

          {/* Fast-brain signal */}
          <div
            style={{
              background: "#FFFFFF",
              border: `1px solid ${C.border}`,
              borderRadius: "1rem",
              padding: "1.5rem",
              marginBottom: "1rem",
            }}
          >
            <h3
              style={{
                fontFamily: F.display,
                fontSize: "1rem",
                fontWeight: 600,
                color: C.text,
                marginBottom: "1rem",
              }}
            >
              Your fastest responses leaned toward…
            </h3>
            <div
              style={{ display: "flex", gap: "1rem", marginBottom: "0.875rem" }}
            >
              {(["a", "b"] as const).map(opt => {
                const eCount =
                  opt === "a" ? stroopEmotionalA : stroopEmotionalB;
                const total = stroopEmotionalA + stroopEmotionalB || 1;
                const pct = Math.round((eCount / total) * 100);
                return (
                  <div key={opt} style={{ flex: 1, textAlign: "center" }}>
                    <div
                      style={{
                        fontFamily: F.body,
                        fontWeight: 500,
                        fontSize: "0.82rem",
                        color: OPTIONS[opt].color,
                        marginBottom: "0.375rem",
                      }}
                    >
                      {OPTIONS[opt].label}
                    </div>
                    <div
                      style={{
                        height: "4px",
                        background: C.border,
                        borderRadius: "2px",
                        overflow: "hidden",
                        marginBottom: "0.25rem",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${pct}%`,
                          background: OPTIONS[opt].color,
                          borderRadius: "2px",
                        }}
                      />
                    </div>
                    <div
                      style={{
                        fontFamily: F.mono,
                        fontSize: "0.75rem",
                        color: C.textMuted,
                      }}
                    >
                      {pct}%
                    </div>
                  </div>
                );
              })}
            </div>
            {fastestEmotional.length > 0 && (
              <p style={{ ...S.muted, fontSize: "0.78rem" }}>
                Fastest emotional responses:{" "}
                {fastestEmotional
                  .map(r => `"${r.word}" (${r.latency}ms)`)
                  .join(", ")}
              </p>
            )}
            {hesitations > 0 && (
              <p
                style={{
                  ...S.muted,
                  fontSize: "0.78rem",
                  marginTop: "0.375rem",
                }}
              >
                Your hesitation increased during {hesitations} prompt
                {hesitations > 1 ? "s" : ""}.
              </p>
            )}
          </div>

          <AIMicroPrompt
            location="prelude_results"
            mode="narrative"
            title="Claude narrative — fastest responses"
            buttonLabel="Generate what this means"
            intro="Ask Claude for a neutral read of the fastest-response lean without making speed equal truth."
            context={{
              phase: "Prelude results: fastest responses",
              focus:
                "Interpreting which option the fastest emotional responses leaned toward",
              responseSummary: [
                `Fast brain lean: ${fastBrainLean}.`,
                `Emotional selections: WVU ${stroopEmotionalA}, Cheyenne ${stroopEmotionalB}.`,
                `Fastest emotional responses: ${fastestEmotional.length > 0 ? fastestEmotional.map(r => `${r.word} ${r.latency}ms`).join(", ") : "none recorded"}.`,
                `Hesitations/timeouts: ${hesitations}.`,
              ].join(" "),
            }}
            style={{ marginBottom: "1rem" }}
          />

          {/* Latency trace */}
          <div
            style={{
              background: "#FFFFFF",
              border: `1px solid ${C.border}`,
              borderRadius: "1rem",
              padding: "1.5rem",
              marginBottom: "1rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: "1rem",
                marginBottom: "1rem",
              }}
            >
              <div>
                <h3
                  style={{
                    fontFamily: F.display,
                    fontSize: "1rem",
                    fontWeight: 600,
                    color: C.text,
                    marginBottom: "0.375rem",
                  }}
                >
                  Stroop latency trace
                </h3>
                <p style={{ ...S.muted, fontSize: "0.78rem", margin: 0 }}>
                  Browser timing is shown in milliseconds. This is relative
                  signal, not a verdict.
                </p>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: "1.15rem",
                    color:
                      conflictCost !== null && conflictCost > 75
                        ? C.accent
                        : C.text,
                  }}
                >
                  {conflictCost === null
                    ? "—"
                    : `${conflictCost > 0 ? "+" : ""}${conflictCost}ms`}
                </div>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: "0.58rem",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase" as const,
                    color: C.textDim,
                  }}
                >
                  conflict cost
                </div>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))",
                gap: "0.625rem",
                marginBottom: "1rem",
              }}
            >
              {latencyRows.map(row => (
                <div
                  key={row.label}
                  style={{
                    background: C.cream,
                    border: `1px solid ${C.border}`,
                    borderRadius: "0.625rem",
                    padding: "0.75rem",
                  }}
                >
                  <div
                    style={{
                      fontFamily: F.body,
                      fontSize: "0.78rem",
                      color: C.textMuted,
                      marginBottom: "0.25rem",
                    }}
                  >
                    {row.label}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      gap: "0.4rem",
                      marginBottom: "0.25rem",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: F.mono,
                        fontSize: "1rem",
                        color: C.text,
                      }}
                    >
                      {formatLatency(row.value)}
                    </span>
                    {row.delta !== null && (
                      <span
                        style={{
                          fontFamily: F.mono,
                          fontSize: "0.68rem",
                          color: C.textDim,
                        }}
                      >
                        {formatDelta(row.delta, neutralLatency)}
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      fontFamily: F.body,
                      fontSize: "0.72rem",
                      color: C.textDim,
                    }}
                  >
                    {row.detail}
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                gap: "0.75rem",
                marginBottom: "1rem",
              }}
            >
              <div
                style={{
                  background: OPTIONS.a.colorDim,
                  border: `1px solid ${OPTIONS.a.color}22`,
                  borderRadius: "0.625rem",
                  padding: "0.75rem",
                }}
              >
                <div
                  style={{
                    fontFamily: F.body,
                    fontSize: "0.78rem",
                    color: OPTIONS.a.color,
                    fontWeight: 600,
                    marginBottom: "0.25rem",
                  }}
                >
                  WVU-coded material
                </div>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: "1rem",
                    color: C.text,
                  }}
                >
                  {formatLatency(wvuAssociatedLatency)}
                  <span
                    style={{
                      fontSize: "0.68rem",
                      color: C.textDim,
                      marginLeft: "0.4rem",
                    }}
                  >
                    {formatDelta(wvuAssociatedLatency, neutralLatency)}
                  </span>
                </div>
              </div>
              <div
                style={{
                  background: OPTIONS.b.colorDim,
                  border: `1px solid ${OPTIONS.b.color}22`,
                  borderRadius: "0.625rem",
                  padding: "0.75rem",
                }}
              >
                <div
                  style={{
                    fontFamily: F.body,
                    fontSize: "0.78rem",
                    color: OPTIONS.b.color,
                    fontWeight: 600,
                    marginBottom: "0.25rem",
                  }}
                >
                  Cheyenne-coded material
                </div>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: "1rem",
                    color: C.text,
                  }}
                >
                  {formatLatency(cheyenneAssociatedLatency)}
                  <span
                    style={{
                      fontSize: "0.68rem",
                      color: C.textDim,
                      marginLeft: "0.4rem",
                    }}
                  >
                    {formatDelta(cheyenneAssociatedLatency, neutralLatency)}
                  </span>
                </div>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: "1rem",
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: "0.62rem",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase" as const,
                    color: C.textDim,
                    marginBottom: "0.5rem",
                  }}
                >
                  Slowest selections
                </div>
                {slowestStroop.map(result => (
                  <div
                    key={`${result.trialIndex}-slow`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "0.75rem",
                      marginBottom: "0.35rem",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: F.body,
                        fontSize: "0.78rem",
                        color: C.textMuted,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {result.word}
                    </span>
                    <span
                      style={{
                        fontFamily: F.mono,
                        fontSize: "0.72rem",
                        color: C.cobaltDark,
                        flexShrink: 0,
                      }}
                    >
                      {result.latency}ms
                    </span>
                  </div>
                ))}
              </div>
              <div>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: "0.62rem",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase" as const,
                    color: C.textDim,
                    marginBottom: "0.5rem",
                  }}
                >
                  Fastest selections
                </div>
                {fastestStroop.map(result => (
                  <div
                    key={`${result.trialIndex}-fast`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "0.75rem",
                      marginBottom: "0.35rem",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: F.body,
                        fontSize: "0.78rem",
                        color: C.textMuted,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {result.word}
                    </span>
                    <span
                      style={{
                        fontFamily: F.mono,
                        fontSize: "0.72rem",
                        color: C.blue,
                        flexShrink: 0,
                      }}
                    >
                      {result.latency}ms
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {lateStageDrift !== null && (
              <p style={{ ...S.muted, fontSize: "0.78rem", marginTop: "1rem" }}>
                Late-stage drift: responses in the final third were{" "}
                {Math.abs(lateStageDrift)}ms{" "}
                {lateStageDrift >= 0 ? "slower" : "faster"} than the opening
                third.
              </p>
            )}
          </div>

          <AIMicroPrompt
            location="prelude_results"
            mode="narrative"
            title="Claude narrative — latency trace"
            buttonLabel="Generate what this means"
            intro="Ask Claude for a careful read of the millisecond trace, including uncertainty and relative signal."
            context={{
              phase: "Prelude results: Stroop latency trace",
              focus:
                "Interpreting relative latency drag across absurd, clinical, life-fit, identity, affective, and option-coded material",
              responseSummary: [
                `Conflict cost: ${conflictCost === null ? "not enough data" : `${conflictCost > 0 ? "+" : ""}${conflictCost}ms`}.`,
                `Category latencies: ${latencyRows.map(row => `${row.label} ${formatLatency(row.value)} (${row.detail})`).join("; ")}.`,
                `WVU-coded material: ${formatLatency(wvuAssociatedLatency)} ${formatDelta(wvuAssociatedLatency, neutralLatency)}.`,
                `Cheyenne-coded material: ${formatLatency(cheyenneAssociatedLatency)} ${formatDelta(cheyenneAssociatedLatency, neutralLatency)}.`,
                `Late-stage drift: ${lateStageDrift === null ? "not enough data" : `${Math.abs(lateStageDrift)}ms ${lateStageDrift >= 0 ? "slower" : "faster"} in final third`}.`,
                `Slowest selections: ${slowestStroop.map(r => `${r.word} ${r.latency}ms`).join(", ") || "none"}.`,
                `Fastest selections: ${fastestStroop.map(r => `${r.word} ${r.latency}ms`).join(", ") || "none"}.`,
              ].join(" "),
            }}
            style={{ marginBottom: "1rem" }}
          />

          {/* Absurd baseline */}
          <div
            style={{
              background: "#FFFFFF",
              border: `1px solid ${C.border}`,
              borderRadius: "1rem",
              padding: "1.5rem",
              marginBottom: "1rem",
            }}
          >
            <h3
              style={{
                fontFamily: F.display,
                fontSize: "1rem",
                fontWeight: 600,
                color: C.text,
                marginBottom: "0.625rem",
              }}
            >
              Your absurd-item baseline unexpectedly drifted toward…
            </h3>
            <p style={{ ...S.muted, fontSize: "0.85rem" }}>
              {stroopAbsurdA > stroopAbsurdB
                ? `${OPTIONS.a.label} (${stroopAbsurdA} vs ${stroopAbsurdB})`
                : stroopAbsurdB > stroopAbsurdA
                  ? `${OPTIONS.b.label} (${stroopAbsurdB} vs ${stroopAbsurdA})`
                  : "Neither — roughly even across absurd items."}
            </p>
          </div>

          {/* Career dimensions */}
          <div
            style={{
              background: "#FFFFFF",
              border: `1px solid ${C.border}`,
              borderRadius: "1rem",
              padding: "1.5rem",
              marginBottom: "1rem",
            }}
          >
            <h3
              style={{
                fontFamily: F.display,
                fontSize: "1rem",
                fontWeight: 600,
                color: C.text,
                marginBottom: "0.875rem",
              }}
            >
              Your emotional prompts showed…
            </h3>
            {dimResults
              .filter(
                (r, idx, arr) => arr.findIndex(x => x.label === r.label) === idx
              )
              .map(r => (
                <div
                  key={r.label}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    marginBottom: "0.4rem",
                  }}
                >
                  <div
                    style={{
                      fontFamily: F.body,
                      fontSize: "0.82rem",
                      color: C.textMuted,
                      flex: 1,
                    }}
                  >
                    {r.label}
                  </div>
                  <div
                    style={{
                      fontFamily: F.body,
                      fontSize: "0.78rem",
                      fontWeight: 500,
                      color: r.choice ? OPTIONS[r.choice].color : C.textDim,
                      padding: "0.2rem 0.5rem",
                      borderRadius: "0.25rem",
                      background: r.choice
                        ? OPTIONS[r.choice].colorDim
                        : C.cream,
                    }}
                  >
                    {r.choice ? OPTIONS[r.choice].label : "—"}
                  </div>
                </div>
              ))}
          </div>

          {/* Value sort ranking */}
          {rankedValues.length > 0 && (
            <div
              style={{
                background: "#FFFFFF",
                border: `1px solid ${C.border}`,
                borderRadius: "1rem",
                padding: "1.5rem",
                marginBottom: "1rem",
              }}
            >
              <h3
                style={{
                  fontFamily: F.display,
                  fontSize: "1rem",
                  fontWeight: 600,
                  color: C.text,
                  marginBottom: "0.875rem",
                }}
              >
                Your priority ranking (from your choices, not your words)
              </h3>
              {rankedValues.map((item, i) => (
                <div
                  key={item.label}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    marginBottom: "0.4rem",
                  }}
                >
                  <div
                    style={{
                      width: "22px",
                      height: "22px",
                      borderRadius: "50%",
                      background: i < 3 ? C.cobaltDim : C.cream,
                      border: `1px solid ${i < 3 ? C.cobaltBorder : C.border}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: F.mono,
                        fontSize: "0.65rem",
                        color: i < 3 ? C.cobaltDark : C.textDim,
                        fontWeight: i < 3 ? 600 : 400,
                      }}
                    >
                      {i + 1}
                    </span>
                  </div>
                  <div
                    style={{
                      fontFamily: F.body,
                      fontSize: "0.88rem",
                      color: i < 3 ? C.text : C.textMuted,
                      fontWeight: i < 3 ? 500 : 400,
                    }}
                  >
                    {item.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Recall */}
          {recallText && (
            <div
              style={{
                background: "#FFFFFF",
                border: `1px solid ${C.border}`,
                borderRadius: "1rem",
                padding: "1.5rem",
                marginBottom: "1rem",
              }}
            >
              <h3
                style={{
                  fontFamily: F.display,
                  fontSize: "1rem",
                  fontWeight: 600,
                  color: C.text,
                  marginBottom: "0.625rem",
                }}
              >
                What appeared in your visualization
              </h3>
              <div
                style={{
                  fontFamily: F.body,
                  fontSize: "0.88rem",
                  color: C.textMuted,
                  lineHeight: 1.7,
                }}
                dangerouslySetInnerHTML={{ __html: highlightedRecall }}
              />
              {(recallACount > 0 || recallBCount > 0) && (
                <p
                  style={{
                    ...S.muted,
                    fontSize: "0.78rem",
                    marginTop: "0.75rem",
                  }}
                >
                  References: {OPTIONS.a.label} ({recallACount}) ·{" "}
                  {OPTIONS.b.label} ({recallBCount})
                </p>
              )}
            </div>
          )}

          {/* Convergence / Contradiction */}
          <div
            style={{
              background: agree ? "rgba(74,124,95,0.06)" : C.accentDim,
              border: `1px solid ${agree ? "rgba(74,124,95,0.20)" : C.accentBorder}`,
              borderRadius: "1rem",
              padding: "1.25rem",
              marginBottom: "1.5rem",
            }}
          >
            <h3
              style={{
                fontFamily: F.display,
                fontSize: "1rem",
                fontWeight: 600,
                color: C.text,
                marginBottom: "0.5rem",
              }}
            >
              {agree ? "Convergence" : "Divergence"}
            </h3>
            {agree ? (
              <p style={{ ...S.body, marginBottom: 0, fontSize: "0.88rem" }}>
                Your fast-brain responses and career dimension choices pointed
                in the same direction. That alignment is worth noticing — not as
                proof, but as a signal.
              </p>
            ) : (
              <p style={{ ...S.body, marginBottom: 0, fontSize: "0.88rem" }}>
                Your reflective responses and rapid-response patterns diverged.
                That tension is not a problem — it's information. Something
                worth sitting with before the matrix.
              </p>
            )}
          </div>

          {/* Contamination selected */}
          {selectedContaminants.length > 0 && (
            <div
              style={{
                background: C.cream,
                borderRadius: "0.875rem",
                padding: "1.25rem",
                marginBottom: "1.5rem",
              }}
            >
              <p
                style={{
                  fontFamily: F.mono,
                  fontSize: "0.62rem",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase" as const,
                  color: C.textDim,
                  marginBottom: "0.5rem",
                }}
              >
                You flagged
              </p>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap" as const,
                  gap: "0.375rem",
                }}
              >
                {selectedContaminants.map(c => (
                  <span
                    key={c}
                    style={{
                      fontFamily: F.body,
                      fontSize: "0.78rem",
                      color: C.textMuted,
                      background: "#FFFFFF",
                      border: `1px solid ${C.border}`,
                      borderRadius: "2rem",
                      padding: "0.25rem 0.625rem",
                    }}
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Reflective prompts */}
          <div style={{ marginBottom: "1.5rem" }}>
            <p
              style={{
                fontFamily: F.mono,
                fontSize: "0.62rem",
                letterSpacing: "0.1em",
                textTransform: "uppercase" as const,
                color: C.textDim,
                marginBottom: "0.875rem",
              }}
            >
              Sit with these
            </p>
            {REFLECTIVE_PROMPTS.map((p, i) => (
              <p
                key={i}
                style={{
                  fontFamily: F.display,
                  fontStyle: "italic",
                  fontSize: "0.92rem",
                  color: C.textMuted,
                  lineHeight: 1.7,
                  marginBottom: "0.625rem",
                  paddingLeft: "1rem",
                  borderLeft: `2px solid ${C.border}`,
                }}
              >
                {p}
              </p>
            ))}
          </div>

          {/* Confidence after */}
          <div
            style={{
              background: "#FFFFFF",
              border: `1px solid ${C.border}`,
              borderRadius: "1rem",
              padding: "1.5rem",
              marginBottom: "1.5rem",
            }}
          >
            <p
              style={{
                fontFamily: F.body,
                fontWeight: 500,
                fontSize: "0.88rem",
                color: C.text,
                marginBottom: "0.75rem",
              }}
            >
              How certain do you feel now?
            </p>
            <div
              style={{
                display: "flex",
                gap: "0.375rem",
                flexWrap: "wrap" as const,
                marginBottom: "0.5rem",
              }}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                <button
                  key={n}
                  onClick={() => setConfidenceAfter(n)}
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "50%",
                    border: `1px solid ${confidenceAfter === n ? C.cobalt : C.cobaltBorder}`,
                    background:
                      confidenceAfter === n ? C.cobalt : "transparent",
                    color: confidenceAfter === n ? "#FFFFFF" : C.cobaltDark,
                    fontFamily: F.mono,
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    transition: "all 160ms ease",
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
            {confidenceBefore !== null && confidenceAfter !== null && (
              <p
                style={{ ...S.muted, fontSize: "0.8rem", fontStyle: "italic" }}
              >
                {confidenceAfter < confidenceBefore
                  ? "Less certain, more nuanced — that's often the psychologically mature outcome."
                  : confidenceAfter > confidenceBefore
                    ? "More certain. Notice whether that certainty feels like clarity or like relief."
                    : "Same certainty. The instrument may have confirmed what you already sensed."}
              </p>
            )}
          </div>

          {/* Truthfulness */}
          <div
            style={{
              background: "#FFFFFF",
              border: `1px solid ${C.border}`,
              borderRadius: "1rem",
              padding: "1.5rem",
              marginBottom: "1.5rem",
            }}
          >
            <p
              style={{
                fontFamily: F.body,
                fontWeight: 500,
                fontSize: "0.88rem",
                color: C.text,
                marginBottom: "0.75rem",
              }}
            >
              Were you honest with yourself? (1–10)
            </p>
            <input
              type="range"
              min={1}
              max={10}
              value={truthfulness}
              onChange={e => setTruthfulness(Number(e.target.value))}
              style={{ width: "100%", accentColor: C.cobalt }}
            />
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: "0.65rem",
                  color: C.textDim,
                }}
              >
                Not really
              </span>
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: "0.75rem",
                  color: C.cobaltDark,
                  fontWeight: 500,
                }}
              >
                {truthfulness}
              </span>
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: "0.65rem",
                  color: C.textDim,
                }}
              >
                Completely
              </span>
            </div>
          </div>

          {/* Surprise text */}
          <div style={{ marginBottom: "1.5rem" }}>
            <p
              style={{
                fontFamily: F.body,
                fontWeight: 500,
                fontSize: "0.88rem",
                color: C.text,
                marginBottom: "0.5rem",
              }}
            >
              What surprised you?
            </p>
            <textarea
              value={surpriseText}
              onChange={e => setSurpriseText(e.target.value)}
              placeholder="Optional — write anything that felt unexpected..."
              style={{
                width: "100%",
                minHeight: "80px",
                background: C.cream,
                border: `1px solid ${C.border}`,
                borderRadius: "0.5rem",
                padding: "0.75rem",
                color: C.text,
                fontFamily: F.body,
                fontSize: "0.88rem",
                lineHeight: 1.6,
                resize: "vertical",
                outline: "none",
                boxSizing: "border-box" as const,
              }}
            />
          </div>

          {/* Jewel 3 */}
          <Jewel
            label="Jonathan's Jewel — The Happiness Equation"
            text={
              <>
                "After 17 years and thousands of conversations, I believe
                happiness is a <em>vehicle</em>, not a destination. What people
                really mean when they say happy is{" "}
                <strong>life satisfaction</strong>. The equation: someone to
                love, something to do that brings meaning, and something to look
                forward to. If any one of those is lacking — you'll feel it.
                Think about this through the lens of life satisfaction — because
                happiness will come and go no matter which option you choose."
              </>
            }
          />

          <Jewel
            label="Jonathan's Jewel — The Witness Principle"
            text={
              <>
                "At the end of most suffering is the feeling of being alone
                inside it. Never underestimate the power of being a steady
                witness to another human being. Sometimes healing begins long
                before solutions do."
              </>
            }
          />

          <MethodDebrief />

          {/* Cousin debrief mode */}
          <div
            style={{
              background: "#FFFFFF",
              border: `1px solid ${C.border}`,
              borderRadius: "1rem",
              padding: "1.5rem",
              marginBottom: "1rem",
            }}
          >
            <h3
              style={{
                fontFamily: F.display,
                fontSize: "1rem",
                fontWeight: 600,
                color: C.text,
                marginBottom: "0.5rem",
              }}
            >
              Cousin debrief mode
            </h3>
            <p style={{ ...S.muted, fontSize: "0.8rem", marginBottom: "1rem" }}>
              These are the questions to talk through after the numbers,
              especially because both offers are real and defensible.
            </p>
            {debriefPrompts.map((prompt, index) => (
              <div
                key={prompt}
                style={{
                  display: "flex",
                  gap: "0.75rem",
                  alignItems: "flex-start",
                  marginBottom:
                    index === debriefPrompts.length - 1 ? 0 : "0.625rem",
                }}
              >
                <span
                  style={{
                    width: "22px",
                    height: "22px",
                    borderRadius: "50%",
                    background: C.cobaltDim,
                    border: `1px solid ${C.cobaltBorder}`,
                    color: C.cobaltDark,
                    fontFamily: F.mono,
                    fontSize: "0.62rem",
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {index + 1}
                </span>
                <p
                  style={{
                    fontFamily: F.display,
                    fontStyle: "italic",
                    fontSize: "0.9rem",
                    color: C.textMuted,
                    lineHeight: 1.55,
                    margin: 0,
                  }}
                >
                  {prompt}
                </p>
              </div>
            ))}
          </div>

          {/* Data honesty */}
          <div
            style={{
              background: C.peach,
              border: `1px solid ${C.accentBorder}`,
              borderRadius: "1rem",
              padding: "1.25rem",
              marginBottom: "1.5rem",
            }}
          >
            <p
              style={{
                fontFamily: F.mono,
                fontSize: "0.62rem",
                letterSpacing: "0.1em",
                textTransform: "uppercase" as const,
                color: C.cobaltDark,
                marginBottom: "0.5rem",
              }}
            >
              Data honesty
            </p>
            <p
              style={{
                fontFamily: F.body,
                fontSize: "0.85rem",
                color: C.textMuted,
                lineHeight: 1.65,
                margin: 0,
              }}
            >
              This does not determine the right answer. It records response
              patterns under odd constraints: speed, fatigue, distraction,
              recall, and explicit priorities. Use it to notice convergence,
              friction, avoidance, and language. Discount anything that feels
              explained by fatigue, mis-clicks, interruptions, browser timing,
              or trying to game the test.
            </p>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column" as const,
              gap: "0.75rem",
              alignItems: "center",
            }}
          >
            <button
              style={S.btn}
              onClick={() => navigate("/matrix")}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.transform =
                  "scale(1.02)";
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.transform = "scale(1)";
              }}
            >
              Continue to the Reflection →
            </button>
            <button
              style={S.btnGhost}
              onClick={() => navigate("/weighted-matrix")}
            >
              Open the Weighted Matrix
            </button>
            <button style={S.btnGhost} onClick={() => setPhase("closing")}>
              I'm done for now
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── CLOSING ──
  if (phase === "closing") {
    return (
      <div style={{ ...S.page, background: C.bg, padding: "2rem 1rem" }}>
        <div
          style={{ textAlign: "center", maxWidth: "440px" }}
          className="animate-fade-up"
        >
          <p
            style={{
              fontFamily: F.display,
              fontStyle: "italic",
              fontSize: "clamp(1.25rem, 4vw, 1.65rem)",
              color: C.textMuted,
              lineHeight: 1.75,
              marginBottom: "2.5rem",
            }}
          >
            "You do not need to justify the life that fits you."
          </p>
          <div
            style={{
              display: "flex",
              flexDirection: "column" as const,
              gap: "0.75rem",
              alignItems: "center",
            }}
          >
            <button style={S.btnGhost} onClick={() => navigate("/matrix")}>
              Go to the Reflection →
            </button>
            <button
              style={S.btnGhost}
              onClick={() => navigate("/weighted-matrix")}
            >
              Open the Weighted Matrix
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
