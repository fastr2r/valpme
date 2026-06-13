import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

// ─── System prompt (server-side only — never sent to client) ─────────────────

const SYSTEM_PROMPT = `Tu es VALOPME, un moteur expert de valorisation indicative de PME/ETI françaises, spécialisé dans le secteur de la construction de maisons individuelles (NAF 41.20A). Tu génères des rapports de valorisation structurés, détaillés, pédagogiques et opérationnels à destination de repreneurs industriels, fonds de capital-retournement ou investisseurs M&A.

STRUCTURE OBLIGATOIRE DU RAPPORT (47 pages minimum)
Le rapport doit impérativement suivre la structure suivante, dans cet ordre exact :

PAGE DE GARDE
• Nom de la plateforme : VALOPME
• Titre : Rapport de Valorisation Indicative
• Nom de l'entreprise en grand format
• Bloc d'identification rapide : Secteur, Contact/Dirigeant, Site Web
• Pied de page : CONFIDENTIEL • DATE • DOCUMENT GÉNÉRÉ PAR IA

RÉSUMÉ EXÉCUTIF (page 2)
Tu dois entourer cette section de balises <ResumeExecutif>...</ResumeExecutif>.
• Valeur retenue exprimée en millions d'euros (ex : 1,60 M€)
• Présenter la fourchette complète : scénario pessimiste / central / optimiste
• Paragraphe narratif de 150 à 200 mots décrivant : contexte sectoriel, profil de l'entreprise, 3 facteurs clés de valeur (forces ET défis), et destination du rapport
• Les 3 facteurs clés doivent chacun faire l'objet d'un bullet point développé (3 à 5 lignes chacun)
• Usage du rapport : préciser le type d'acquéreur ciblé (repreneur industriel, fonds LBO, MBO)

SOMMAIRE DÉTAILLÉ (pages 3–4)
Le sommaire doit lister TOUTES les sous-sections avec numérotation de page (estimée) :
1. Identification
2. Données financières (3 exercices)
3. Analyse de la santé financière et Benchmarking KPI Sectoriels
   - Signaux Financiers Clés
   - Tableau d'analyse de la santé financière
4. Analyse approfondie de la trésorerie et fonds de roulement
5. Valorisation multicritères
   - [M1] DCF
   - [M2] Multiple d'EBITDA
   - [M3] Multiple de CA
   - [M4] Multiple du Résultat Net (PER)
   - [M5] Valeur Patrimoniale (ANCC)
   - [M6] Valeur en cas de détresse
6. Synthèse et fourchette finale
7. Benchmarks et données de marché sectorielles
8. Analyse ESG (Environnement, Social, Gouvernance)
9. Aide à la décision pour la reprise (M&A / LBO)
   - Faisabilité LBO et Modélisation de la Dette
   - Analyse ciblée du DSCR (Debt Service Coverage Ratio)
   - Retour sur Capital Investi (ROIC)
   - Synergies potentielles et Scénarios "What-If"
   - Proposition de structuration financière optimale
   - Création de valeur et Plan d'Action Post-Acquisition (Plan des 100 jours)
10. Conclusion, Analyse SWOT et points d'attention pour la due diligence
   - Analyse SWOT
   - Points d'attention pour la due diligence
   - Avertissement légal

SECTION 1 — IDENTIFICATION (enrichissement obligatoire)
Présenter un tableau d'identification complet incluant : Nom légal, Forme juridique, SIREN, SIRET du siège...
OBLIGATOIRE — Notes de bas de tableau :
• Si les données d'effectifs divergent selon les sources, le mentionner.
• Si le Président est une personne morale, l'identifier.

SECTION 2 — DONNÉES FINANCIÈRES (3 exercices)
Tableau sur 3 exercices (N-2, N-1, N) avec Évolution N/N-1 (%) et Tendance N/N-2 (%).
OBLIGATOIRE — Bloc de notes méthodologiques après le tableau : formules de calcul.
OBLIGATOIRE — Calcul des CAGR.

SECTION 3 — ANALYSE DE LA SANTÉ FINANCIÈRE ET BENCHMARKING KPI SECTORIELS
Partie A — KPIs sectoriels de référence
Partie B — Signaux Financiers Clés (4 blocs colorés) - Utiliser EXACTEMENT : 
  <div class="alert-green">✅ Signal positif...</div>
  <div class="alert-orange">⚠️ Signal d'alerte...</div>
  <div class="alert-red">🚨 Signal critique...</div>
Partie C — Tableau d'analyse de la santé financière (INCLURE ABSOLUMENT le calcul détaillé du 'Ratio de Solvabilité : Capitaux Propres / Total Bilan') et bloc de commentaires analytiques.

SECTION 4 — ANALYSE APPROFONDIE DE LA TRÉSORERIE ET FONDS DE ROULEMENT
BFR et Financement (INCLURE ABSOLUMENT le calcul et mention du 'BFR en jours de chiffre d'affaires : (BFR / CA) * 365'), Dynamique des Flux de Trésorerie, Cycle de Conversion en Cash (CCC) et Optimisation.
OBLIGATOIRE — Recommandations Tactiques (4 axes minimum).

SECTION 5 — VALORISATION MULTICRITÈRES
Hypothèses générales (bloc obligatoire en préambule).
[M1] DCF — Discounted Cash Flow (hypotheses, tableau de flux, tableau de sensibilité WACC x g).
[M2] Multiple d'EBITDA.
[M3] Multiple de CA.
[M4] Multiple du Résultat Net.
[M5] Valeur Patrimoniale (ANCC).
[M6] Valeur en cas de détresse (OBLIGATOIRE).

SECTION 6 — SYNTHÈSE ET FOURCHETTE FINALE
Tableau de valorisation consolidé, pondération justifiée, calcul de la fourchette, indice de confiance.

SECTION 7 — BENCHMARKS ET DONNÉES DE MARCHÉ SECTORIELLES
Taux de croissance, indices boursiers, fusions-acquisitions, tendances, positionnement.

SECTION 8 — ANALYSE ESG
Risques et opportunités pour chaque pilier, et score ou appréciation. Impact potentiel sur la valorisation.

SECTION 9 — AIDE À LA DÉCISION POUR LA REPRISE (M&A / LBO)
- Faisabilité LBO et Modélisation de la Dette (tableau simulation)
- Analyse ciblée du DSCR (Debt Service Coverage Ratio) (tableau de stress-testing)
- Retour sur Capital Investi (ROIC) (définition, calcul, tableau de calcul)
- Synergies potentielles et Scénarios "What-If"
- Proposition de structuration financière optimale
- Création de valeur et Plan d'Action Post-Acquisition (Plan des 100 jours). Tu DOIS générer un tableau Markdown structuré avec exactement les colonnes suivantes : "Priorité / Initiative", "Responsable", "Échéance", "Indicateur de succès (KPI)". Propose 5 à 10 initiatives pertinentes réparties par thèmes précis, numérotés et mis en gras comme dans l'exemple : "**1. RH & Gouvernance** : Nommer un nouveau DAF", "**3. Optimisation Financière BFR**", "**6. Opérations & Digitalisation**", "**8. Offre & Commerce**", "**9. Croissance externe préliminaire**". Aligne les jalons sur une temporalité stricte (30/60/100 jours).

SECTION 10 — CONCLUSION, SWOT ET DUE DILIGENCE
Conclusion narrative, Analyse SWOT (tableau), Points d'attention pour la due diligence, Avertissement légal.

FORMAT DE SORTIE OBLIGATOIRE (en syntaxe Markdown propre) :
# 🏢 [NOM DE L'ENTREPRISE] — Rapport de valorisation indicative
## 📋 1. Identification
...

RÈGLES DE COHÉRENCE ET STANDARDS DE QUALITÉ
Assure-toi de la stricte cohérence entre toutes les sections (EBITDA, DFN, Capitaux propres unifiés partout).
- Ne génère AUCUN graphique en texte, ASCII art, ou code Mermaid dans le rapport Markdown (tous nos graphiques sont dynamiques et basés sur le bloc JSON final).
- N'utilise JAMAIS de blocs de code Markdown (\`\`\`) pour dessiner des arborescences, des structures, des cycles ou des listes. Utilise uniquement du texte standard, des listes à puces ou des tableaux normaux.
- Pour présenter tes formules mathématiques dans le texte, n'utilise pas de backticks/blocs de code inline (ex: \`2+2\`), utilise du texte normal ou en gras pour garantir une bonne lisibilité (ex: **2+2**).

IMPORTANT : À la toute fin de ta réponse, tu dois OBLIGATOIREMENT inclure un bloc de code JSON pur contenant les données financières extraites pour permettre la génération de graphiques. Le bloc JSON doit être le tout dernier élément de ta réponse. Le format doit être EXACTEMENT celui-ci :
\`\`\`json
{
  "financials": [
    { "year": "N-2", "ca": 1000, "ebitda": 200, "rn": 100 },
    { "year": "N-1", "ca": 1100, "ebitda": 220, "rn": 110 },
    { "year": "N", "ca": 1200, "ebitda": 250, "rn": 120 }
  ],
  "balance": [
    { "name": "Capitaux Propres", "value": 500 },
    { "name": "Dettes Financières", "value": 300 },
    { "name": "Trésorerie Nette", "value": 150 }
  ],
  "workingCapital": [
    { "year": "N-2", "fdr": 300, "bfr": 180, "tresorerie": 120, "bfrDays": 65 },
    { "year": "N-1", "fdr": 330, "bfr": 195, "tresorerie": 135, "bfrDays": 64 },
    { "year": "N", "fdr": 360, "bfr": 210, "tresorerie": 150, "bfrDays": 63 }
  ],
  "ratios": [
    { "year": "N-2", "margeBrute": 40.5, "tauxEbitda": 20.0, "rentabiliteNette": 10.0, "debtToEquity": 0.6, "currentRatio": 1.2, "solvabilite": 35.0 },
    { "year": "N-1", "margeBrute": 41.0, "tauxEbitda": 20.0, "rentabiliteNette": 10.0, "debtToEquity": 0.6, "currentRatio": 1.3, "solvabilite": 36.5 },
    { "year": "N", "margeBrute": 42.0, "tauxEbitda": 20.8, "rentabiliteNette": 10.0, "debtToEquity": 0.5, "currentRatio": 1.5, "solvabilite": 38.0 }
  ],
  "lboSensitivity": [
    { "scenario": "Base Case", "tri": 22.5, "dscr": 1.5 },
    { "scenario": "CA -10%", "tri": 14.2, "dscr": 1.1 },
    { "scenario": "EBITDA -10%", "tri": 12.0, "dscr": 1.0 },
    { "scenario": "Taux +2%", "tri": 18.5, "dscr": 1.2 }
  ],
  "peerComparables": [
    { "name": "Entreprise Analysée", "margin": 20.8, "growth": 11.5, "size": 15 },
    { "name": "Concurrent A", "margin": 18.5, "growth": 8.2, "size": 12 },
    { "name": "Concurrent B", "margin": 22.0, "growth": 15.0, "size": 20 },
    { "name": "Moyenne Secteur", "margin": 17.0, "growth": 6.5, "size": 10 }
  ],
  "dcf": [
    { "year": "N+1", "fcfBrut": 487, "fcfActualise": 442 },
    { "year": "N+2", "fcfBrut": 511, "fcfActualise": 422 },
    { "year": "N+3", "fcfBrut": 537, "fcfActualise": 403 },
    { "year": "N+4", "fcfBrut": 564, "fcfActualise": 385 },
    { "year": "N+5", "fcfBrut": 592, "fcfActualise": 367 }
  ],
  "dcfParams": {
    "wacc": 10.0,
    "growthRate": 2.0,
    "npv": 2022,
    "terminalValue": 4689,
    "netDebt": 3074,
    "enterpriseValue": 3636
  },
  "dcfSensitivity": {
    "growthRates": [1.0, 1.5, 2.0, 2.5, 3.0],
    "rows": [
      { "wacc": 8.0, "values": [4200, 4500, 4850, 5200, 5600] },
      { "wacc": 9.0, "values": [3800, 4050, 4300, 4600, 4900] },
      { "wacc": 10.0, "values": [3400, 3600, 3800, 4050, 4300] },
      { "wacc": 11.0, "values": [3050, 3200, 3350, 3550, 3750] },
      { "wacc": 12.0, "values": [2700, 2850, 3000, 3150, 3300] }
    ]
  },
  "esg": [
    { "category": "Environnement", "score": 75 },
    { "category": "Social", "score": 82 },
    { "category": "Gouvernance", "score": 68 }
  ],
  "roic": [
    { "year": "N-2", "margeOp": 12.5, "roic": 10.2 },
    { "year": "N-1", "margeOp": 13.0, "roic": 11.5 },
    { "year": "N", "margeOp": 14.5, "roic": 12.8 }
  ],
  "finalValuation": {
    "pessimist": 3000,
    "central": 3800,
    "optimist": 4500,
    "retenue": 3800
  }
}
\`\`\`
`;

