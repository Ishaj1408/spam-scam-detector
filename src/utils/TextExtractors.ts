const URL_PATTERN = /https?:\/\/[^\s]+/gi;
const DOMAIN_PATTERN = /@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/;

export function extractUrls(text: string): string[] {
  return text.match(URL_PATTERN) ?? [];
}

export function extractEmailDomain(email: string): string {
  const match = email.trim().toLowerCase().match(DOMAIN_PATTERN);
  return match ? match[1] : "";
}

export function extractUrlHost(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function containsKeyword(text: string, keywords: string[]): boolean {
  const normalizedText = text.toLowerCase();
  return keywords.some((keyword) => normalizedText.includes(keyword.toLowerCase()));
}
