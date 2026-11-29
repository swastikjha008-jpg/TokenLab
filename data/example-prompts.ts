export interface ExamplePrompt {
  id: string;
  title: string;
  text: string;
}

export const EXAMPLE_PROMPTS: ExamplePrompt[] = [
  {
    id: "release-notes",
    title: "Release notes summarizer",
    text: `You are a senior technical writer. Summarize the release notes below for a developer audience.

Please make sure to keep the summary concise.

Requirements:
- Use exactly three bullet points
- Mention breaking changes first
- Please make sure to keep the summary concise.

Release notes:
v2.4.0 adds streaming responses, improves retry behavior for rate-limited requests, and deprecates the legacy fetchAll() helper in favor of client.list({ paginate: true }).`,
  },
  {
    id: "code-review",
    title: "Code review assistant",
    text: `Act as a meticulous code reviewer for a TypeScript codebase.

Review the diff below and respond in Markdown with these sections:
## Summary
## Potential bugs
## Performance concerns
## Suggested changes

Focus on correctness first, readability second. If something is fine, say so briefly instead of inventing issues.

async function loadUser(id: string) {
  const res = await fetch("/api/users/" + id);
  const data = await res.json();
  return data.user.profile.name;
}`,
  },
  {
    id: "support-reply",
    title: "Support reply drafter",
    text: `Write a warm, professional reply to this customer message. Keep it under 120 words, acknowledge the frustration, and end with one clear next step.

Customer: "I was charged twice for my subscription this month and nobody has answered my last two emails. This is the third time I'm asking."`,
  },
  {
    id: "json-extraction",
    title: "Structured data extraction",
    text: `Extract every person, organization, and date mentioned in the passage below. Return valid JSON only, matching this schema:

{
  "people": string[],
  "organizations": string[],
  "dates": string[]
}

Passage:
On 14 March 2024, Dr. Amara Okafor of the Lagos Institute of Technology met with representatives from Helio Robotics and the National Science Board to discuss the 2025 funding round.`,
  },
];
