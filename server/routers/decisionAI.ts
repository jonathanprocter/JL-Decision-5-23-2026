import Anthropic from "@anthropic-ai/sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { ENV } from "../_core/env";
import { publicProcedure, router } from "../_core/trpc";

export const DEFAULT_ANTHROPIC_MODEL = "claude-opus-4-7";

export function formatDuration(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safeSeconds / 3600);
  const m = Math.floor((safeSeconds % 3600) / 60);
  const s = safeSeconds % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function getAnthropicClient() {
  if (!ENV.anthropicApiKey) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "ANTHROPIC_API_KEY is not configured.",
    });
  }

  return new Anthropic({
    apiKey: ENV.anthropicApiKey,
  });
}

const FactorSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string(),
  weight: z.number().int().min(1).max(5),
  scoreA: z.number().int().min(1).max(10),
  scoreB: z.number().int().min(1).max(10),
  category: z.enum([
    "clinical",
    "lifestyle",
    "location",
    "financial",
    "growth",
  ]),
});

const MicroPromptLocationSchema = z.enum([
  "prelude_intro",
  "prelude_transition",
  "prelude_results",
  "reflection_section",
  "reflection_reading",
  "weighted_factor",
  "weighted_results",
]);

const MicroPromptContextSchema = z.object({
  phase: z.string().max(80).optional(),
  focus: z.string().max(160).optional(),
  currentQuestion: z.string().max(500).optional(),
  responseSummary: z.string().max(1800).optional(),
  matrixSummary: z.string().max(1800).optional(),
  optionALabel: z.string().max(80).optional(),
  optionBLabel: z.string().max(80).optional(),
});

const MicroPromptModeSchema = z.enum(["prompt", "narrative"]).default("prompt");

function extractText(message: {
  content: Array<{ type: string; text?: string }>;
}): string {
  const text = message.content.find(content => content.type === "text")?.text;
  if (!text) {
    throw new Error("Unexpected response type from Claude");
  }
  return text.trim();
}

