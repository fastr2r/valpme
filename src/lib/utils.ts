import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ReportMetadata } from "../types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Number formatting ───────────────────────────────────────────────────────

export const formatValue = (
  value: unknown,
  format: "currency" | "percent" | "multiple" | "raw" = "raw"
): string => {
  if (value === undefined || value === null) return "N/A";
  const numValue = Number(value);
  if (isNaN(numValue)) return String(value);
  const formatted = numValue.toLocaleString("fr-FR");
  switch (format) {
    case "currency": return `${formatted} k€`;
    case "percent":  return `${formatted} %`;
    case "multiple": return `${formatted} x`;
    default:         return formatted;
  }
};

/** Safely parse a percentage string like "33%" or "33.5" → number. Falls back to `fallback`. */
export const parsePercent = (val: string, fallback = 33.33): number => {
  const n = parseFloat(val);
  return isNaN(n) ? fallback : n;
};

// ─── Markdown / report helpers ───────────────────────────────────────────────

/**
 * Strip dangerous HTML from AI-generated markdown:
 * - removes all event handlers (onclick, onmouseover …)
 * - removes javascript: hrefs
 * - removes <script>, <iframe>, <object>, <embed> tags entirely
 * - removes custom structural tags used internally
 */
export const sanitizeMarkdown = (str: string): string => {
  if (!str) return "";
  let s = str;
  // Remove <script>, <iframe>, <object>, <embed> and their content
  s = s.replace(/<script[\s\S]*?<\/script>/gi, "");
  s = s.replace(/<iframe[\s\S]*?<\/iframe>/gi, "");
  s = s.replace(/<(object|embed)[^>]*>[\s\S]*?<\/\1>/gi, "");
  // Remove inline event handlers
  s = s.replace(/\b(?:on[a-z]+)\s*=\s*(?:(['"]).*?\1|[^\s>]+)/gi, "");
  // Remove javascript: hrefs
  s = s.replace(/href\s*=\s*(['"])\s*javascript:[^'"]*\1/gi, 'href="#"');
  // Remove internal structural tags
  s = s.replace(/<\/?(?:ResumeExecutif|Risques)[^>]*>/gi, "");
  return s;
};

export const extractReportMetadata = (markdownStr: string): ReportMetadata => {
  const empty: ReportMetadata = {
    companyName: "Nom Inconnu",
    siret: "",
    address: "",
    sector: "",
    contact: "",
    site: "",
    toc: [],
    resumeExecutif: "",
  };
  if (!markdownStr) return empty;

  const companyNameMatch = markdownStr.match(/#[\s#]*🏢\s*(.*?)(?:\n|—|-|–|Rapport)/i);
  const companyName = companyNameMatch
    ? companyNameMatch[1].replace(/Rapport.*/gi, "").trim()
    : "Nom Inconnu";

  const siretMatch = markdownStr.match(/(?:SIRET|Siren)\s*[:*]{0,4}\s*(\d{9,14})/i);
  const addressMatch = markdownStr.match(/Adresse\s*[:*]{0,4}\s*([^*\n]+)/i);
  const sectorMatch =
    markdownStr.match(/Secteur\s*d'activité\s*[:*]{0,4}\s*([^*\n]+)/i) ||
    markdownStr.match(/Secteur\s*[:*]{0,4}\s*([^*\n]+)/i);
  const contactMatch = markdownStr.match(
    /(?:Contact|Dirigeants?|Dirigeant\(s\))\s*[:*]{0,4}\s*([^*\n]+)/i
  );
  const siteMatch = markdownStr.match(
    /(?:Site Web|Site web|Site internet|Site)\s*[:*]{0,4}\s*([^*\n]+)/i
  );
  const resumeMatch = markdownStr.match(/<ResumeExecutif[^>]*>([\s\S]*?)<\/ResumeExecutif[^>]*>/i);

  // Build TOC — strip internal tags before parsing
  let parsedStr = markdownStr
    .replace(/<ResumeExecutif[^>]*>[\s\S]*?<\/ResumeExecutif[^>]*>/gi, "")
    .replace(/<Risques[^>]*>[\s\S]*?<\/Risques[^>]*>/gi, "");

  const toc: string[] = [];
  const regexHeading = /#{2,3}\s+(.*)/g;
  let m: RegExpExecArray | null;
  while ((m = regexHeading.exec(parsedStr)) !== null) {
    const title = m[1].replace(/\*|#/g, "").trim();
    const lowerTitle = title.toLowerCase();
    if (
      title &&
      !lowerTitle.includes("avertissement légal") &&
      !lowerTitle.includes("résumé exécutif") &&
      !lowerTitle.includes("page de garde") &&
      !lowerTitle.includes("sommaire") &&
      !title.includes("🏢") &&
      !lowerTitle.includes("rapport de valorisation")
    ) {
      toc.push(title);
    }
  }

  return {
    companyName,
    siret: siretMatch?.[1]?.trim() ?? "",
    address: addressMatch?.[1]?.trim() ?? "",
    sector: sectorMatch?.[1]?.trim() ?? "",
    contact: contactMatch?.[1]?.trim() ?? "",
    site: siteMatch?.[1]?.trim() ?? "",
    toc,
    resumeExecutif: resumeMatch?.[1]?.trim() ?? "",
  };
};

// ─── File helpers ────────────────────────────────────────────────────────────

export const toBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1]);
    };
    reader.onerror = reject;
  });

// ─── localStorage helpers (quota-safe) ──────────────────────────────────────

export const safeLocalStorageSet = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    if (e instanceof DOMException && e.name === "QuotaExceededError") {
      console.warn(`localStorage quota exceeded for key "${key}". Skipping save.`);
    }
    return false;
  }
};

export const safeLocalStorageGet = <T>(key: string): T | null => {
  try {
    const item = localStorage.getItem(key);
    return item ? (JSON.parse(item) as T) : null;
  } catch {
    return null;
  }
};
