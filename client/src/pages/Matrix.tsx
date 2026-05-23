/**
 * The Reflection — Post-Prelude Debrief
 *
 * Philosophy: This is NOT a scoring system. It is a contemplative companion
 * to the Prelude's fast-brain signal. The power is in the convergence,
 * divergence, hesitation, grief, and relief between fast and slow.
 *
 * What this layer surfaces:
 *  - Comparative emotional salience (which option feels more alive)
 *  - Reversibility & optionality (asymmetric risk)
 *  - Regret asymmetry (Bezos 80-year-old frame)
 *  - Identity congruence (which version of you is more you)
 *  - Micro-grief (which disappearance hits harder)
 *  - Pre-mortem (what would have gone wrong)
 *  - Jonathan's Jewels at the right moments
 *
 * What this layer deliberately avoids:
 *  - Numerical scoring or dashboards
 *  - "Winner" language
 *  - False precision
 *  - Implying the tool solved the decision
 *
 * Typography: Fraunces (display) + IBM Plex Sans (body)
 * Color: Open Evidence palette
 */

import { useState } from "react";
import { useLocation } from "wouter";
import { AIMicroPrompt } from "@/components/AIMicroPrompt";

const OPTIONS = {
  a: { label: "WVU Medicine", sublabel: "Hospitalist · Buckhannon, WV", color: "#0E6F78", colorDim: "rgba(14,111,120,0.10)" },
  b: { label: "Cheyenne UC", sublabel: "Urgent Care · Days Only · Cheyenne, WY", color: "#C8842F", colorDim: "rgba(200,132,47,0.12)" },
};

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
    padding: "clamp(1.25rem, 4vw, 2rem) 1rem 4rem",
    boxSizing: "border-box" as const,
  },
  inner: {
    width: "100%",
    maxWidth: "600px",
  },
  label: {
    fontFamily: F.mono,
    fontSize: "0.62rem",
    letterSpacing: "0.14em",
    textTransform: "uppercase" as const,
    color: C.cobaltDark,
    marginBottom: "0.375rem",
    display: "block",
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
    fontSize: "clamp(1.1rem, 3.5vw, 1.35rem)",
    fontWeight: 600,
    color: C.text,
    lineHeight: 1.25,
    margin: "0 0 0.5rem",
  },
  h3: {
    fontFamily: F.display,
    fontSize: "1rem",
    fontWeight: 600,
    color: C.text,
    margin: "0 0 0.75rem",
  },
  body: {
    fontFamily: F.body,
    fontSize: "0.92rem",
    color: C.textMuted,
    lineHeight: 1.7,
    margin: "0 0 0.875rem",
  },
  muted: {
    fontFamily: F.body,
    fontSize: "0.82rem",
    color: C.textDim,
    lineHeight: 1.6,
    margin: 0,
  },
  card: {
    background: "#FFFFFF",
    border: `1px solid ${C.border}`,
    borderRadius: "1rem",
    padding: "clamp(1.125rem, 4vw, 1.5rem)",
    marginBottom: "1.25rem",
  },
  btn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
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
    display: "block",
  },
  jewelText: {
    fontFamily: F.display,
    fontStyle: "italic" as const,
    fontSize: "0.9rem",
    color: "rgba(20,20,20,0.78)",
    lineHeight: 1.75,
    margin: 0,
  },
};

function Jewel({ text, label = "Jonathan's Jewel" }: { text: React.ReactNode; label?: string }) {
  return (
    <div style={S.jewel}>
      <span style={S.jewelLabel}>{label}</span>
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
      body: "A classic Stroop task creates interference when one automatic process competes with another. The color section asks for the font color first, then the sprint uses speed, distraction, occasional button inversion, and forced choice to reduce over-editing and show where hesitation or ease appears.",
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
    <div style={{ background: "#FFFFFF", border: `1px solid ${C.border}`, borderRadius: "1rem", padding: "1.5rem", marginBottom: "1.5rem" }}>
      <h3 style={{ fontFamily: F.display, fontSize: "1rem", fontWeight: 600, color: C.text, marginBottom: "0.625rem" }}>
        What was included, and why
      </h3>
      <p style={{ ...S.muted, fontSize: "0.8rem", marginBottom: "1rem" }}>
        This is not trying to prove the right answer. It is trying to show where your attention, body, language, and reasoning converge or diverge.
      </p>
      {rows.map(row => (
        <div key={row.title} style={{ marginBottom: "0.85rem" }}>
          <div style={{ fontFamily: F.body, fontWeight: 600, fontSize: "0.82rem", color: C.text, marginBottom: "0.2rem" }}>
            {row.title}
          </div>
          <p style={{ fontFamily: F.body, fontSize: "0.8rem", color: C.textMuted, lineHeight: 1.65, margin: 0 }}>
            {row.body}
          </p>
        </div>
      ))}
    </div>
  );
}

