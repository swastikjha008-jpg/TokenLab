import { z } from "zod";
import { MAX_EXPECTED_OUTPUT_TOKENS, MAX_REQUEST_COUNT } from "./constants";

export function assertNonNegativeInteger(name: string, value: number, max = Number.MAX_SAFE_INTEGER): void {
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < 0 || value > max) {
    throw new RangeError(`${name} must be a finite non-negative integer`);
  }
}

export function assertPositiveInteger(name: string, value: number, max = Number.MAX_SAFE_INTEGER): void {
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < 1 || value > max) {
    throw new RangeError(`${name} must be a finite positive integer`);
  }
}

export const expectedOutputTokensSchema = z.number().int().min(0).max(MAX_EXPECTED_OUTPUT_TOKENS);
export const requestCountSchema = z.number().int().min(1).max(MAX_REQUEST_COUNT);

export const promptHistoryEntrySchema = z.object({
  id: z.string().min(1).max(100),
  title: z.string().max(200),
  prompt: z.string(),
  modelId: z.string().nullable(),
  expectedOutputTokens: expectedOutputTokensSchema,
  createdAt: z.string().refine((s) => !Number.isNaN(Date.parse(s)), "invalid date"),
  updatedAt: z.string().refine((s) => !Number.isNaN(Date.parse(s)), "invalid date"),
});

export const promptHistoryStoreSchema = z.object({
  version: z.literal(1),
  entries: z.array(z.unknown()),
});
