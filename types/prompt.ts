export interface PromptHistoryEntry {
  id: string;
  title: string;
  prompt: string;
  modelId: string | null;
  expectedOutputTokens: number;
  createdAt: string;
  updatedAt: string;
}

export interface RepeatedPhrase {
  phrase: string;
  occurrences: number;
}

export interface PromptSuggestion {
  code:
    | "REPEATED_INSTRUCTIONS"
    | "DUPLICATED_PARAGRAPHS"
    | "EXCESS_WHITESPACE"
    | "ADD_SECTION_HEADINGS"
    | "LONG_SECTIONS";
  message: string;
}

export interface PromptAnalysis {
  characterCount: number;
  wordCount: number;
  lineCount: number;
  paragraphCount: number;
  repeatedPhrases: RepeatedPhrase[];
  repeatedInstructions: RepeatedPhrase[];
  duplicatedParagraphs: RepeatedPhrase[];
  whitespace: {
    trailingSpaceLines: number;
    runsOfBlankLines: number;
    runsOfSpaces: number;
    /** Characters that a whitespace-normalised variant would drop (exact, not a token estimate). */
    removableCharacters: number;
  };
  longParagraphs: { paragraphIndex: number; characters: number; words: number }[];
  observations: string[];
  suggestions: PromptSuggestion[];
  /** Number of fenced code blocks that were excluded from repetition/whitespace checks. */
  codeBlocksSkipped: number;
  truncated: boolean;
}
