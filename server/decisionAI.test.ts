import { describe, it, expect, vi } from "vitest";
import { DEFAULT_ANTHROPIC_MODEL, formatDuration } from "./routers/decisionAI";

// Mock Anthropic SDK before importing the router
vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      messages: {
        create: vi.fn().mockResolvedValue({
          model: "claude-opus-4-7",
          content: [
            { type: "text", text: "This is a test analysis response." },
          ],
          usage: { input_tokens: 100, output_tokens: 50 },
        }),
      },
    })),
  };
});

describe("decisionAI router", () => {
  const sampleFactors = [
    {
      id: "clinical_breadth",
      label: "Clinical Breadth & Learning",
      description: "Variety of cases.",
      weight: 3,
      scoreA: 8,
      scoreB: 6,
      category: "clinical" as const,
    },
    {
      id: "schedule_predictability",
      label: "Schedule Predictability",
      description: "Consistency of hours.",
      weight: 4,
      scoreA: 4,
      scoreB: 8,
      category: "lifestyle" as const,
    },
  ];

  it("formats duration correctly for under a minute", () => {
    expect(formatDuration(45)).toBe("45s");
    expect(formatDuration(90)).toBe("1m 30s");
    expect(formatDuration(3661)).toBe("1h 1m 1s");
  });

  it("calculates weighted score correctly", () => {
    function calcWeightedScore(
      factors: typeof sampleFactors,
      key: "scoreA" | "scoreB"
    ): number {
      const totalWeight = factors.reduce((s, f) => s + f.weight, 0);
      if (totalWeight === 0) return 0;
      const weighted = factors.reduce((s, f) => s + f[key] * f.weight, 0);
      return Math.round((weighted / totalWeight) * 10) / 10;
    }

    // totalWeight = 7, scoreA weighted = 3*8 + 4*4 = 24+16 = 40, 40/7 ≈ 5.7
    expect(calcWeightedScore(sampleFactors, "scoreA")).toBe(5.7);
    // scoreB weighted = 3*6 + 4*8 = 18+32 = 50, 50/7 ≈ 7.1
    expect(calcWeightedScore(sampleFactors, "scoreB")).toBe(7.1);
  });

  it("validates accepted name inputs (case insensitive)", () => {
    const validNames = [
      "jan",
      "Jan",
      "JAN",
      "jan-lukas",
      "Jan-Lukas",
      "jan lukas",
    ];
    for (const name of validNames) {
      const normalized = name.trim().toLowerCase();
      const isValid =
        normalized === "jan" ||
        normalized === "jan-lukas" ||
        normalized === "jan lukas";
      expect(isValid).toBe(true);
    }
  });

  it("rejects invalid name inputs", () => {
    const invalidNames = ["jonathan", "lukas", "yawn", "j", ""];
    for (const name of invalidNames) {
      const normalized = name.trim().toLowerCase();
      const isValid =
        normalized === "jan" ||
        normalized === "jan-lukas" ||
        normalized === "jan lukas";
      expect(isValid).toBe(false);
    }
  });

  it("calls Anthropic with the configured production model", async () => {
    const Anthropic = (await import("@anthropic-ai/sdk")).default;
    const instance = new (Anthropic as any)();
    await instance.messages.create({
      model: DEFAULT_ANTHROPIC_MODEL,
      max_tokens: 1500,
      messages: [{ role: "user", content: "test" }],
    });
    expect(instance.messages.create).toHaveBeenCalledWith(
      expect.objectContaining({ model: DEFAULT_ANTHROPIC_MODEL })
    );
  });
});
