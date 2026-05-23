/**
 * PA Career Decision Matrix — "Compass" Design
 * Deep forest green + warm gold palette, Playfair Display headings, DM Mono numbers.
 * Warm Modernism: personal instrument for self-discovery, not a corporate spreadsheet.
 *
 * Features:
 *  - Name gate: Jan must type his name to unlock the matrix
 *  - Session timer: tracks and displays time spent
 *  - AI analysis: Claude Opus provides deep analytical insights
 */

import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { trpc } from "@/lib/trpc";
import { AIMicroPrompt } from "@/components/AIMicroPrompt";

// ─── Types ──────────────────────────────────────────────────────────────────

interface Factor {
  id: string;
  label: string;
  description: string;
  weight: number; // 1–5
  scoreA: number; // 1–10 (WVU Medicine / Hospitalist)
  scoreB: number; // 1–10 (Cheyenne / Urgent Care)
  prompt: string;
  category: "clinical" | "lifestyle" | "location" | "financial" | "growth";
}

type DecisionOption = "A" | "B";
type DecisionWinner = DecisionOption | "tie";
type SensitivityField = "scoreA" | "scoreB" | "weight";

const AI_MODEL_DISPLAY_NAME = "Claude Opus 4.7";

interface SensitivityChange {
  factorId: string;
  factorLabel: string;
  category: Factor["category"];
  field: SensitivityField;
  from: number;
  to: number;
  kind: "score" | "importance";
}

interface SensitivityScenario {
  changes: SensitivityChange[];
  resultWinner: DecisionWinner;
  resultingScoreA: number;
  resultingScoreB: number;
  totalEffort: number;
}

interface LeverageFactor {
  factorId: string;
  label: string;
  category: Factor["category"];
  leader: DecisionWinner;
  swing: number;
}

interface SensitivityAnalysis {
  currentWinner: DecisionWinner;
  margin: number;
  scenarios: SensitivityScenario[];
  leverageFactors: LeverageFactor[];
}

// ─── Initial Data ────────────────────────────────────────────────────────────

const INITIAL_FACTORS: Factor[] = [
  {
    id: "clinical_breadth",
    label: "Clinical Breadth & Learning",
    description:
      "Variety of cases, procedures, and diagnostic challenges day-to-day.",
    weight: 3,
    scoreA: 8,
    scoreB: 6,
    prompt:
      "Which setting will teach you more in year one — and does that matter to you right now?",
    category: "clinical",
  },
  {
    id: "schedule_predictability",
    label: "Schedule Predictability",
    description:
      "Consistency of hours, shift structure, and ability to plan your personal life.",
    weight: 3,
    scoreA: 4,
    scoreB: 8,
    prompt:
      "How much does knowing what Monday morning looks like affect your sense of wellbeing?",
    category: "lifestyle",
  },
  {
    id: "overnight_burden",
    label: "Overnight / Night Shift Burden",
    description:
      "Frequency of overnight coverage and its impact on sleep and health.",
    weight: 3,
    scoreA: 3,
    scoreB: 9,
    prompt:
      "If all jobs paid the same — what is your mind sharing with you about nights?",
    category: "lifestyle",
  },
  {
    id: "location_fit",
    label: "Location & Community Fit",
    description:
      "Quality of life, social connections, and alignment with where you want to build your life.",
    weight: 3,
    scoreA: 4,
    scoreB: 8,
    prompt:
      "When you imagine yourself in each place five years from now, which picture feels more like you?",
    category: "location",
  },
  {
    id: "proximity_family",
    label: "Proximity to Family & Support",
    description: "Geographic closeness to people who matter most to you.",
    weight: 3,
    scoreA: 3,
    scoreB: 8,
    prompt:
      "How much does being near your people affect your energy and resilience at work?",
    category: "location",
  },
  {
    id: "compensation",
    label: "Total Compensation",
    description:
      "Base salary, benefits, malpractice coverage, CME allowance, loan repayment, and signing bonus.",
    weight: 3,
    scoreA: 7,
    scoreB: 6,
    prompt:
      "If both jobs paid identically, which would you choose — and what does that tell you?",
    category: "financial",
  },
  {
    id: "mentorship",
    label: "Mentorship & Onboarding Quality",
    description:
      "Quality of supervision, support structure, and onboarding for a new PA graduate.",
    weight: 3,
    scoreA: 7,
    scoreB: 5,
    prompt:
      "In your first year, who will be there when you have a hard case at 2am — and does that matter?",
    category: "growth",
  },
  {
    id: "burnout_risk",
    label: "Burnout Risk",
    description:
      "Likelihood of unsustainable workload, emotional exhaustion, or compassion fatigue.",
    weight: 3,
    scoreA: 5,
    scoreB: 7,
    prompt: "Which role feels sustainable in your body — not just on paper?",
    category: "lifestyle",
  },
  {
    id: "career_trajectory",
    label: "Long-Term Career Trajectory",
    description:
      "How well this role positions you for where you want to be in 5–10 years.",
    weight: 3,
    scoreA: 7,
    scoreB: 6,
    prompt:
      "What does the version of you five years from now most need from this first job?",
    category: "growth",
  },
  {
    id: "gut_alignment",
    label: "Gut Feeling / Values Alignment",
    description:
      "How deeply this role resonates with who you are and what you care about.",
    weight: 3,
    scoreA: 5,
    scoreB: 7,
    prompt:
      "If you couldn't tell anyone your decision for a year — which choice could you live with in silence?",
    category: "growth",
  },
];

const CATEGORY_COLORS: Record<Factor["category"], string> = {
  clinical: "#0E6F78",
  lifestyle: "#C8842F",
  location: "#72C7BD",
  financial: "#C8842F",
  growth: "#F7A768",
};

const CATEGORY_LABELS: Record<Factor["category"], string> = {
  clinical: "Clinical",
  lifestyle: "Lifestyle",
  location: "Location",
  financial: "Financial",
  growth: "Growth",
};

const OPTION_LABELS: Record<DecisionOption, string> = {
  A: "WVU Medicine",
  B: "Cheyenne UC",
};

const OPTION_COLORS: Record<DecisionOption, string> = {
  A: "#0E6F78",
  B: "#C8842F",
};

const OPTION_DIM_COLORS: Record<DecisionOption, string> = {
  A: "rgba(14,111,120,0.12)",
  B: "rgba(200,132,47,0.12)",
};

// ─── Utility ─────────────────────────────────────────────────────────────────

