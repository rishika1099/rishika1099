import { domains } from "@/data/projects";
import { richToText } from "@/lib/richHtml";

export function readDomains(text?: string): string[] {
  const values = text ? richToText(text, 8000).split(/\n|,/) : domains;
  const unique = new Map<string, string>();
  for (const value of values) {
    const name = value.trim().replace(/\s+/g, " ").slice(0, 60);
    if (name && !unique.has(name.toLocaleLowerCase())) unique.set(name.toLocaleLowerCase(), name);
  }
  return [...unique.values()];
}
