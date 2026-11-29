import {
  CONTEXT_CRITICAL_PCT,
  CONTEXT_EXCEEDED_PCT,
  CONTEXT_WARNING_PCT,
  MAX_EXPECTED_OUTPUT_TOKENS,
} from "../constants";
import { clamp } from "../utils";
import { assertNonNegativeInteger } from "../validation";

export type ContextStatus = "normal" | "warning" | "critical" | "exceeded" | "unknown";

export interface ContextWarning {
  code: "NEAR_LIMIT" | "CRITICAL" | "EXCEEDS_CONTEXT" | "OUTPUT_EXCEEDS_MAX_COMPLETION" | "CONTEXT_UNKNOWN";
  message: string;
}

export interface ContextInput {
  inputTokens: number;
  expectedOutputTokens: number;
  contextLength: number | null;
  maxCompletionTokens: number | null;
}

export interface ContextAnalysis {
  inputTokens: number;
  reservedOutputTokens: number;
  reservedContext: number;
  contextLength: number | null;
  /** May exceed 100. null when the context length is unknown. */
  utilizationPercent: number | null;
  /** Always within 0..100 (for progress bars). */
  progressPercent: number;
  /** Never negative. null when the context length is unknown. */
  remainingContext: number | null;
  status: ContextStatus;
  warnings: ContextWarning[];
}

/**
 * Thresholds: <70 normal, 70..<90 warning, 90..100 critical (exactly 100% still fits),
 * >100 exceeded. Total context and max completion are separate limits and checked separately.
 */
export function analyzeContext(input: ContextInput): ContextAnalysis {
  assertNonNegativeInteger("inputTokens", input.inputTokens);
  assertNonNegativeInteger("expectedOutputTokens", input.expectedOutputTokens, MAX_EXPECTED_OUTPUT_TOKENS);

  const reserved = input.inputTokens + input.expectedOutputTokens;
  const ctx = input.contextLength;
  const warnings: ContextWarning[] = [];

  if (input.maxCompletionTokens !== null && input.expectedOutputTokens > input.maxCompletionTokens) {
    warnings.push({
      code: "OUTPUT_EXCEEDS_MAX_COMPLETION",
      message: `Expected output (${input.expectedOutputTokens.toLocaleString("en-US")} tokens) exceeds this model's maximum completion length (${input.maxCompletionTokens.toLocaleString("en-US")}).`,
    });
  }

  if (ctx === null || !Number.isFinite(ctx) || ctx <= 0) {
    warnings.unshift({ code: "CONTEXT_UNKNOWN", message: "This model's context window is not published." });
    return {
      inputTokens: input.inputTokens,
      reservedOutputTokens: input.expectedOutputTokens,
      reservedContext: reserved,
      contextLength: null,
      utilizationPercent: null,
      progressPercent: 0,
      remainingContext: null,
      status: "unknown",
      warnings,
    };
  }

  const pct = (reserved / ctx) * 100;
  let status: ContextStatus = "normal";
  if (pct > CONTEXT_EXCEEDED_PCT) status = "exceeded";
  else if (pct >= CONTEXT_CRITICAL_PCT) status = "critical";
  else if (pct >= CONTEXT_WARNING_PCT) status = "warning";

  if (status === "exceeded") {
    warnings.unshift({
      code: "EXCEEDS_CONTEXT",
      message: "Prompt plus expected output exceeds this model's context window.",
    });
  } else if (status === "critical") {
    warnings.unshift({ code: "CRITICAL", message: "Prompt plus expected output uses over 90% of the context window." });
  } else if (status === "warning") {
    warnings.unshift({ code: "NEAR_LIMIT", message: "Prompt plus expected output is approaching the context limit." });
  }

  return {
    inputTokens: input.inputTokens,
    reservedOutputTokens: input.expectedOutputTokens,
    reservedContext: reserved,
    contextLength: ctx,
    utilizationPercent: pct,
    progressPercent: clamp(pct, 0, 100),
    remainingContext: Math.max(0, ctx - reserved),
    status,
    warnings,
  };
}
