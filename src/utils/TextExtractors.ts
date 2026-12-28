import { CheckInput } from "../models/CheckInput";
import { InputType } from "../models/InputType";

const URL_PATTERN = /https?:\/\/[^\s]+/gi;
const DOMAIN_PATTERN = /@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/;
const PHONE_PATTERN = /\+?\d[\d\s-]{8,18}\d/g;

export function extractUrls(text: string): string[] {
  return text.match(URL_PATTERN) ?? [];
}

export function extractPhoneNumbers(text: string): string[] {
  const matches = text.match(PHONE_PATTERN) ?? [];
  return matches.filter((value) => {
    const digitCount = value.replace(/\D/g, "").length;
    return digitCount >= 10 && digitCount <= 15;
  });
}

export function urlsFromInput(input: CheckInput): string[] {
  if (input.inputType === InputType.Url && input.url.trim() !== "") {
    return [input.url];
  }

  if (input.inputType === InputType.Email) {
    return extractUrls(`${input.subject} ${input.body}`);
  }

  return extractUrls(input.body);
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

export function hostAndParentDomains(host: string): string[] {
  const labels = host
    .trim()
    .toLowerCase()
    .split(".")
    .filter((label) => label !== "");
  const domains: string[] = [];

  for (let index = 0; index < labels.length - 1; index += 1) {
    domains.push(labels.slice(index).join("."));
  }

  return domains;
}

export function containsKeyword(text: string, keywords: string[]): boolean {
  const normalizedText = text.toLowerCase();
  return keywords.some((keyword) => normalizedText.includes(keyword.toLowerCase()));
}