function calcWeightedScore(
  factors: Factor[],
  key: "scoreA" | "scoreB"
): number {
  const totalWeight = factors.reduce((s, f) => s + f.weight, 0);
  if (totalWeight === 0) return 0;
  const weighted = factors.reduce((s, f) => s + f[key] * f.weight, 0);
  return Math.round((weighted / totalWeight) * 10) / 10;
}

function calcScorePair(factors: Factor[]) {
  return {
    scoreA: calcWeightedScore(factors, "scoreA"),
    scoreB: calcWeightedScore(factors, "scoreB"),
  };
}

function getWinner(scoreA: number, scoreB: number): DecisionWinner {
  if (scoreA > scoreB) return "A";
  if (scoreB > scoreA) return "B";
  return "tie";
}

function getWinnerForFactors(factors: Factor[]): DecisionWinner {
  const { scoreA, scoreB } = calcScorePair(factors);
  return getWinner(scoreA, scoreB);
}

function applySensitivityChanges(
  factors: Factor[],
  changes: SensitivityChange[]
): Factor[] {
  return factors.map(factor => {
    const factorChanges = changes.filter(
      change => change.factorId === factor.id
    );
    if (factorChanges.length === 0) return factor;
    return factorChanges.reduce(
      (updated, change) => ({ ...updated, [change.field]: change.to }),
      factor
    );
  });
}

function buildSensitivityAnalysis(factors: Factor[]): SensitivityAnalysis {
  const { scoreA, scoreB } = calcScorePair(factors);
  const currentWinner = getWinner(scoreA, scoreB);
  const totalWeight = factors.reduce((sum, factor) => sum + factor.weight, 0);
  const signedMargin = scoreB - scoreA;

  const allChanges: SensitivityChange[] = [];

  factors.forEach(factor => {
    (["scoreA", "scoreB"] as const).forEach(field => {
      for (let nextValue = 1; nextValue <= 10; nextValue += 1) {
        if (nextValue === factor[field]) continue;
        allChanges.push({
          factorId: factor.id,
          factorLabel: factor.label,
          category: factor.category,
          field,
          from: factor[field],
          to: nextValue,
          kind: "score",
        });
      }
    });

    for (let nextWeight = 1; nextWeight <= 5; nextWeight += 1) {
      if (nextWeight === factor.weight) continue;
      allChanges.push({
        factorId: factor.id,
        factorLabel: factor.label,
        category: factor.category,
        field: "weight",
        from: factor.weight,
        to: nextWeight,
        kind: "importance",
      });
    }
  });

  const makeScenario = (
    changes: SensitivityChange[]
  ): SensitivityScenario | null => {
    const updatedFactors = applySensitivityChanges(factors, changes);
    const nextScores = calcScorePair(updatedFactors);
    const resultWinner = getWinner(nextScores.scoreA, nextScores.scoreB);
    const changedOutcome =
      currentWinner === "tie"
        ? resultWinner !== "tie"
        : resultWinner !== currentWinner;

    if (!changedOutcome) return null;

    return {
      changes,
      resultWinner,
      resultingScoreA: nextScores.scoreA,
      resultingScoreB: nextScores.scoreB,
      totalEffort: changes.reduce(
        (sum, change) => sum + Math.abs(change.to - change.from),
        0
      ),
    };
  };

  const improvesTowardFlip = (change: SensitivityChange) => {
    if (currentWinner === "tie") return true;
    const scenario = applySensitivityChanges(factors, [change]);
    const nextScores = calcScorePair(scenario);
    const nextSignedMargin = nextScores.scoreB - nextScores.scoreA;
    if (currentWinner === "A") return nextSignedMargin > signedMargin;
    return nextSignedMargin < signedMargin;
  };

  const singleScenarios = allChanges
    .map(change => makeScenario([change]))
    .filter((scenario): scenario is SensitivityScenario => scenario !== null);

  const helpfulChanges = allChanges
    .filter(improvesTowardFlip)
    .sort((left, right) => {
      const leftScenario = calcScorePair(
        applySensitivityChanges(factors, [left])
      );
      const rightScenario = calcScorePair(
        applySensitivityChanges(factors, [right])
      );
      const leftImprovement =
        currentWinner === "A"
          ? leftScenario.scoreB - leftScenario.scoreA - signedMargin
          : signedMargin - (leftScenario.scoreB - leftScenario.scoreA);
      const rightImprovement =
        currentWinner === "A"
          ? rightScenario.scoreB - rightScenario.scoreA - signedMargin
          : signedMargin - (rightScenario.scoreB - rightScenario.scoreA);
      return rightImprovement - leftImprovement;
    })
    .slice(0, 40);

  const pairedScenarios: SensitivityScenario[] = [];
  for (let i = 0; i < helpfulChanges.length; i += 1) {
    for (let j = i + 1; j < helpfulChanges.length; j += 1) {
      const left = helpfulChanges[i];
      const right = helpfulChanges[j];
      if (left.factorId === right.factorId) continue;
      const scenario = makeScenario([left, right]);
      if (scenario) pairedScenarios.push(scenario);
    }
  }

  const challenger =
    currentWinner === "A" ? "B" : currentWinner === "B" ? "A" : null;

  const scenarios = [...singleScenarios, ...pairedScenarios]
    .sort((left, right) => {
      const leftWinnerRank =
        challenger && left.resultWinner === challenger
          ? 0
          : left.resultWinner === "tie"
            ? 1
            : 2;
      const rightWinnerRank =
        challenger && right.resultWinner === challenger
          ? 0
          : right.resultWinner === "tie"
            ? 1
            : 2;
      if (leftWinnerRank !== rightWinnerRank)
        return leftWinnerRank - rightWinnerRank;
      if (left.changes.length !== right.changes.length)
        return left.changes.length - right.changes.length;
      if (left.totalEffort !== right.totalEffort)
        return left.totalEffort - right.totalEffort;
      const leftMargin = Math.abs(left.resultingScoreA - left.resultingScoreB);
      const rightMargin = Math.abs(
        right.resultingScoreA - right.resultingScoreB
      );
      return rightMargin - leftMargin;
    })
    .filter((scenario, index, list) => {
      const key = scenario.changes
        .map(change => `${change.factorId}:${change.field}:${change.to}`)
        .sort()
        .join("|");
      return (
        list.findIndex(
          candidate =>
            candidate.changes
              .map(change => `${change.factorId}:${change.field}:${change.to}`)
              .sort()
              .join("|") === key
        ) === index
      );
    });

  const leverageFactors = factors
    .map(factor => {
      const rawSwing = Math.abs(
        (factor.scoreB - factor.scoreA) * factor.weight
      );
      const swing =
        totalWeight > 0 ? Math.round((rawSwing / totalWeight) * 10) / 10 : 0;
      const leader: DecisionWinner =
        factor.scoreA > factor.scoreB
          ? "A"
          : factor.scoreB > factor.scoreA
            ? "B"
            : "tie";
      return {
        factorId: factor.id,
        label: factor.label,
        category: factor.category,
        leader,
        swing,
      };
    })
    .sort((left, right) => right.swing - left.swing);

  return {
    currentWinner,
    margin: Math.abs(scoreA - scoreB),
    scenarios,
    leverageFactors,
  };
}