export const decisionAIRouter = router({
  analyze: publicProcedure
    .input(
      z.object({
        factors: z.array(FactorSchema).min(1).max(25),
        sessionDurationSeconds: z.number().int().nonnegative(),
        weightedScoreA: z.number().min(0).max(10),
        weightedScoreB: z.number().min(0).max(10),
      })
    )
    .mutation(async ({ input }) => {
      const {
        factors,
        sessionDurationSeconds,
        weightedScoreA,
        weightedScoreB,
      } = input;

      const timeSpent = formatDuration(sessionDurationSeconds);

      // Build a rich factor breakdown for the prompt
      const factorLines = factors
        .map(f => {
          const diff = f.scoreB - f.scoreA;
          const diffStr =
            diff > 0
              ? `+${diff} toward Cheyenne`
              : diff < 0
                ? `${diff} toward WVU`
                : "tied";
          const contributionA = f.scoreA * f.weight;
          const contributionB = f.scoreB * f.weight;
          return `  • [${f.category.toUpperCase()}] ${f.label} (importance: ${f.weight}/5) — WVU: ${f.scoreA}/10 (${contributionA} pts), Cheyenne: ${f.scoreB}/10 (${contributionB} pts), ${diffStr}`;
        })
        .join("\n");

      const winner =
        weightedScoreA > weightedScoreB
          ? "WVU Medicine (Option A)"
          : weightedScoreB > weightedScoreA
            ? "Cheyenne Urgent Care (Option B)"
            : "a tie";

      const prompt = `You are a thoughtful career counselor and decision-analysis expert helping Jan-Lukas, a newly graduated Physician Assistant from the University of Charleston PA Class of 2026, make one of the most important decisions of his early career.

He has spent ${timeSpent} carefully working through a weighted decision matrix comparing two job offers:

**Option A — WVU Medicine, Hospitalist, Buckhannon, WV**
**Option B — Cheyenne Urgent Care, Days Only, Cheyenne, WY**

His current weighted scores: WVU Medicine = ${weightedScoreA.toFixed(1)}/10, Cheyenne UC = ${weightedScoreB.toFixed(1)}/10
Matrix currently points toward: **${winner}**

Here is how he scored each factor (weight × score):
${factorLines}

Please provide a deeply analytical, warm, and clinically thoughtful response that:

1. **Pattern Recognition** — Identify the 2–3 most revealing patterns in how he weighted and scored these factors. What do his numbers quietly say about his values and fears?

2. **The Hidden Story** — What is the data telling us that he may not have consciously articulated? Look for contradictions, surprises, or emotionally loaded scores.

3. **The Decisive Factors** — Which 2–3 factors, given their weight × score combination, are actually driving the matrix outcome most? Would changing just one of them flip the result?

4. **A Personalized Reflection** — Given the full picture, offer one honest, direct paragraph of counsel. Not a hedge. Not "it depends." A real perspective from someone who has looked at all the numbers and wants to help him move forward with clarity.

5. **The Question He Should Sit With** — End with one single, precise question — not a list — that cuts to the heart of what this data reveals he hasn't fully resolved yet.

Write in a warm, direct, intellectually honest voice. No bullet-point lists for the main analysis — use flowing prose. This is a human moment, not a spreadsheet summary.`;

      const client = getAnthropicClient();
      const model = ENV.anthropicModel ?? DEFAULT_ANTHROPIC_MODEL;
      const message = await client.messages.create({
        model,
        max_tokens: 1500,
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      });

      const analysis = extractText(message);

      return {
        analysis,
        model: message.model,
        inputTokens: message.usage.input_tokens,
        outputTokens: message.usage.output_tokens,
      };
    }),

  microPrompt: publicProcedure
    .input(
      z.object({
        location: MicroPromptLocationSchema,
        context: MicroPromptContextSchema.default({}),
        mode: MicroPromptModeSchema,
      })
    )
    .mutation(async ({ input }) => {
      const { location, context, mode } = input;
      const optionALabel = context.optionALabel ?? "WVU Medicine";
      const optionBLabel = context.optionBLabel ?? "Cheyenne UC";

      const prompt =
        mode === "narrative"
          ? `Create one concise, non-leading interpretive narrative for Jan-Lukas while he is using a private career decision app.

Decision context:
- Option A: ${optionALabel}
- Option B: ${optionBLabel}
- App location: ${location}
- Current phase: ${context.phase ?? "not specified"}
- Current focus: ${context.focus ?? "not specified"}
- Current question on screen: ${context.currentQuestion ?? "not specified"}
- Response summary: ${context.responseSummary ?? "not specified"}
- Matrix summary: ${context.matrixSummary ?? "not specified"}

Rules:
- Explain what this pattern may mean, not what he should choose.
- Do not recommend, rank, score, or imply either option is better.
- Do not say "you already know," "clearly," "obviously," "should," or "the answer is."
- Do not psychoanalyze, diagnose, or overstate browser-timing data.
- Be clinically literate, warm, and concise.
- Write 2-3 sentences under 95 words.
- Output only the narrative text.`
          : `Create one neutral micro-prompt for Jan-Lukas while he is using a private career decision app.
	
Decision context:
- Option A: ${optionALabel}
- Option B: ${optionBLabel}
- App location: ${location}
- Current phase: ${context.phase ?? "not specified"}
- Current focus: ${context.focus ?? "not specified"}
- Current question on screen: ${context.currentQuestion ?? "not specified"}
- Response summary: ${context.responseSummary ?? "not specified"}
- Matrix summary: ${context.matrixSummary ?? "not specified"}

Rules:
- Do not recommend, rank, score, or imply either option is better.
- Do not say "you already know," "clearly," "obviously," "should," or "the answer is."
- Do not psychoanalyze or diagnose.
- Be clinically literate, warm, and concise.
- Ask exactly one open-ended question or offer exactly one brief noticing instruction.
- Keep it under 45 words.
- Output only the micro-prompt text.`;

      const client = getAnthropicClient();
      const model = ENV.anthropicModel ?? DEFAULT_ANTHROPIC_MODEL;
      const message = await client.messages.create({
        model,
        max_tokens: mode === "narrative" ? 240 : 120,
        system:
          mode === "narrative"
            ? "You write non-leading interpretive narratives inside a career decision app. Your job is to explain patterns carefully without persuasion."
            : "You write non-leading reflective micro-prompts inside a career decision app. Your job is to create useful attention, not persuasion.",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      });

      return {
        prompt: extractText(message),
        model: message.model,
        inputTokens: message.usage.input_tokens,
        outputTokens: message.usage.output_tokens,
      };
    }),
});