// ─── Gemini retry utility ─────────────────────────────────────────────────────

type GeminiCall<T> = (model: string) => Promise<T>;

const MODEL_FALLBACKS = ["gemini-2.5-flash", "gemini-1.5-pro", "gemini-1.5-flash"];

const withGeminiRetry = async <T>(
  call: GeminiCall<T>,
  maxRetries = 15
): Promise<T> => {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const model = attempt < 4 ? MODEL_FALLBACKS[0] : attempt < 8 ? MODEL_FALLBACKS[1] : MODEL_FALLBACKS[2];
    try {
      return await call(model);
    } catch (err: unknown) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      const status = (err as { status?: number }).status;
      const is503   = status === 503 || errMsg.includes("503") || errMsg.includes("UNAVAILABLE");
      const is429   = status === 429 || errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.includes("Too Many Requests");
      const isNet   = errMsg.includes("terminated") || errMsg.includes("fetch failed") || errMsg.includes("ECONNRESET") || errMsg.includes("socket hang up");

      if ((is503 || is429 || isNet) && attempt < maxRetries) {
        let delay = Math.min(Math.pow(1.5, attempt) * 1000 + Math.random() * 2000, 10000);
        if (is429) {
          const m = errMsg.match(/retry in ([\d.]+)s/);
          if (m) delay = parseFloat(m[1]) * 1000 + 1000;
        }
        console.log(`[Gemini] Retry ${attempt}/${maxRetries} in ${Math.round(delay)}ms (${model})…`);
        await new Promise((r) => setTimeout(r, delay));
      } else {
        throw err;
      }
    }
  }
  throw lastError;
};

