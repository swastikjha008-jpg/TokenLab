/**
 * Repository URL is read from NEXT_PUBLIC_GITHUB_URL. When it is not set (or
 * is not a valid https URL) every GitHub button is hidden — no URL is invented.
 */
function readGithubUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_GITHUB_URL;
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export const GITHUB_URL: string | null = readGithubUrl();