function OptionPicker({
  question,
  value,
  onChange,
  note,
}: {
  question: string;
  value: "a" | "b" | null;
  onChange: (v: "a" | "b") => void;
  note?: string;
}) {
  return (
    <div style={{ marginBottom: "1.25rem" }}>
      <p style={{ fontFamily: F.display, fontStyle: "italic", fontSize: "0.92rem", color: C.text, lineHeight: 1.65, marginBottom: "0.75rem" }}>
        {question}
      </p>
      <div className="option-btn-row" style={{ display: "flex", gap: "0.75rem" }}>
        {(["a", "b"] as const).map(opt => (
          <button key={opt} onClick={() => onChange(opt)} style={{
            flex: 1,
            padding: "0.875rem 0.75rem",
            borderRadius: "0.75rem",
            border: `1.5px solid ${value === opt ? OPTIONS[opt].color : C.border}`,
            background: value === opt ? OPTIONS[opt].colorDim : "transparent",
            color: value === opt ? OPTIONS[opt].color : C.textMuted,
            fontFamily: F.body,
            fontWeight: value === opt ? 500 : 400,
            fontSize: "0.85rem",
            cursor: "pointer",
            transition: "all 160ms ease",
            textAlign: "center" as const,
            minHeight: "48px",
          }}>
            <div style={{ fontFamily: F.mono, fontSize: "0.55rem", letterSpacing: "0.1em", textTransform: "uppercase" as const, opacity: 0.4, marginBottom: "0.2rem" }}>
              {opt === "a" ? "A" : "B"}
            </div>
            {OPTIONS[opt].label}
          </button>
        ))}
      </div>
      {note && <p style={{ ...S.muted, fontSize: "0.78rem", marginTop: "0.5rem", fontStyle: "italic" }}>{note}</p>}
    </div>
  );
}

function ScaleSlider({
  label,
  value,
  onChange,
  leftLabel,
  rightLabel,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  leftLabel: string;
  rightLabel: string;
}) {
  return (
    <div style={{ marginBottom: "1.25rem" }}>
      <p style={{ fontFamily: F.display, fontStyle: "italic", fontSize: "0.9rem", color: C.text, marginBottom: "0.5rem", lineHeight: 1.55 }}>
        {label}
      </p>
      <input type="range" min={1} max={10} value={value}
        onChange={e => onChange(Number(e.target.value))}
        style={{ width: "100%", accentColor: C.cobalt }} />
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "0.25rem" }}>
        <span style={{ fontFamily: F.mono, fontSize: "0.62rem", color: C.textDim }}>{leftLabel}</span>
        <span style={{ fontFamily: F.mono, fontSize: "0.7rem", color: C.cobaltDark, fontWeight: 600 }}>{value}</span>
        <span style={{ fontFamily: F.mono, fontSize: "0.62rem", color: C.textDim }}>{rightLabel}</span>
      </div>
    </div>
  );
}

function TextPrompt({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  return (
    <div style={{ marginBottom: "1.25rem" }}>
      <p style={{ fontFamily: F.display, fontStyle: "italic", fontSize: "0.9rem", color: C.text, marginBottom: "0.5rem", lineHeight: 1.55 }}>
        {label}
      </p>
      <textarea value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder || "Write freely..."}
        style={{
          width: "100%", minHeight: "80px",
          background: C.cream, border: `1px solid ${C.border}`,
          borderRadius: "0.5rem", padding: "0.75rem",
          color: C.text, fontFamily: F.body, fontSize: "0.88rem",
          lineHeight: 1.65, resize: "vertical", outline: "none",
          boxSizing: "border-box" as const,
        }} />
    </div>
  );
}

type Section = "body" | "emotional" | "reversibility" | "regret" | "identity" | "grief" | "premortem" | "reading";

