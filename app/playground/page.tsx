import type { Metadata } from "next";
import { PlaygroundWorkspace } from "@/components/playground/playground-workspace";

export const metadata: Metadata = {
  title: "Prompt Playground",
  description: "Analyze tokens, understand context and estimate the cost of your prompts.",
};

export default function PlaygroundPage() {
  return <PlaygroundWorkspace />;
}
