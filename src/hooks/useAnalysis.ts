import { useState, useRef, useCallback } from "react";
import * as XLSX from "xlsx";
import type { ChartData, TabType, AdvancedSettings } from "../types";
import { toBase64 } from "../lib/utils";

interface UseAnalysisOptions {
  activeTab: TabType;
  inputValue: string;
  inputFile: File | null;
  financialImage: File | null;
  advancedSettings: AdvancedSettings;
}

interface UseAnalysisReturn {
  loading: boolean;
  result: string | null;
  error: string | null;
  chartData: ChartData | null;
  analyze: () => Promise<{ result: string; chartData: ChartData | null } | null>;
  setResult: (r: string | null) => void;
  setChartData: (d: ChartData | null) => void;
}

// ─── Excel / CSV → text ──────────────────────────────────────────────────────

const processDocument = (file: File): Promise<string | null> => {
  const isSpreadsheet =
    file.type.includes("spreadsheetml") ||
    file.type.includes("excel") ||
    file.type.includes("csv") ||
    file.name.match(/\.(xlsx|csv|xls)$/i);

  if (!isSpreadsheet) return Promise.resolve(null);

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: "array" });
        let text = "";
        for (const sheetName of wb.SheetNames) {
          text += `[Feuille Excel: ${sheetName}]\n${XLSX.utils.sheet_to_csv(wb.Sheets[sheetName])}\n\n`;
        }
        resolve(text);
      } catch (err) { reject(err); }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
};

// ─── Build "parts" array for the API ────────────────────────────────────────

const buildParts = async (
  activeTab: TabType,
  inputValue: string,
  inputFile: File | null,
  financialImage: File | null,
  advancedSettings: AdvancedSettings,
  enrichedData: string,
): Promise<unknown[]> => {
  const parts: unknown[] = [];

  const advancedText = `\n\n[PARAMÈTRES AVANCÉS DE VALORISATION]
L'utilisateur a spécifié les paramètres suivants. Tu dois IMPÉRATIVEMENT les appliquer :
- Décote de taille : ${advancedSettings.sizeDiscount}
- Ajustement concurrentiel : ${advancedSettings.competitiveAdjustment}
- Ajustement de croissance : ${advancedSettings.growthAdjustment}
- Pondération des méthodes : ${advancedSettings.valuationWeight}
${advancedSettings.industryMultiples
    ? `- Multiples sectoriels (NAF ${advancedSettings.industryMultiples.naf}) : Croissance CA = ${advancedSettings.industryMultiples.growth}%, Marge EBITDA = ${advancedSettings.industryMultiples.margin}%, Multiple = ${advancedSettings.industryMultiples.multiple}x.`
    : ""}
${advancedSettings.alertMinEbitda ? `- Seuil EBITDA minimal : ${advancedSettings.alertMinEbitda}` : ""}
${advancedSettings.alertMaxDebt  ? `- Seuil Dette maximal : ${advancedSettings.alertMaxDebt}` : ""}
- Poids ESG : E=${advancedSettings.esgWeightEnv}, S=${advancedSettings.esgWeightSoc}, G=${advancedSettings.esgWeightGov}`;

  const addFileOrText = async (file: File, prefix: string) => {
    const extracted = await processDocument(file);
    if (extracted) {
      parts.push({ text: `${prefix}\n${extracted}` });
    } else {
      const b64 = await toBase64(file);
      parts.push({ inlineData: { mimeType: file.type, data: b64 } });
      parts.push({ text: prefix });
    }
  };

  if (activeTab === "image" && inputFile) {
    await addFileOrText(inputFile, "Analyse cette entreprise à partir du document ci-joint.");
  } else if (activeTab === "rubypayeur") {
    let text = "Analyse cette entreprise à partir des données extraites de RubyPayeur ci-dessous.\n\n[DONNÉES RUBYPAYEUR]\n";
    if (inputValue.trim()) text += inputValue + "\n\n";
    parts.push({ text });
    if (inputFile) await addFileOrText(inputFile, "[FICHIER JOINT]");
  } else {
    const formatted = (() => {
      switch (activeTab) {
        case "siret":    return `SIRET / SIREN: ${inputValue}`;
        case "url":      return `URL: ${inputValue}`;
        case "name":     return `Nom de l'entreprise: ${inputValue}`;
        case "advanced": return `Recherche Avancée: ${inputValue}`;
        default:         return inputValue;
      }
    })();
    parts.push({ text: formatted + enrichedData });

    if (activeTab === "siret" && financialImage) {
      await addFileOrText(
        financialImage,
        "\n\n[DONNÉES FINANCIÈRES FOURNIES]\nLis les données financières ci-jointes. Utilise-les prioritairement si cohérentes."
      );
    }
  }

  parts.push({ text: advancedText });
  return parts;
};

// ─── Enrich data from public API ─────────────────────────────────────────────