export default function Matrix() {
  const [, navigate] = useLocation();
  const [activeSection, setActiveSection] = useState<Section>("body");

  // Body signal
  const [bodySignal, setBodySignal] = useState<"a" | "b" | null>(null);
  const [bodyIntensity, setBodyIntensity] = useState(5);
  const [bodyNote, setBodyNote] = useState("");

  // Emotional salience
  const [emotionalAlive, setEmotionalAlive] = useState<"a" | "b" | null>(null);
  const [emotionalDread, setEmotionalDread] = useState<"a" | "b" | null>(null);
  const [emotionalExpansive, setEmotionalExpansive] = useState<"a" | "b" | null>(null);
  const [emotionalNote, setEmotionalNote] = useState("");

  // Reversibility
  const [reversibilityA, setReversibilityA] = useState(5);
  const [reversibilityB, setReversibilityB] = useState(5);
  const [optionalityNote, setOptionalityNote] = useState("");

  // Regret asymmetry
  const [regret80, setRegret80] = useState<"a" | "b" | null>(null);
  const [regretNote, setRegretNote] = useState("");

  // Identity
  const [identityFit, setIdentityFit] = useState<"a" | "b" | null>(null);
  const [identityNote, setIdentityNote] = useState("");

  // Micro-grief
  const [griefVanish, setGriefVanish] = useState<"a" | "b" | null>(null);
  const [griefNote, setGriefNote] = useState("");

  // Pre-mortem
  const [premortA, setPremortA] = useState("");
  const [premortB, setPremortB] = useState("");

  // Reading
  const [sealBroken, setSealBroken] = useState(false);

  const SECTIONS: { id: Section; label: string; shortLabel: string }[] = [
    { id: "body", label: "Body Signal", shortLabel: "Body" },
    { id: "emotional", label: "Emotional Salience", shortLabel: "Emotion" },
    { id: "reversibility", label: "Reversibility", shortLabel: "Reversibility" },
    { id: "regret", label: "Regret Asymmetry", shortLabel: "Regret" },
    { id: "identity", label: "Identity Congruence", shortLabel: "Identity" },
    { id: "grief", label: "Micro-Grief", shortLabel: "Grief" },
    { id: "premortem", label: "Pre-Mortem", shortLabel: "Pre-Mortem" },
    { id: "reading", label: "The Reading", shortLabel: "Reading" },
  ];

  const sectionIdx = SECTIONS.findIndex(s => s.id === activeSection);

  const advance = () => {
    if (sectionIdx < SECTIONS.length - 1) {
      setActiveSection(SECTIONS[sectionIdx + 1].id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const back = () => {
    if (sectionIdx > 0) {
      setActiveSection(SECTIONS[sectionIdx - 1].id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Derive a soft reading — not a score, just a pattern
  const signals: Record<"a" | "b", number> = { a: 0, b: 0 };
  const picks: Array<"a" | "b" | null> = [bodySignal, emotionalAlive, emotionalExpansive, regret80, identityFit, griefVanish];
  picks.forEach(p => { if (p) signals[p]++; });
  if (emotionalDread === "a") signals.b++;
  if (emotionalDread === "b") signals.a++;
  const totalSignals = signals.a + signals.b;
  const signalA = totalSignals > 0 ? Math.round((signals.a / totalSignals) * 100) : 50;
  const signalB = 100 - signalA;
  const softLean: "a" | "b" | "even" = signals.a > signals.b ? "a" : signals.b > signals.a ? "b" : "even";
  const currentSection = SECTIONS[sectionIdx] ?? SECTIONS[0];
  const sectionQuestion: Record<Section, string> = {
    body: "What physical signal appears before analysis?",
    emotional: "Which future feels more alive, expansive, or quietly contracting?",
    reversibility: "Which path preserves optionality, and how much does that matter?",
    regret: "Which not-taken path would still be personally meaningful later?",
    identity: "Which clinician identity feels more congruent over time?",
    grief: "Which disappearance would feel more personal?",
    premortem: "What would have gone quietly wrong 18 months from now?",
    reading: "How should Jan-Lukas read the pattern without turning it into a verdict?",
  };
  const reflectionResponseSummary = [
    bodySignal ? `Body signal: ${OPTIONS[bodySignal].label}.` : "Body signal not selected.",
    `Body clarity: ${bodyIntensity}/10.`,
    emotionalAlive ? `Aliveness: ${OPTIONS[emotionalAlive].label}.` : "Aliveness not selected.",
    emotionalDread ? `Dread: ${OPTIONS[emotionalDread].label}.` : "Dread not selected.",
    emotionalExpansive ? `Expansion: ${OPTIONS[emotionalExpansive].label}.` : "Expansion not selected.",
    `Reversibility: ${OPTIONS.a.label} ${reversibilityA}/10, ${OPTIONS.b.label} ${reversibilityB}/10.`,
    regret80 ? `80-year regret: ${OPTIONS[regret80].label}.` : "80-year regret not selected.",
    identityFit ? `Identity fit: ${OPTIONS[identityFit].label}.` : "Identity fit not selected.",
    griefVanish ? `Micro-grief: ${OPTIONS[griefVanish].label}.` : "Micro-grief not selected.",
    softLean === "even" ? "Overall soft lean is even." : `Overall soft lean: ${OPTIONS[softLean].label}.`,
  ].join(" ");

  return (
    <div style={S.page}>
      <div style={S.inner}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <button onClick={() => navigate("/")} style={{ ...S.btnGhost, marginBottom: "1rem", fontSize: "0.78rem" }}>
            ← Return to Prelude
          </button>
          <span style={S.label}>The Reflection</span>
          <h1 style={S.h1}>What does the slow brain notice?</h1>
          <p style={{ fontFamily: F.body, fontSize: "0.82rem", color: C.textDim, fontStyle: "italic", lineHeight: 1.6 }}>
            This is not a scoring system. There is no winner. The power is in what converges — and what doesn't — with what surfaced in the Prelude.
          </p>
        </div>

        {/* Section nav */}
        <div style={{ display: "flex", gap: "0.375rem", flexWrap: "wrap" as const, marginBottom: "2rem", justifyContent: "center" }}>
          {SECTIONS.map((s, i) => (
            <button key={s.id} onClick={() => { setActiveSection(s.id); window.scrollTo({ top: 0, behavior: "smooth" }); }} style={{
              padding: "0.375rem 0.75rem",
              borderRadius: "2rem",
              border: `1px solid ${activeSection === s.id ? C.cobalt : C.border}`,
              background: activeSection === s.id ? C.cobaltDim : "transparent",
              color: activeSection === s.id ? C.cobaltDark : i < sectionIdx ? C.textMuted : C.textDim,
              fontFamily: F.body,
              fontSize: "0.78rem",
              cursor: "pointer",
              transition: "all 160ms ease",
              minHeight: "32px",
            }}>
              {s.shortLabel}
            </button>
          ))}
        </div>

        <AIMicroPrompt
          location={activeSection === "reading" ? "reflection_reading" : "reflection_section"}
          title="Claude micro-prompt"
          buttonLabel="Generate one neutral reflection prompt"
          context={{
            phase: currentSection.label,
            focus: sectionQuestion[activeSection],
            currentQuestion: sectionQuestion[activeSection],
            responseSummary: reflectionResponseSummary,
          }}
          style={{ marginBottom: "1.25rem" }}
        />

        {/* ── BODY SIGNAL ── */}
        {activeSection === "body" && (
          <div className="animate-fade-up">
            <div style={S.card}>
              <span style={S.label}>§ I — Before the Analysis</span>
              <h2 style={S.h2}>Body Signal</h2>
              <p style={{ ...S.body }}>
                Before any deliberation — when you hear the name of each option, what happens in your body? Not what you think. What you feel.
              </p>
              <OptionPicker
                question="When you say the name of each option out loud — which one produces a subtle opening, rather than a tightening?"
                value={bodySignal}
                onChange={setBodySignal}
                note="Not the 'right' answer. The physical one."
              />
              <ScaleSlider
                label="How clear was that signal? (1 = barely perceptible · 10 = unmistakable)"
                value={bodyIntensity}
                onChange={setBodyIntensity}
                leftLabel="Barely there"
                rightLabel="Unmistakable"
              />
              <TextPrompt
                label="Describe the sensation, if anything came up."
                value={bodyNote}
                onChange={setBodyNote}
                placeholder="Tightness, lightness, warmth, contraction..."
              />
            </div>
            <Jewel text={
              <>
                "Remember why you show up. It's easy to focus on the <em>what</em>. But ask yourself: <strong>why are you showing up?</strong> Not for the paycheck. The answer to that question is the only compass that doesn't break."
              </>
            } />
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button style={S.btn} onClick={advance}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1.02)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}>
                Emotional Salience →
              </button>
            </div>
          </div>
        )}

        {/* ── EMOTIONAL SALIENCE ── */}
        {activeSection === "emotional" && (
          <div className="animate-fade-up">
            <div style={S.card}>
              <span style={S.label}>§ II — Emotional Salience</span>
              <h2 style={S.h2}>Which option feels more alive?</h2>
              <p style={{ ...S.body }}>
                Not better. Not smarter. Not more impressive. More <em>alive</em>.
              </p>
              <OptionPicker
                question="Which option, when you imagine yourself in it, produces a sense of aliveness — expansion, curiosity, energy?"
                value={emotionalAlive}
                onChange={setEmotionalAlive}
              />
              <OptionPicker
                question="Which option produces the most dread — not fear of difficulty, but a quiet sense of contraction?"
                value={emotionalDread}
                onChange={setEmotionalDread}
                note="Dread and difficulty are different things. Dread is directional."
              />
              <OptionPicker
                question="Which future feels more expansive — not easier, not safer, but more open?"
                value={emotionalExpansive}
                onChange={setEmotionalExpansive}
              />
              <TextPrompt
                label="What does the emotional pattern across these three questions tell you?"
                value={emotionalNote}
                onChange={setEmotionalNote}
              />
            </div>
            <Jewel label="Jonathan's Jewel — Capacity vs. Image" text={
              <>
                "Do not build a life that photographs well but leaves you emotionally exhausted to maintain it. A meaningful life has to match your actual human capacity — not just your ambition."
              </>
            } />
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button style={S.btnGhost} onClick={back}>← Back</button>
              <button style={S.btn} onClick={advance}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1.02)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}>
                Reversibility →
              </button>
            </div>
          </div>
        )}

        {/* ── REVERSIBILITY ── */}
        {activeSection === "reversibility" && (
          <div className="animate-fade-up">
            <div style={S.card}>
              <span style={S.label}>§ III — Reversibility & Optionality</span>
              <h2 style={S.h2}>Which door stays open?</h2>
              <p style={{ ...S.body }}>
                Not every decision is equally reversible. Some doors, once walked through, stay open. Others close. This is not about fear — it is about asymmetric risk.
              </p>
              <ScaleSlider
                label={`If you take ${OPTIONS.a.label} and it isn't right — how easy is it to course-correct in 2 years?`}
                value={reversibilityA}
                onChange={setReversibilityA}
                leftLabel="Very hard to undo"
                rightLabel="Easy to pivot"
              />
              <ScaleSlider
                label={`If you take ${OPTIONS.b.label} and it isn't right — how easy is it to course-correct in 2 years?`}
                value={reversibilityB}
                onChange={setReversibilityB}
                leftLabel="Very hard to undo"
                rightLabel="Easy to pivot"
              />
              <div style={{ background: C.cream, borderRadius: "0.75rem", padding: "1rem", marginBottom: "1rem" }}>
                <p style={{ fontFamily: F.display, fontStyle: "italic", fontSize: "0.88rem", color: C.textMuted, margin: 0, lineHeight: 1.7 }}>
                  The inpatient experience you'd build at WVU Medicine is harder to acquire later than urgent care experience. That asymmetry is worth naming — not as a reason to choose, but as a factor in how reversible each path actually is.
                </p>
              </div>
              <TextPrompt
                label="Which option preserves more future optionality — and does that matter to you right now?"
                value={optionalityNote}
                onChange={setOptionalityNote}
              />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button style={S.btnGhost} onClick={back}>← Back</button>
              <button style={S.btn} onClick={advance}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1.02)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}>
                Regret Asymmetry →
              </button>
            </div>
          </div>
        )}

        {/* ── REGRET ASYMMETRY ── */}
        {activeSection === "regret" && (
          <div className="animate-fade-up">
            <div style={S.card}>
              <span style={S.label}>§ IV — Regret Asymmetry</span>
              <h2 style={S.h2}>The 80-year-old test.</h2>
              <p style={{ ...S.body }}>
                Imagine yourself at 80, looking back at this moment. Which choice — if not taken — would you still be thinking about?
              </p>
              <OptionPicker
                question="At 80, which choice — if not taken — generates more regret? Not 'which was harder' or 'which paid more.' Which not-taken path would you still be thinking about?"
                value={regret80}
                onChange={setRegret80}
                note="This question is not about which option is better. It is about which loss is more personal."
              />
              <TextPrompt
                label="What does your 80-year-old self most want you to know right now?"
                value={regretNote}
                onChange={setRegretNote}
                placeholder="Write from that perspective..."
              />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button style={S.btnGhost} onClick={back}>← Back</button>
              <button style={S.btn} onClick={advance}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1.02)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}>
                Identity Congruence →
              </button>
            </div>
          </div>
        )}

        {/* ── IDENTITY ── */}
        {activeSection === "identity" && (
          <div className="animate-fade-up">
            <div style={S.card}>
              <span style={S.label}>§ V — Identity Congruence</span>
              <h2 style={S.h2}>Which version of you is more you?</h2>
              <p style={{ ...S.body }}>
                Not the version that impresses people. Not the version that proves something. The version that, five years in, still recognizes itself.
              </p>
              <OptionPicker
                question="Which role feels more congruent with the clinician you are becoming — not the one you think you should be?"
                value={identityFit}
                onChange={setIdentityFit}
              />
              <TextPrompt
                label="Which version of yourself becomes softer over time? Which becomes harder?"
                value={identityNote}
                onChange={setIdentityNote}
                placeholder="Write about the person you become in each scenario..."
              />
            </div>
            <Jewel text={
              <>
                "We often speak to the <em>what</em>. If we're lucky, we get to the <em>how</em>. But we remain fearful of the <em>why</em>. If you can answer <strong>why</strong> — the how and the what always fall into line."
              </>
            } />
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button style={S.btnGhost} onClick={back}>← Back</button>
              <button style={S.btn} onClick={advance}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1.02)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}>
                Micro-Grief →
              </button>
            </div>
          </div>
        )}

        {/* ── MICRO-GRIEF ── */}
        {activeSection === "grief" && (
          <div className="animate-fade-up">
            <div style={S.card}>
              <span style={S.label}>§ VI — Micro-Grief</span>
              <h2 style={S.h2}>Which disappearance hits harder?</h2>
              <p style={{ ...S.body }}>
                Every decision involves loss. The question is not which option is better — it is which loss is more personal. Grief is directional.
              </p>
              <OptionPicker
                question="If one offer vanished tonight — the email came back 'position filled' — which disappearance would hit your stomach harder?"
                value={griefVanish}
                onChange={setGriefVanish}
                note="Not which you'd be more relieved to lose. Which loss would feel more personal."
              />
              <TextPrompt
                label="What specifically would you be grieving? Name it as precisely as you can."
                value={griefNote}
                onChange={setGriefNote}
                placeholder="The loss of... the possibility of... the version of myself who..."
              />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button style={S.btnGhost} onClick={back}>← Back</button>
              <button style={S.btn} onClick={advance}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1.02)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}>
                Pre-Mortem →
              </button>
            </div>
          </div>
        )}

        {/* ── PRE-MORTEM ── */}
        {activeSection === "premortem" && (
          <div className="animate-fade-up">
            <div style={S.card}>
              <span style={S.label}>§ VII — Pre-Mortem</span>
              <h2 style={S.h2}>What would have gone wrong?</h2>
              <p style={{ ...S.body }}>
                Imagine it is 18 months from now. You took the job — and it did not work out. Not catastrophically. Just quietly wrong. What happened?
              </p>
              <TextPrompt
                label={`You took ${OPTIONS.a.label}. 18 months later, it quietly didn't work. What went wrong?`}
                value={premortA}
                onChange={setPremortA}
                placeholder="The thing I didn't fully account for was..."
              />
              <TextPrompt
                label={`You took ${OPTIONS.b.label}. 18 months later, it quietly didn't work. What went wrong?`}
                value={premortB}
                onChange={setPremortB}
                placeholder="The thing I didn't fully account for was..."
              />
              <div style={{ background: C.cream, borderRadius: "0.75rem", padding: "1rem" }}>
                <p style={{ fontFamily: F.display, fontStyle: "italic", fontSize: "0.88rem", color: C.textMuted, margin: 0, lineHeight: 1.7 }}>
                  The pre-mortem is not about pessimism. It is about surfacing the specific fears that are already operating beneath the surface — naming them so they can be examined rather than avoided.
                </p>
              </div>
            </div>
            <Jewel label="Jonathan's Jewel — The Slow Drift" text={
              <>
                "Most people don't ruin their lives through catastrophe. They drift. Quietly. Repeatedly. One compromise at a time. Pay attention to drift. The direction matters more than the speed."
              </>
            } />
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button style={S.btnGhost} onClick={back}>← Back</button>
              <button style={S.btn} onClick={advance}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1.02)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}>
                The Reading →
              </button>
            </div>
          </div>
        )}

        {/* ── THE READING ── */}
        {activeSection === "reading" && (
          <div className="animate-fade-up">
            <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
              <span style={S.label}>§ VIII — The Reading</span>
              <h2 style={{ ...S.h2, textAlign: "center" }}>What the patterns suggest.</h2>
              <p style={{ fontFamily: F.body, fontSize: "0.82rem", color: C.textDim, fontStyle: "italic" }}>
                This is not a verdict. It is a reflection of what you expressed — held lightly, not conclusively.
              </p>
            </div>

            {!sealBroken ? (
              <div style={{ ...S.card, textAlign: "center" }}>
                <p style={{ fontFamily: F.display, fontStyle: "italic", fontSize: "1.05rem", color: C.textMuted, lineHeight: 1.7, marginBottom: "1.5rem" }}>
                  The patterns from your responses are sealed until you are ready to see them.
                </p>
                <p style={{ ...S.muted, marginBottom: "1.75rem" }}>
                  Before you break the seal — go back to the Prelude and look at what surfaced there. Notice whether your fast-brain and slow-brain responses are pointing in the same direction.
                </p>
                <div style={{ display: "flex", flexDirection: "column" as const, gap: "0.75rem", alignItems: "center" }}>
                  <button style={S.btn} onClick={() => setSealBroken(true)}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1.02)"; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}>
                    Break the seal
                  </button>
                  <button style={S.btnGhost} onClick={() => navigate("/")}>
                    ← Return to Prelude
                  </button>
                  <button style={S.btnGhost} onClick={() => navigate("/weighted-matrix")}>
                    Open the Weighted Matrix
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Soft lean visualization */}
                <div style={S.card}>
                  <h3 style={S.h3}>Your responses leaned toward…</h3>
                  <div style={{ display: "flex", gap: "1rem", marginBottom: "1rem" }}>
                    {(["a", "b"] as const).map(opt => {
                      const pct = opt === "a" ? signalA : signalB;
                      return (
                        <div key={opt} style={{ flex: 1 }}>
                          <div style={{ fontFamily: F.body, fontWeight: 500, fontSize: "0.82rem", color: OPTIONS[opt].color, marginBottom: "0.375rem" }}>
                            {OPTIONS[opt].label}
                          </div>
                          <div style={{ height: "6px", background: C.border, borderRadius: "3px", overflow: "hidden", marginBottom: "0.25rem" }}>
                            <div style={{ height: "100%", width: `${pct}%`, background: OPTIONS[opt].color, borderRadius: "3px", transition: "width 600ms cubic-bezier(0.23,1,0.32,1)" }} />
                          </div>
                          <div style={{ fontFamily: F.mono, fontSize: "0.72rem", color: C.textMuted }}>{pct}% of signals</div>
                        </div>
                      );
                    })}
                  </div>
                  <p style={{ ...S.muted, fontSize: "0.82rem", fontStyle: "italic" }}>
                    {softLean === "even"
                      ? "Your responses were roughly evenly distributed. That equilibrium is itself a signal — not indecision, but genuine tension between two real things."
                      : `Your responses leaned toward ${OPTIONS[softLean].label}. This is not a conclusion. It is a pattern in what you expressed — worth sitting with, not acting on immediately.`
                    }
                  </p>
                </div>

                {/* Per-dimension summary */}
                <div style={S.card}>
                  <h3 style={S.h3}>Signal by dimension</h3>
                  {[
                    { label: "Body signal", value: bodySignal },
                    { label: "Emotional aliveness", value: emotionalAlive },
                    { label: "Emotional expansion", value: emotionalExpansive },
                    { label: "Emotional dread (inverse)", value: emotionalDread === "a" ? "b" as const : emotionalDread === "b" ? "a" as const : null },
                    { label: "Regret at 80", value: regret80 },
                    { label: "Identity congruence", value: identityFit },
                    { label: "Micro-grief (loss)", value: griefVanish },
                  ].map(item => (
                    <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                      <div style={{ fontFamily: F.body, fontSize: "0.82rem", color: C.textMuted, flex: 1 }}>{item.label}</div>
                      <div style={{
                        fontFamily: F.body, fontSize: "0.78rem", fontWeight: 500,
                        color: item.value ? OPTIONS[item.value].color : C.textDim,
                        padding: "0.2rem 0.5rem", borderRadius: "0.25rem",
                        background: item.value ? OPTIONS[item.value].colorDim : C.cream,
                        minWidth: "90px", textAlign: "center" as const,
                      }}>
                        {item.value ? OPTIONS[item.value].label : "—"}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Reversibility note */}
                <div style={S.card}>
                  <h3 style={S.h3}>Reversibility asymmetry</h3>
                  <div style={{ display: "flex", gap: "1rem" }}>
                    {(["a", "b"] as const).map(opt => {
                      const val = opt === "a" ? reversibilityA : reversibilityB;
                      return (
                        <div key={opt} style={{ flex: 1 }}>
                          <div style={{ fontFamily: F.body, fontSize: "0.78rem", color: OPTIONS[opt].color, marginBottom: "0.25rem" }}>{OPTIONS[opt].label}</div>
                          <div style={{ height: "4px", background: C.border, borderRadius: "2px", overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${val * 10}%`, background: OPTIONS[opt].color, borderRadius: "2px" }} />
                          </div>
                          <div style={{ fontFamily: F.mono, fontSize: "0.65rem", color: C.textDim, marginTop: "0.2rem" }}>{val}/10 reversible</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Convergence note */}
                <div style={{ background: C.cream, borderRadius: "1rem", padding: "1.25rem", marginBottom: "1.25rem" }}>
                  <p style={{ fontFamily: F.display, fontStyle: "italic", fontSize: "0.92rem", color: C.textMuted, margin: 0, lineHeight: 1.75 }}>
                    Go back to the Prelude. Look at what your fast brain produced. Look at what your slow brain produced here. Notice where they agree. Notice where they diverge. The convergence is signal. The divergence is also signal. Neither is more valid than the other.
                  </p>
                </div>

                {/* Jewel 3 */}
                <Jewel label="Jonathan's Jewel — The Happiness Equation" text={
                  <>
                    "After 17 years and thousands of conversations, I believe happiness is a <em>vehicle</em>, not a destination. What people really mean is <strong>life satisfaction</strong>. The equation: someone to love, something to do that brings meaning, and something to look forward to. If any one of those is lacking — you'll feel it. Think about this through the lens of life satisfaction — because happiness will come and go no matter which option you choose."
                  </>
                } />

                <Jewel label="Jonathan's Jewel — The Witness Principle" text={
                  <>
                    "At the end of most suffering is the feeling of being alone inside it. Never underestimate the power of being a steady witness to another human being. Sometimes healing begins long before solutions do."
                  </>
                } />

                <MethodDebrief />

                {/* Closing */}
                <div style={{ background: C.peach, borderRadius: "1rem", padding: "2rem", textAlign: "center", marginBottom: "1.5rem" }}>
                  <p style={{ fontFamily: F.display, fontStyle: "italic", fontSize: "clamp(1.1rem, 3.5vw, 1.35rem)", color: C.textMuted, lineHeight: 1.75, margin: 0 }}>
                    "You do not need to justify the life that fits you."
                  </p>
                </div>

                <div style={{ display: "flex", flexDirection: "column" as const, gap: "0.75rem", alignItems: "center" }}>
                  <button style={S.btnGhost} onClick={() => navigate("/")}>
                    ← Return to Prelude
                  </button>
                  <button style={S.btnGhost} onClick={() => navigate("/weighted-matrix")}>
                    Open the Weighted Matrix
                  </button>
                </div>
              </>
            )}

            {!sealBroken && (
              <div style={{ marginTop: "1rem", textAlign: "center" }}>
                <button style={S.btnGhost} onClick={back}>← Back</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
