import { trpc } from "@/lib/trpc";
import { Loader2, RefreshCcw, Sparkles } from "lucide-react";
import type { CSSProperties } from "react";

type MicroPromptLocation =
  | "prelude_intro"
  | "prelude_transition"
  | "prelude_results"
  | "reflection_section"
  | "reflection_reading"
  | "weighted_factor"
  | "weighted_results";

type MicroPromptContext = {
  phase?: string;
  focus?: string;
  currentQuestion?: string;
  responseSummary?: string;
  matrixSummary?: string;
  optionALabel?: string;
  optionBLabel?: string;
};

type AIMicroPromptProps = {
  location: MicroPromptLocation;
  context?: MicroPromptContext;
  mode?: "prompt" | "narrative";
  variant?: "light" | "dark";
  title?: string;
  buttonLabel?: string;
  intro?: string;
  className?: string;
  style?: CSSProperties;
};

const palette = {
  orange: "#E85028",
  cobalt: "#2860E8",
  cobaltDark: "#1D45A7",
  text: "#141414",
  textMuted: "#424242",
  peach: "#FDECE8",
  borderLight: "rgba(20,20,20,0.10)",
  borderDark: "rgba(255,255,255,0.12)",
};

export function AIMicroPrompt({
  location,
  context,
  mode = "prompt",
  variant = "light",
  title = "AI micro-prompt",
  buttonLabel = "Generate a neutral prompt",
  intro,
  className,
  style,
}: AIMicroPromptProps) {
  const microPrompt = trpc.decisionAI.microPrompt.useMutation();
  const isDark = variant === "dark";
  const isNarrative = mode === "narrative";
  const hasPrompt = Boolean(microPrompt.data);

  const surface = isDark ? "rgba(255,255,255,0.045)" : "#FFFFFF";
  const border = isDark ? palette.borderDark : palette.borderLight;
  const text = isDark ? "#FFF8F4" : palette.text;
  const muted = isDark ? "rgba(255,248,244,0.62)" : palette.textMuted;
  const panel = isDark ? "rgba(40,96,232,0.10)" : "rgba(40,96,232,0.06)";

  function requestPrompt() {
    microPrompt.mutate({
      location,
      mode,
      context: {
        optionALabel: "WVU Medicine",
        optionBLabel: "Cheyenne UC",
        ...(context ?? {}),
      },
    });
  }

  return (
    <div
      className={className ? `ai-micro-prompt ${className}` : "ai-micro-prompt"}
      translate="no"
      data-gramm="false"
      style={{
        background: surface,
        border: `1px solid ${border}`,
        borderRadius: "0.875rem",
        padding: "1rem",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          marginBottom: "0.625rem",
        }}
      >
        <Sparkles size={15} color={palette.cobalt} strokeWidth={2} />
        <span
          style={{
            fontFamily: "'IBM Plex Mono', 'DM Mono', monospace",
            fontSize: "0.62rem",
            letterSpacing: "0.11em",
            textTransform: "uppercase",
            color: palette.cobaltDark,
            fontWeight: 600,
          }}
        >
          {title}
        </span>
      </div>

      <div
        style={{
          display:
            !hasPrompt && !microPrompt.isPending && !microPrompt.isError
              ? "block"
              : "none",
        }}
      >
        <p
          style={{
            margin: "0 0 0.875rem",
            color: muted,
            fontFamily:
              "'IBM Plex Sans', 'Source Sans 3', system-ui, sans-serif",
            fontSize: "0.82rem",
            lineHeight: 1.55,
          }}
        >
          {intro ??
            (isNarrative
              ? "Ask Claude for a concise, non-leading read of what this pattern may mean without turning it into a verdict."
              : "Ask Claude for one short, non-leading question that helps you notice the next layer without pushing either option.")}
        </p>
      </div>

      <div
        style={{
          display: microPrompt.isPending ? "flex" : "none",
          alignItems: "center",
          gap: "0.625rem",
          color: muted,
          padding: "0.25rem 0 0.75rem",
        }}
      >
        <Loader2
          size={16}
          className={microPrompt.isPending ? "animate-spin" : ""}
        />
        <span
          style={{
            fontFamily:
              "'IBM Plex Sans', 'Source Sans 3', system-ui, sans-serif",
            fontSize: "0.82rem",
          }}
        >
          {isNarrative
            ? "Creating a neutral narrative..."
            : "Creating a neutral prompt..."}
        </span>
      </div>

      <div style={{ display: microPrompt.isError ? "block" : "none" }}>
        <p
          style={{
            margin: "0 0 0.875rem",
            color: palette.orange,
            fontFamily:
              "'IBM Plex Sans', 'Source Sans 3', system-ui, sans-serif",
            fontSize: "0.8rem",
            lineHeight: 1.55,
          }}
        >
          Claude is not available right now. Check the Anthropic API key or try
          again.
        </p>
      </div>

      <div
        style={{
          display: hasPrompt ? "block" : "none",
          background: panel,
          border: `1px solid rgba(40,96,232,0.18)`,
          borderRadius: "0.625rem",
          padding: "0.875rem",
          marginBottom: "0.875rem",
        }}
      >
        <p
          style={{
            margin: 0,
            color: text,
            fontFamily: "'Fraunces', 'Playfair Display', Georgia, serif",
            fontStyle: "italic",
            fontSize: "0.9rem",
            lineHeight: 1.6,
          }}
        >
          {microPrompt.data?.prompt ?? ""}
        </p>
      </div>

      <button
        type="button"
        onClick={requestPrompt}
        disabled={microPrompt.isPending}
        aria-label={
          hasPrompt
            ? isNarrative
              ? "Try another neutral narrative"
              : "Try another neutral prompt"
            : buttonLabel
        }
        translate="no"
        data-gramm="false"
        style={{
          display: "inline-flex",
          position: "relative",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.45rem",
          minHeight: "38px",
          padding: "0.55rem 0.875rem",
          borderRadius: "0.5rem",
          border: `1px solid rgba(40,96,232,0.30)`,
          background: isDark ? "rgba(40,96,232,0.14)" : "rgba(40,96,232,0.07)",
          color: isDark ? "#8EAAFF" : palette.cobaltDark,
          fontFamily: "'IBM Plex Sans', 'Source Sans 3', system-ui, sans-serif",
          fontSize: "0.8rem",
          fontWeight: 600,
          cursor: microPrompt.isPending ? "wait" : "pointer",
          opacity: microPrompt.isPending ? 0.72 : 1,
        }}
      >
        <span
          aria-hidden
          translate="no"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 14,
            height: 14,
            flexShrink: 0,
            opacity: hasPrompt ? 0 : 1,
            position: hasPrompt ? "absolute" : "static",
            pointerEvents: "none",
          }}
        >
          <Sparkles size={14} />
        </span>
        <span
          aria-hidden
          translate="no"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 14,
            height: 14,
            flexShrink: 0,
            opacity: hasPrompt ? 1 : 0,
            position: hasPrompt ? "static" : "absolute",
            pointerEvents: "none",
          }}
        >
          <RefreshCcw size={14} />
        </span>
        <span
          aria-hidden
          translate="no"
          style={{
            display: "inline-block",
            opacity: hasPrompt ? 0 : 1,
            position: hasPrompt ? "absolute" : "static",
            pointerEvents: "none",
          }}
        >
          {buttonLabel}
        </span>
        <span
          aria-hidden
          translate="no"
          style={{
            display: "inline-block",
            opacity: hasPrompt ? 1 : 0,
            position: hasPrompt ? "static" : "absolute",
            pointerEvents: "none",
          }}
        >
          {isNarrative
            ? "Try another neutral narrative"
            : "Try another neutral prompt"}
        </span>
      </button>
    </div>
  );
}