function calcMaxPossible(factors: Factor[]): number {
  const totalWeight = factors.reduce((s, f) => s + f.weight, 0);
  if (totalWeight === 0) return 0;
  return (
    Math.round(
      (factors.reduce((s, f) => s + 10 * f.weight, 0) / totalWeight) * 10
    ) / 10
  );
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

// ─── Name Gate Component ──────────────────────────────────────────────────────

function NameGate({ onUnlock }: { onUnlock: () => void }) {
  const [input, setInput] = useState("");
  const [shake, setShake] = useState(false);
  const [hint, setHint] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const normalized = input.trim().toLowerCase();
  const isValid =
    normalized === "jan" ||
    normalized === "jan-lukas" ||
    normalized === "jan lukas";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isValid) {
      onUnlock();
    } else {
      setShake(true);
      setHint(true);
      setTimeout(() => setShake(false), 500);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: "#241712", color: "#FFF8F4" }}
    >
      <div
        className="w-full max-w-md text-center animate-fade-up"
        style={{ animationDuration: "600ms" }}
      >
        {/* Compass icon */}
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl"
          style={{
            background: "rgba(40,96,232,0.12)",
            border: "1px solid rgba(40,96,232,0.28)",
          }}
        >
          🧭
        </div>

        <p
          className="text-xs font-medium tracking-widest uppercase mb-3"
          style={{
            color: "#8EAAFF",
            fontFamily: "'Source Sans 3', sans-serif",
          }}
        >
          Jonathan's Crazy Jaunt Down Two Juxtaposed Paths
        </p>

        <h1
          className="text-2xl md:text-3xl font-bold leading-snug mb-4"
          style={{ fontFamily: "'Playfair Display', serif" }}
        >
          Something not suspicious at all
        </h1>

        <p
          className="text-sm leading-relaxed mb-8"
          style={{
            color: "rgba(255,248,244,0.65)",
            fontFamily: "'Source Sans 3', sans-serif",
          }}
        >
          In order to join this completely ordinary and unsuspicious exercise,{" "}
          <em>Jan</em> — could you just type your name?
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={e => {
              setInput(e.target.value);
              setHint(false);
            }}
            placeholder="Your name..."
            className="w-full text-center text-lg py-3 px-4 rounded-xl outline-none transition-all duration-200"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: `1px solid ${isValid ? "rgba(14,111,120,0.6)" : "rgba(40,96,232,0.28)"}`,
              color: "#FFF8F4",
              fontFamily: "'Playfair Display', serif",
              animation: shake ? "shake 0.4s ease" : "none",
            }}
            autoComplete="off"
            spellCheck={false}
          />

          {hint && (
            <p
              className="text-xs italic"
              style={{
                color: "rgba(232,80,40,0.78)",
                fontFamily: "'Playfair Display', serif",
              }}
            >
              Hmm... that doesn't quite ring a bell. Try again?
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-xl font-semibold text-sm transition-all duration-160 active:scale-97"
            style={{
              background: isValid ? "#E85028" : "rgba(40,96,232,0.12)",
              color: isValid ? "#FFFFFF" : "rgba(142,170,255,0.68)",
              border: isValid
                ? "1px solid rgba(232,80,40,0.35)"
                : "1px solid rgba(40,96,232,0.24)",
              fontFamily: "'Source Sans 3', sans-serif",
              cursor: isValid ? "pointer" : "default",
            }}
          >
            {isValid ? "Let's go, Jan →" : "Enter your name to begin"}
          </button>
        </form>

        <p
          className="mt-6 text-xs italic"
          style={{
            color: "rgba(255,248,244,0.2)",
            fontFamily: "'Playfair Display', serif",
          }}
        >
          "The numbers tell you what you already know. The gut tells you what
          you haven't said yet."
        </p>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-5px); }
          80% { transform: translateX(5px); }
        }
      `}</style>
    </div>
  );
}

// ─── Session Timer Component ──────────────────────────────────────────────────

function SessionTimer({ startTime }: { startTime: number }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  return (
    <div
      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg"
      style={{
        background: "rgba(40,96,232,0.08)",
        border: "1px solid rgba(40,96,232,0.20)",
      }}
      title="Time spent on this decision"
    >
      <span style={{ color: "rgba(142,170,255,0.72)", fontSize: "11px" }}>
        ⏱
      </span>
      <span
        className="tabular-nums text-xs"
        style={{
          color: "rgba(142,170,255,0.88)",
          fontFamily: "'DM Mono', monospace",
        }}
      >
        {formatDuration(elapsed)}
      </span>
    </div>
  );
}

// ─── AI Analysis Panel ────────────────────────────────────────────────────────

function renderBoldSegments(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

function AnalysisText({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n{2,}/).map((paragraph, index) => (
        <p key={index} className="mb-3 last:mb-0 whitespace-pre-wrap">
          {renderBoldSegments(paragraph.trim())}
        </p>
      ))}
    </>
  );
}

function AIAnalysisPanel({
  factors,
  sessionDurationSeconds,
  weightedScoreA,
  weightedScoreB,
}: {
  factors: Factor[];
  sessionDurationSeconds: number;
  weightedScoreA: number;
  weightedScoreB: number;
}) {
  const [triggered, setTriggered] = useState(false);

  const analyze = trpc.decisionAI.analyze.useMutation();

  function handleAnalyze() {
    setTriggered(true);
    analyze.mutate({
      factors,
      sessionDurationSeconds,
      weightedScoreA,
      weightedScoreB,
    });
  }

  return (
    <div
      className="rounded-xl border p-5 mt-4"
      style={{
        background: "rgba(14,111,120,0.06)",
        borderColor: "rgba(14,111,120,0.25)",
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <span style={{ fontSize: "16px" }}>🤖</span>
        <h3
          className="text-sm font-bold"
          style={{ fontFamily: "'Playfair Display', serif", color: "#72C7BD" }}
        >
          AI Analysis
        </h3>
        <span
          className="text-xs ml-auto"
          style={{
            color: "rgba(255,248,244,0.3)",
            fontFamily: "'DM Mono', monospace",
          }}
        >
          {AI_MODEL_DISPLAY_NAME}
        </span>
      </div>

      {!triggered && (
        <>
          <p
            className="text-xs leading-relaxed mb-4"
            style={{
              color: "rgba(255,248,244,0.55)",
              fontFamily: "'Source Sans 3', sans-serif",
            }}
          >
            When you're ready, ask Claude to read your matrix — the weights, the
            scores, the time you've spent — and offer a frank analytical
            perspective on what your numbers are quietly saying.
          </p>
          <button
            onClick={handleAnalyze}
            className="w-full py-2.5 rounded-lg text-sm font-semibold transition-all duration-160 active:scale-97"
            style={{
              background: "rgba(14,111,120,0.18)",
              border: "1px solid rgba(14,111,120,0.4)",
              color: "#72C7BD",
              fontFamily: "'Source Sans 3', sans-serif",
            }}
          >
            Analyze my matrix →
          </button>
        </>
      )}

      {analyze.isPending && (
        <div className="flex flex-col items-center gap-3 py-6">
          <div
            className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
            style={{
              borderColor: "rgba(14,111,120,0.4)",
              borderTopColor: "transparent",
            }}
          />
          <p
            className="text-xs italic"
            style={{
              color: "rgba(255,248,244,0.4)",
              fontFamily: "'Playfair Display', serif",
            }}
          >
            Reading your matrix...
          </p>
        </div>
      )}

      {analyze.isError && (
        <div className="py-3">
          <p
            className="text-xs"
            style={{
              color: "rgba(232,80,40,0.78)",
              fontFamily: "'Source Sans 3', sans-serif",
            }}
          >
            Something went wrong. Please try again.
          </p>
          <button
            onClick={handleAnalyze}
            className="mt-2 text-xs underline"
            style={{ color: "rgba(14,111,120,0.7)" }}
          >
            Retry
          </button>
        </div>
      )}

      {analyze.isSuccess && analyze.data && (
        <div>
          <div
            className="text-sm leading-relaxed prose-sm"
            style={{
              color: "rgba(255,248,244,0.85)",
              fontFamily: "'Source Sans 3', sans-serif",
            }}
          >
            <AnalysisText text={analyze.data.analysis} />
          </div>
          <div
            className="mt-4 pt-3 flex items-center justify-between"
            style={{ borderTop: "1px solid rgba(14,111,120,0.12)" }}
          >
            <span
              className="text-xs"
              style={{
                color: "rgba(255,248,244,0.25)",
                fontFamily: "'DM Mono', monospace",
              }}
            >
              {AI_MODEL_DISPLAY_NAME}
            </span>
            <button
              onClick={handleAnalyze}
              className="text-xs"
              style={{
                color: "rgba(14,111,120,0.5)",
                fontFamily: "'Source Sans 3', sans-serif",
              }}
            >
              Re-analyze
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Sensitivity Analysis Panel ───────────────────────────────────────────────

function formatSensitivityChange(change: SensitivityChange): string {
  const direction = change.to > change.from ? "Raise" : "Lower";
  if (change.field === "weight") {
    return `${direction} importance for ${change.factorLabel} from ${change.from} to ${change.to}`;
  }

  const option = change.field === "scoreA" ? OPTION_LABELS.A : OPTION_LABELS.B;
  return `${direction} ${option} on ${change.factorLabel} from ${change.from} to ${change.to}`;
}

function SensitivityAnalysisPanel({
  analysis,
  onApplyChanges,
}: {
  analysis: SensitivityAnalysis;
  onApplyChanges: (changes: SensitivityChange[]) => void;
}) {
  const topScenarios = analysis.scenarios.slice(0, 2);
  const leaderText =
    analysis.currentWinner === "tie"
      ? "The matrix is currently tied."
      : `${OPTION_LABELS[analysis.currentWinner]} leads by ${analysis.margin.toFixed(1)}.`;

  return (
    <div
      className="result-panel p-5 mt-4"
      style={{
        background: "rgba(255,255,255,0.045)",
        border: "1px solid rgba(255,255,255,0.12)",
        borderRadius: "0.75rem",
      }}
    >
      <h3
        className="text-sm font-bold mb-1"
        style={{ fontFamily: "'Playfair Display', serif", color: "#8EAAFF" }}
      >
        What Could Flip This?
      </h3>
      <p
        className="text-xs leading-relaxed mb-4"
        style={{
          color: "rgba(255,248,244,0.55)",
          fontFamily: "'Source Sans 3', sans-serif",
        }}
      >
        {leaderText} These are the smallest one- or two-factor changes that
        would alter the result.
      </p>

      {topScenarios.length > 0 ? (
        <div className="flex flex-col gap-3">
          {topScenarios.map((scenario, index) => {
            const resultColor =
              scenario.resultWinner === "tie"
                ? "rgba(255,248,244,0.55)"
                : OPTION_COLORS[scenario.resultWinner];
            const resultBg =
              scenario.resultWinner === "tie"
                ? "rgba(255,255,255,0.04)"
                : OPTION_DIM_COLORS[scenario.resultWinner];

            return (
              <div
                key={`${index}-${scenario.changes.map(change => `${change.factorId}-${change.field}-${change.to}`).join("-")}`}
                className="rounded-lg p-3"
                style={{
                  background: "rgba(255,255,255,0.035)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className="text-xs font-semibold"
                    style={{
                      color: resultColor,
                      fontFamily: "'Source Sans 3', sans-serif",
                    }}
                  >
                    {scenario.resultWinner === "tie"
                      ? "Brings it to a tie"
                      : `Flips to ${OPTION_LABELS[scenario.resultWinner]}`}
                  </span>
                  <span
                    className="text-xs tabular-nums rounded-full px-2 py-0.5"
                    style={{
                      background: resultBg,
                      color: resultColor,
                      fontFamily: "'DM Mono', monospace",
                    }}
                  >
                    {scenario.resultingScoreA.toFixed(1)} /{" "}
                    {scenario.resultingScoreB.toFixed(1)}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 mb-3">
                  {scenario.changes.map(change => (
                    <div
                      key={`${change.factorId}-${change.field}`}
                      className="flex items-start gap-2"
                    >
                      <div
                        className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                        style={{ background: CATEGORY_COLORS[change.category] }}
                      />
                      <span
                        className="text-xs leading-relaxed"
                        style={{ color: "rgba(255,248,244,0.72)" }}
                      >
                        {formatSensitivityChange(change)}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onApplyChanges(scenario.changes)}
                  className="w-full py-2 rounded-lg text-xs font-semibold transition-all duration-160 active:scale-97"
                  style={{
                    background: "rgba(40,96,232,0.14)",
                    border: "1px solid rgba(40,96,232,0.30)",
                    color: "#8EAAFF",
                    fontFamily: "'Source Sans 3', sans-serif",
                  }}
                >
                  Try these changes
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className="rounded-lg p-3"
          style={{
            background: "rgba(14,111,120,0.08)",
            border: "1px solid rgba(14,111,120,0.18)",
          }}
        >
          <p
            className="text-xs leading-relaxed"
            style={{ color: "rgba(255,248,244,0.68)" }}
          >
            No one- or two-factor adjustment flips the current result. The
            matrix is fairly robust unless several assumptions move together.
          </p>
        </div>
      )}

      <div
        className="mt-4 pt-3"
        style={{ borderTop: "1px solid rgba(255,255,255,0.10)" }}
      >
        <div
          className="text-xs font-semibold tracking-widest uppercase mb-2"
          style={{
            color: "rgba(255,248,244,0.35)",
            fontFamily: "'Source Sans 3', sans-serif",
          }}
        >
          Biggest Levers
        </div>
        <div className="flex flex-col gap-2">
          {analysis.leverageFactors.slice(0, 3).map(factor => (
            <div key={factor.factorId} className="flex items-center gap-2">
              <div
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ background: CATEGORY_COLORS[factor.category] }}
              />
              <span
                className="text-xs truncate flex-1"
                style={{ color: "rgba(255,248,244,0.7)" }}
              >
                {factor.label}
              </span>
              <span
                className="text-xs tabular-nums shrink-0"
                style={{
                  color:
                    factor.leader === "tie"
                      ? "rgba(255,248,244,0.35)"
                      : OPTION_COLORS[factor.leader],
                  fontFamily: "'DM Mono', monospace",
                }}
              >
                {factor.leader === "tie"
                  ? "even"
                  : `${OPTION_LABELS[factor.leader].split(" ")[0]} +${factor.swing.toFixed(1)}`}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function WeightDots({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-1" title={`Importance: ${value}/5`}>
      {[1, 2, 3, 4, 5].map(i => (
        <button
          key={i}
          onClick={() => onChange(i)}
          className="w-3 h-3 rounded-full transition-all duration-150 hover:scale-125"
          style={{
            background: i <= value ? "#2860E8" : "rgba(40,96,232,0.10)",
            border: i <= value ? "none" : "1px solid rgba(40,96,232,0.35)",
          }}
          aria-label={`Set importance to ${i}`}
        />
      ))}
    </div>
  );
}

function ScoreSlider({
  value,
  onChange,
  color,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  color: string;
  label: string;
}) {
  return (
    <div className="flex flex-col gap-1 flex-1 min-w-0">
      <div className="flex items-center justify-between">
        <span
          className="text-xs"
          style={{
            color: "rgba(255,248,244,0.55)",
            fontFamily: "'Source Sans 3', sans-serif",
          }}
        >
          {label}
        </span>
        <span
          className="text-sm font-medium tabular-nums"
          style={{ color, fontFamily: "'DM Mono', monospace" }}
        >
          {value}
        </span>
      </div>
      <input
        type="range"
        min={1}
        max={10}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        style={
          {
            "--thumb-color": color,
            accentColor: color,
          } as React.CSSProperties
        }
      />
      <div className="score-bar">
        <div
          className="score-bar-fill"
          style={{ width: `${(value / 10) * 100}%`, background: color }}
        />
      </div>
    </div>
  );
}

function AnimatedScore({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);
  const [key, setKey] = useState(0);
  const prev = useRef(value);

  useEffect(() => {
    if (value !== prev.current) {
      prev.current = value;
      setDisplay(value);
      setKey(k => k + 1);
    }
  }, [value]);

  return (
    <span
      key={key}
      className="animate-count tabular-nums"
      style={{ fontFamily: "'DM Mono', monospace" }}
    >
      {display.toFixed(1)}
    </span>
  );
}

// ─── Radar Chart Data ─────────────────────────────────────────────────────────

function buildRadarData(factors: Factor[]) {
  return factors.map(f => ({
    subject: f.label.split(" ").slice(0, 2).join(" "),
    WVU: f.scoreA,
    Cheyenne: f.scoreB,
    fullMark: 10,
  }));
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Home() {
  const [unlocked, setUnlocked] = useState(false);
  const [startTime] = useState(() => Date.now());
  const [factors, setFactors] = useState<Factor[]>(INITIAL_FACTORS);
  const [activePrompt, setActivePrompt] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"matrix" | "results">("matrix");

  // Elapsed seconds for AI analysis (live ref so we always pass current value)
  const getElapsedSeconds = useCallback(() => {
    return Math.floor((Date.now() - startTime) / 1000);
  }, [startTime]);

  const updateFactor = useCallback(
    (id: string, field: keyof Factor, value: number) => {
      setFactors(prev =>
        prev.map(f => (f.id === id ? { ...f, [field]: value } : f))
      );
    },
    []
  );

  const applySensitivityScenario = useCallback(
    (changes: SensitivityChange[]) => {
      setFactors(prev => applySensitivityChanges(prev, changes));
    },
    []
  );

  const handleExportPdf = useCallback(() => {
    setActiveTab("results");
    window.setTimeout(() => window.print(), 80);
  }, []);

  const scoreA = calcWeightedScore(factors, "scoreA");
  const scoreB = calcWeightedScore(factors, "scoreB");
  const maxScore = calcMaxPossible(factors);
  const winner = scoreA > scoreB ? "A" : scoreB > scoreA ? "B" : "tie";
  const sensitivity = useMemo(
    () => buildSensitivityAnalysis(factors),
    [factors]
  );

  const radarData = buildRadarData(factors);
  const matrixSummary = useMemo(() => {
    return factors
      .map(factor => {
        const diff = factor.scoreB - factor.scoreA;
        const lean = diff > 0 ? "Cheyenne" : diff < 0 ? "WVU" : "tied";
        return `${factor.label}: importance ${factor.weight}/5, WVU ${factor.scoreA}/10, Cheyenne ${factor.scoreB}/10, ${lean}.`;
      })
      .join(" ");
  }, [factors]);

  const pctA = Math.round((scoreA / maxScore) * 100);
  const pctB = Math.round((scoreB / maxScore) * 100);

  const groupedFactors = factors.reduce<Record<string, Factor[]>>((acc, f) => {
    if (!acc[f.category]) acc[f.category] = [];
    acc[f.category].push(f);
    return acc;
  }, {});

  // Show name gate until unlocked
  if (!unlocked) {
    return <NameGate onUnlock={() => setUnlocked(true)} />;
  }

  return (
    <div
      className="min-h-screen"
      style={{ background: "#241712", color: "#FFF8F4" }}
    >
      {/* ── Header ── */}
      <header
        className="border-b px-4 py-5 md:px-8"
        style={{ borderColor: "rgba(255,255,255,0.10)" }}
      >
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span
                  className="text-xs font-medium tracking-widest uppercase"
                  style={{
                    color: "#8EAAFF",
                    fontFamily: "'Source Sans 3', sans-serif",
                  }}
                >
                  Career Decision Compass
                </span>
              </div>
              <h1
                className="text-2xl md:text-3xl font-bold leading-tight"
                style={{
                  fontFamily: "'Playfair Display', serif",
                  color: "#FFF8F4",
                }}
              >
                Jan-Lukas's PA Job Decision Matrix
              </h1>
              <p
                className="mt-1 text-sm"
                style={{
                  color: "rgba(255,248,244,0.6)",
                  fontFamily: "'Source Sans 3', sans-serif",
                }}
              >
                Adjust importance weights and scores to see which offer aligns
                with your values.
              </p>
            </div>

            {/* Right side: timer + export + mobile tab switcher */}
            <div className="flex flex-row sm:flex-col items-start sm:items-end gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <SessionTimer startTime={startTime} />
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="no-print px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-160 active:scale-97"
                  style={{
                    background: "rgba(40,96,232,0.14)",
                    border: "1px solid rgba(40,96,232,0.30)",
                    color: "#8EAAFF",
                    fontFamily: "'Source Sans 3', sans-serif",
                  }}
                >
                  Export PDF
                </button>
              </div>
              {/* Mobile tab switcher */}
              <div
                className="no-print flex md:hidden rounded-lg overflow-hidden border"
                style={{ borderColor: "rgba(40,96,232,0.26)" }}
              >
                {(["matrix", "results"] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className="px-3 py-2 text-xs font-medium transition-colors"
                    style={{
                      background: activeTab === tab ? "#2860E8" : "transparent",
                      color:
                        activeTab === tab ? "#FFFFFF" : "rgba(255,248,244,0.6)",
                      fontFamily: "'Source Sans 3', sans-serif",
                    }}
                  >
                    {tab === "matrix" ? "Matrix" : "Results"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Job labels */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
            <div
              className="rounded-lg px-3 py-2 border"
              style={{
                background: "rgba(14,111,120,0.12)",
                borderColor: "rgba(14,111,120,0.3)",
              }}
            >
              <div
                className="text-xs mb-0.5"
                style={{
                  color: "#0E6F78",
                  fontFamily: "'Source Sans 3', sans-serif",
                }}
              >
                Option A
              </div>
              <div
                className="text-sm font-semibold leading-tight"
                style={{
                  fontFamily: "'Playfair Display', serif",
                  color: "#FFF8F4",
                }}
              >
                WVU Medicine
              </div>
              <div
                className="text-xs"
                style={{ color: "rgba(255,248,244,0.5)" }}
              >
                Hospitalist · Buckhannon, WV
              </div>
            </div>
            <div
              className="rounded-lg px-3 py-2 border"
              style={{
                background: "rgba(200,132,47,0.12)",
                borderColor: "rgba(200,132,47,0.34)",
              }}
            >
              <div
                className="text-xs mb-0.5"
                style={{
                  color: "#C8842F",
                  fontFamily: "'Source Sans 3', sans-serif",
                }}
              >
                Option B
              </div>
              <div
                className="text-sm font-semibold leading-tight"
                style={{
                  fontFamily: "'Playfair Display', serif",
                  color: "#FFF8F4",
                }}
              >
                Urgent Care
              </div>
              <div
                className="text-xs"
                style={{ color: "rgba(255,248,244,0.5)" }}
              >
                Days Only · Cheyenne, WY
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ── Body ── */}
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-6">
        <div className="flex flex-col md:flex-row gap-6">
          {/* ── Left: Factor Matrix ── */}
          <div
            className={`flex-1 min-w-0 ${activeTab === "results" ? "hidden md:block" : ""}`}
          >
            {(Object.keys(groupedFactors) as Factor["category"][]).map(
              (cat, catIdx) => (
                <div
                  key={cat}
                  className="mb-6 animate-fade-up"
                  style={{ animationDelay: `${catIdx * 60}ms` }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ background: CATEGORY_COLORS[cat] }}
                    />
                    <span
                      className="text-xs font-semibold tracking-widest uppercase"
                      style={{
                        color: CATEGORY_COLORS[cat],
                        fontFamily: "'Source Sans 3', sans-serif",
                      }}
                    >
                      {CATEGORY_LABELS[cat]}
                    </span>
                  </div>

                  <div className="flex flex-col gap-3">
                    {groupedFactors[cat].map((factor, fIdx) => (
                      <div
                        key={factor.id}
                        className="factor-card p-4 animate-fade-up"
                        style={{
                          animationDelay: `${catIdx * 60 + fIdx * 40}ms`,
                        }}
                      >
                        {/* Factor header */}
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex-1 min-w-0">
                            <div
                              className="font-semibold text-sm leading-snug"
                              style={{
                                fontFamily: "'Playfair Display', serif",
                                color: "#FFF8F4",
                              }}
                            >
                              {factor.label}
                            </div>
                            <div
                              className="text-xs mt-0.5 leading-relaxed"
                              style={{ color: "rgba(255,248,244,0.5)" }}
                            >
                              {factor.description}
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span
                              className="text-xs"
                              style={{
                                color: "rgba(255,248,244,0.4)",
                                fontFamily: "'Source Sans 3', sans-serif",
                              }}
                            >
                              Importance
                            </span>
                            <WeightDots
                              value={factor.weight}
                              onChange={v =>
                                updateFactor(factor.id, "weight", v)
                              }
                            />
                          </div>
                        </div>

                        {/* Score sliders */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <ScoreSlider
                            value={factor.scoreA}
                            onChange={v => updateFactor(factor.id, "scoreA", v)}
                            color="#0E6F78"
                            label="Option A (WVU)"
                          />
                          <ScoreSlider
                            value={factor.scoreB}
                            onChange={v => updateFactor(factor.id, "scoreB", v)}
                            color="#C8842F"
                            label="Option B (Cheyenne)"
                          />
                        </div>

                        {/* Reflective prompt toggle */}
                        <button
                          className="mt-3 text-xs flex items-center gap-1.5 transition-colors"
                          style={{
                            color:
                              activePrompt === factor.id
                                ? "#8EAAFF"
                                : "rgba(142,170,255,0.55)",
                            fontFamily: "'Source Sans 3', sans-serif",
                          }}
                          onClick={() =>
                            setActivePrompt(
                              activePrompt === factor.id ? null : factor.id
                            )
                          }
                        >
                          <span>{activePrompt === factor.id ? "▾" : "▸"}</span>
                          Reflective prompt
                        </button>

                        {activePrompt === factor.id && (
                          <div className="prompt-card mt-2 px-3 py-2.5 animate-fade-up">
                            <p
                              className="text-sm italic leading-relaxed"
                              style={{
                                color: "rgba(255,248,244,0.8)",
                                fontFamily: "'Playfair Display', serif",
                              }}
                            >
                              "{factor.prompt}"
                            </p>
                            <AIMicroPrompt
                              location="weighted_factor"
                              variant="dark"
                              title="Claude micro-prompt"
                              buttonLabel="Generate one neutral factor prompt"
                              context={{
                                phase: "Weighted matrix factor reflection",
                                focus: factor.label,
                                currentQuestion: factor.prompt,
                                matrixSummary: `${factor.label}: importance ${factor.weight}/5, WVU ${factor.scoreA}/10, Cheyenne ${factor.scoreB}/10. Current weighted totals are WVU ${scoreA.toFixed(1)}/10 and Cheyenne ${scoreB.toFixed(1)}/10.`,
                              }}
                              style={{ marginTop: "0.875rem" }}
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )
            )}

            {/* Gut Check Section */}
            <div
              className="rounded-xl p-5 border mb-6"
              style={{
                background: "rgba(40,96,232,0.06)",
                borderColor: "rgba(40,96,232,0.22)",
              }}
            >
              <h2
                className="text-lg font-bold mb-1"
                style={{
                  fontFamily: "'Playfair Display', serif",
                  color: "#8EAAFF",
                }}
              >
                The Gut Check
              </h2>
              <p
                className="text-sm leading-relaxed mb-3"
                style={{ color: "rgba(255,248,244,0.65)" }}
              >
                Strip away the weights and numbers for a moment.
              </p>
              <div className="flex flex-col gap-2.5">
                {[
                  "When you imagine calling your mom to say you accepted an offer — which call feels lighter to make?",
                  'Don\'t think about it: when I say "Buckhannon," what happens in your body? Now "Fort Collins" — what happens?',
                  "If you couldn't make a bad decision — that either path works out fine — which one would you choose?",
                  "What would you need to hear from the other offer to change your mind? Do you actually believe that's possible?",
                ].map((q, i) => (
                  <div
                    key={i}
                    className="prompt-card px-3 py-2.5"
                    style={{ animationDelay: `${i * 50}ms` }}
                  >
                    <p
                      className="text-sm italic leading-relaxed"
                      style={{
                        color: "rgba(255,248,244,0.8)",
                        fontFamily: "'Playfair Display', serif",
                      }}
                    >
                      "{q}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Right: Results Panel ── */}
          <div
            className={`md:w-80 lg:w-96 shrink-0 ${activeTab === "matrix" ? "hidden md:block" : ""}`}
          >
            <div className="md:sticky md:top-6">
              <div className="result-panel p-5 mb-4">
                <h2
                  className="text-base font-bold mb-4"
                  style={{
                    fontFamily: "'Playfair Display', serif",
                    color: "#8EAAFF",
                  }}
                >
                  Live Results
                </h2>

                {/* Score comparison */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                  {[
                    {
                      label: "WVU Medicine",
                      score: scoreA,
                      pct: pctA,
                      color: "#0E6F78",
                      tag: "A",
                    },
                    {
                      label: "Cheyenne UC",
                      score: scoreB,
                      pct: pctB,
                      color: "#C8842F",
                      tag: "B",
                    },
                  ].map(opt => (
                    <div
                      key={opt.tag}
                      className="rounded-lg p-3 text-center relative"
                      style={{
                        background: "rgba(255,255,255,0.04)",
                        border: `1px solid ${opt.color}30`,
                      }}
                    >
                      {winner === opt.tag && (
                        <div
                          className="winner-badge absolute -top-2 left-1/2 -translate-x-1/2 text-xs px-2 py-0.5 rounded-full whitespace-nowrap"
                          style={{ fontSize: "10px" }}
                        >
                          Leading
                        </div>
                      )}
                      <div
                        className="text-3xl font-bold mt-1"
                        style={{ color: opt.color }}
                      >
                        <AnimatedScore value={opt.score} />
                      </div>
                      <div
                        className="text-xs mt-0.5"
                        style={{ color: "rgba(255,248,244,0.5)" }}
                      >
                        / 10.0 weighted
                      </div>
                      <div
                        className="text-xs font-medium mt-1"
                        style={{
                          color: opt.color,
                          fontFamily: "'Source Sans 3', sans-serif",
                        }}
                      >
                        {opt.label}
                      </div>
                      <div className="score-bar mt-2">
                        <div
                          className="score-bar-fill"
                          style={{
                            width: `${opt.pct}%`,
                            background: opt.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Winner statement */}
                <div
                  className="rounded-lg p-3 text-center mb-5"
                  style={{
                    background:
                      winner === "tie"
                        ? "rgba(255,255,255,0.04)"
                        : winner === "A"
                          ? "rgba(14,111,120,0.12)"
                          : "rgba(200,132,47,0.12)",
                    border:
                      winner === "tie"
                        ? "1px solid rgba(255,255,255,0.1)"
                        : winner === "A"
                          ? "1px solid rgba(14,111,120,0.3)"
                          : "1px solid rgba(200,132,47,0.34)",
                  }}
                >
                  {winner === "tie" ? (
                    <p
                      className="text-sm italic"
                      style={{
                        color: "rgba(255,248,244,0.7)",
                        fontFamily: "'Playfair Display', serif",
                      }}
                    >
                      It's a tie — your gut is the tiebreaker.
                    </p>
                  ) : (
                    <p
                      className="text-sm"
                      style={{
                        color: winner === "A" ? "#72C7BD" : "#F7A768",
                        fontFamily: "'Playfair Display', serif",
                      }}
                    >
                      <span className="font-semibold italic">
                        {winner === "A"
                          ? "WVU Medicine"
                          : "Cheyenne Urgent Care"}
                      </span>{" "}
                      scores higher with your current weights.
                    </p>
                  )}
                </div>

                {/* Radar Chart */}
                <div>
                  <div
                    className="text-xs font-semibold tracking-widest uppercase mb-3"
                    style={{
                      color: "rgba(255,248,244,0.4)",
                      fontFamily: "'Source Sans 3', sans-serif",
                    }}
                  >
                    Factor Comparison
                  </div>
                  <ResponsiveContainer width="100%" height={220}>
                    <RadarChart
                      data={radarData}
                      margin={{ top: 5, right: 20, bottom: 5, left: 20 }}
                    >
                      <PolarGrid stroke="rgba(255,248,244,0.08)" />
                      <PolarAngleAxis
                        dataKey="subject"
                        tick={{
                          fill: "rgba(255,248,244,0.45)",
                          fontSize: 9,
                          fontFamily: "'Source Sans 3', sans-serif",
                        }}
                      />
                      <Radar
                        name="WVU Medicine"
                        dataKey="WVU"
                        stroke="#0E6F78"
                        fill="#0E6F78"
                        fillOpacity={0.18}
                        strokeWidth={1.5}
                      />
                      <Radar
                        name="Cheyenne UC"
                        dataKey="Cheyenne"
                        stroke="#C8842F"
                        fill="#C8842F"
                        fillOpacity={0.18}
                        strokeWidth={1.5}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "#2B201B",
                          border: "1px solid rgba(255,255,255,0.12)",
                          borderRadius: "8px",
                          color: "#FFF8F4",
                          fontSize: "12px",
                          fontFamily: "'Source Sans 3', sans-serif",
                        }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                  <div className="flex items-center justify-center gap-4 mt-1">
                    {[
                      { color: "#0E6F78", label: "WVU Medicine (A)" },
                      { color: "#C8842F", label: "Cheyenne UC (B)" },
                    ].map(l => (
                      <div key={l.label} className="flex items-center gap-1.5">
                        <div
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ background: l.color }}
                        />
                        <span
                          className="text-xs"
                          style={{ color: "rgba(255,248,244,0.5)" }}
                        >
                          {l.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <SensitivityAnalysisPanel
                analysis={sensitivity}
                onApplyChanges={applySensitivityScenario}
              />

              <AIMicroPrompt
                location="weighted_results"
                variant="dark"
                title="Claude micro-prompt"
                buttonLabel="Generate a neutral matrix question"
                context={{
                  phase: "Weighted matrix live results",
                  focus:
                    "Noticing which inputs may be carrying the decision without treating the score as a verdict",
                  matrixSummary: `Current weighted totals are WVU ${scoreA.toFixed(1)}/10 and Cheyenne ${scoreB.toFixed(1)}/10. Current result is ${winner === "tie" ? "a tie" : winner === "A" ? "WVU leading" : "Cheyenne leading"}. ${matrixSummary}`,
                }}
                style={{ marginTop: "1rem", marginBottom: "1rem" }}
              />

              {/* Per-factor breakdown */}
              <div className="result-panel p-5 mt-4">
                <h3
                  className="text-sm font-bold mb-3"
                  style={{
                    fontFamily: "'Playfair Display', serif",
                    color: "#8EAAFF",
                  }}
                >
                  Factor Breakdown
                </h3>
                <div className="flex flex-col gap-2">
                  {factors.map(f => {
                    const diff = f.scoreB - f.scoreA;
                    return (
                      <div key={f.id} className="flex items-center gap-2">
                        <div
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ background: CATEGORY_COLORS[f.category] }}
                        />
                        <div className="flex-1 min-w-0">
                          <div
                            className="text-xs truncate"
                            style={{ color: "rgba(255,248,244,0.7)" }}
                          >
                            {f.label}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className="text-xs tabular-nums"
                            style={{
                              color: "#0E6F78",
                              fontFamily: "'DM Mono', monospace",
                              minWidth: "1.5rem",
                              textAlign: "right",
                            }}
                          >
                            {f.scoreA}
                          </span>
                          <span
                            className="text-xs"
                            style={{
                              color:
                                diff > 0
                                  ? "#C8842F"
                                  : diff < 0
                                    ? "#0E6F78"
                                    : "rgba(255,248,244,0.3)",
                              fontFamily: "'DM Mono', monospace",
                              minWidth: "2rem",
                              textAlign: "center",
                            }}
                          >
                            {diff > 0 ? `+${diff}` : diff === 0 ? "=" : diff}
                          </span>
                          <span
                            className="text-xs tabular-nums"
                            style={{
                              color: "#C8842F",
                              fontFamily: "'DM Mono', monospace",
                              minWidth: "1.5rem",
                            }}
                          >
                            {f.scoreB}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div
                  className="mt-3 pt-3 flex items-center justify-between"
                  style={{ borderTop: "1px solid rgba(255,255,255,0.10)" }}
                >
                  <span
                    className="text-xs"
                    style={{ color: "rgba(255,248,244,0.4)" }}
                  >
                    Weighted Total
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-sm font-semibold tabular-nums"
                      style={{
                        color: "#0E6F78",
                        fontFamily: "'DM Mono', monospace",
                      }}
                    >
                      {scoreA.toFixed(1)}
                    </span>
                    <span
                      className="text-xs"
                      style={{ color: "rgba(255,248,244,0.3)" }}
                    >
                      vs
                    </span>
                    <span
                      className="text-sm font-semibold tabular-nums"
                      style={{
                        color: "#C8842F",
                        fontFamily: "'DM Mono', monospace",
                      }}
                    >
                      {scoreB.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>

              {/* AI Analysis Panel */}
              <AIAnalysisPanel
                factors={factors}
                sessionDurationSeconds={getElapsedSeconds()}
                weightedScoreA={scoreA}
                weightedScoreB={scoreB}
              />

              {/* Reset hint */}
              <p
                className="text-center text-xs mt-3"
                style={{
                  color: "rgba(255,248,244,0.25)",
                  fontFamily: "'Source Sans 3', sans-serif",
                }}
              >
                Adjust any slider or importance dot above to see results update
                live.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer
        className="border-t mt-8 px-4 py-5 text-center"
        style={{ borderColor: "rgba(255,255,255,0.10)" }}
      >
        <p
          className="text-xs italic"
          style={{
            color: "rgba(255,248,244,0.3)",
            fontFamily: "'Playfair Display', serif",
          }}
        >
          "The numbers tell you what you already know. The gut tells you what
          you haven't said yet."
        </p>
        <p
          className="text-xs mt-1"
          style={{
            color: "rgba(255,248,244,0.2)",
            fontFamily: "'Source Sans 3', sans-serif",
          }}
        >
          Made with care for Jan-Lukas · University of Charleston PA Class of
          2026
        </p>
      </footer>
    </div>
  );
}