const fetchEnrichedData = async (siret: string): Promise<string> => {
  try {
    const clean = siret.replace(/\s+/g, "");
    const res = await fetch(`/api/entreprise-search?q=${clean}`);
    if (!res.ok) return "";
    const data = await res.json();
    const company = data.results?.[0];
    if (!company) return "";
    let enriched = "\n\n[Données API publique]\n";
    enriched += `Nom Complet : ${company.nom_complet ?? "Non spécifié"}\n`;
    enriched += `SIREN : ${company.siren ?? "Non spécifié"}\n`;
    enriched += `SIRET du siège : ${company.siege?.siret ?? "Non spécifié"}\n`;
    enriched += `Forme Juridique : ${company.nature_juridique ?? "Non spécifiée"}\n`;
    enriched += `Catégorie : ${company.categorie_entreprise ?? "Non spécifiée"}\n`;
    enriched += `Adresse : ${company.siege?.adresse ?? "Non spécifiée"}\n`;
    if (company.dirigeants?.length) {
      enriched += `Dirigeants :\n${company.dirigeants.map((d: { prenoms?: string; nom?: string; qualite?: string }) => `- ${d.prenoms ?? ""} ${d.nom ?? ""} ${d.qualite ? `(${d.qualite})` : ""}`).join("\n")}\n`;
    }
    if (company.date_creation)          enriched += `Date de création : ${company.date_creation}\n`;
    if (company.activite_principale)     enriched += `Code NAF / APE : ${company.activite_principale}\n`;
    if (company.tranche_effectif_salarie) enriched += `Tranche d'effectifs : ${company.tranche_effectif_salarie}\n`;
    if (company.nombre_etablissements_ouverts) enriched += `Établissements actifs : ${company.nombre_etablissements_ouverts}\n`;
    return enriched;
  } catch {
    return "";
  }
};

// ─── Extract chart JSON from the streamed text ───────────────────────────────

const extractChartData = (text: string): { cleaned: string; chartData: ChartData | null } => {
  // Match the LAST ```json ... ``` block to handle any accidental duplicates
  const matches = [...text.matchAll(/```json\s*([\s\S]*?)\s*```/g)];
  if (!matches.length) return { cleaned: text, chartData: null };

  const lastMatch = matches[matches.length - 1];
  try {
    const chartData = JSON.parse(lastMatch[1]) as ChartData;
    const cleaned = text.replace(lastMatch[0], "").trim();
    return { cleaned, chartData };
  } catch {
    return { cleaned: text, chartData: null };
  }
};

// ─── Main hook ───────────────────────────────────────────────────────────────

export const useAnalysis = ({
  activeTab, inputValue, inputFile, financialImage, advancedSettings,
}: UseAnalysisOptions): UseAnalysisReturn => {
  const [loading, setLoading]     = useState(false);
  const [result, setResult]       = useState<string | null>(null);
  const [error, setError]         = useState<string | null>(null);
  const [chartData, setChartData] = useState<ChartData | null>(null);

  // AbortController to cancel in-flight requests
  const abortRef = useRef<AbortController | null>(null);

  const analyze = useCallback(async () => {
    // Validate inputs
    if (activeTab !== "image" && activeTab !== "rubypayeur" && !inputValue.trim()) {
      setError("Veuillez saisir une valeur pour lancer l'analyse.");
      return null;
    }
    if (activeTab === "image" && !inputFile) {
      setError("Veuillez sélectionner une image pour lancer l'analyse.");
      return null;
    }
    if (activeTab === "rubypayeur" && !inputValue.trim() && !inputFile) {
      setError("Veuillez coller les données textuelles ou importer un fichier RubyPayeur.");
      return null;
    }
    if (activeTab === "siret") {
      const clean = inputValue.replace(/[^0-9]/g, "");
      if (clean.length !== 9 && clean.length !== 14) {
        setError("Le SIRET (14 chiffres) ou SIREN (9 chiffres) est invalide.");
        return null;
      }
    }
    if (activeTab === "url") {
      try {
        new URL(inputValue.trim().startsWith("http") ? inputValue.trim() : `https://${inputValue.trim()}`);
      } catch {
        setError("L'URL saisie est invalide.");
        return null;
      }
    }

    // Cancel any previous request
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError(null);
    setResult(null);
    setChartData(null);

    try {
      const enrichedData = activeTab === "siret" && inputValue.trim().length >= 9
        ? await fetchEnrichedData(inputValue)
        : "";

      const parts = await buildParts(
        activeTab, inputValue, inputFile, financialImage, advancedSettings, enrichedData
      );

      const fetchRes = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parts }),
        signal: abortRef.current.signal,
      });

      if (!fetchRes.ok) {
        const errorData = await fetchRes.json().catch(() => null) as { error?: string } | null;
        throw new Error(errorData?.error ?? `Erreur serveur: ${fetchRes.status}`);
      }

      const reader = fetchRes.body?.getReader();
      const decoder = new TextDecoder();
      let generatedText = "";

      setResult("");
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          generatedText += decoder.decode(value, { stream: true });
          setResult(generatedText);
        }
      } else {
        generatedText = await fetchRes.text();
        setResult(generatedText);
      }

      const { cleaned, chartData: parsed } = extractChartData(generatedText);
      setResult(cleaned);
      setChartData(parsed);
      return { result: cleaned, chartData: parsed };

    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return null; // cancelled — silent

      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("503") || msg.includes("UNAVAILABLE")) {
        setError("Le service est temporairement indisponible. Veuillez réessayer dans quelques instants.");
      } else if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
        setError("Le quota d'utilisation de l'API a été dépassé. Veuillez patienter.");
      } else if (msg.includes("Failed to fetch")) {
        setError("Erreur réseau. Vérifiez votre connexion ou votre bloqueur de publicités.");
      } else {
        setError(msg || "Une erreur s'est produite lors de l'analyse.");
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [activeTab, inputValue, inputFile, financialImage, advancedSettings]);

  return { loading, result, error, chartData, analyze, setResult, setChartData };
};