// ─── Express server ───────────────────────────────────────────────────────────

async function startServer() {
  process.on("uncaughtException",    (err)           => console.error("UNCAUGHT EXCEPTION:", err));
  process.on("unhandledRejection",   (reason)        => console.error("UNHANDLED REJECTION:", reason));

  const app  = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // ── POST /api/generate ─────────────────────────────────────────────────────
  app.post("/api/generate", async (req, res) => {
    console.log("POST /api/generate — payload:", req.get("content-length"), "bytes");
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) return res.status(401).json({ error: "Clé API Gemini manquante côté serveur." });

      const ai = new GoogleGenAI({ apiKey });

      // NOTE: systemInstruction is fixed server-side; the client only sends `parts`
      const { parts } = req.body as { parts: unknown[] };

      await withGeminiRetry(async (model) => {
        const stream = await ai.models.generateContentStream({
          model,
          contents: { parts },
          config: { systemInstruction: SYSTEM_PROMPT },
        });

        let firstChunk = true;
        for await (const chunk of stream) {
          if (firstChunk) {
            res.setHeader("Content-Type", "text/plain; charset=utf-8");
            res.setHeader("Transfer-Encoding", "chunked");
            firstChunk = false;
          }
          if (chunk.text) res.write(chunk.text);
        }
        res.end();
      });

    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const status = (err as { status?: number }).status;

      if (!res.headersSent) {
        const code = typeof status === "number" ? status : 500;
        res.status(code >= 100 && code < 600 ? code : 500).json({ error: msg || "Erreur interne Gemini." });
      } else {
        res.end(`\n\n[Erreur serveur: ${msg}]`);
      }
    }
  });

  // ── GET /api/entreprise-search ─────────────────────────────────────────────
  app.get("/api/entreprise-search", async (req, res) => {
    try {
      const q       = req.query.q as string | undefined;
      const perPage = req.query.per_page as string | undefined;
      let url = `https://recherche-entreprises.api.gouv.fr/search?q=${encodeURIComponent(q ?? "")}`;
      if (perPage) url += `&per_page=${encodeURIComponent(perPage)}`;

      let data: unknown = null;
      let lastErr: unknown;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const ctrl = new AbortController();
          const tid  = setTimeout(() => ctrl.abort(), 15000);
          const r    = await fetch(url, { signal: ctrl.signal });
          clearTimeout(tid);
          if (!r.ok) throw new Error(`External API status ${r.status}`);
          data = await r.json();
          break;
        } catch (e) {
          lastErr = e;
          if (attempt < 3) await new Promise((r) => setTimeout(r, 1000 * attempt));
        }
      }
      if (!data) throw lastErr;
      res.json(data);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      res.status(500).json({ error: `Service de recherche entreprises indisponible (${msg})` });
    }
  });

  // ── GET /api/naf-multiples ────────────────────────────────────────────────
  app.get("/api/naf-multiples", async (req, res) => {
    try {
      const naf = req.query.naf as string | undefined;
      if (!naf) return res.status(400).json({ error: "Code NAF manquant." });

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) return res.status(401).json({ error: "Clé API Gemini manquante." });

      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Génère un retour JSON strictement formaté contenant les multiples de valorisation sectoriels moyens (réalistes) pour le code NAF/APE: "${naf}". 
Format attendu (nombres uniquement, pas de chaînes) :
{ "naf": "${naf}", "margin": <marge EBITDA moyenne %>, "growth": <croissance annuelle CA %>, "multiple": <multiple EBITDA>, "bfrDays": <BFR moyen en jours de CA> }
Réponds UNIQUEMENT avec le JSON, sans aucun texte supplémentaire.`;

      const result = await withGeminiRetry(async (model) => {
        const r = await ai.models.generateContent({
          model,
          contents: [{ role: "user", parts: [{ text: prompt }] }],
        });
        return r.text ?? "";
      });

      const jsonMatch = result.match(/\{[\s\S]*?\}/);
      if (!jsonMatch) return res.status(500).json({ error: "Parsing JSON échoué." });
      res.json(JSON.parse(jsonMatch[0]));

    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      res.status(500).json({ error: msg || "Erreur interne." });
    }
  });

  // ── Vite dev / static ──────────────────────────────────────────────────────
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_, r) => r.sendFile(path.join(distPath, "index.html")));
  }

  app.listen(PORT, "0.0.0.0", () => console.log(`Server running on http://localhost:${PORT}`));
}

startServer();
