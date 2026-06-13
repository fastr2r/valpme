import { useState, useMemo, useEffect } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { History, Download, FileText, List } from "lucide-react";
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  ResponsiveContainer, Tooltip as RechartsTooltip, Legend as RechartsLegend,
} from "recharts";

// Types
import type { TabType, AdvancedSettings, PdfSettings, HistoryEntry } from "./types";

// Hooks
import { useAnalysis }      from "./hooks/useAnalysis";
import { useHistory }       from "./hooks/useHistory";
import { usePdfExport }     from "./hooks/usePdfExport";
import { useWordExport }    from "./hooks/useWordExport";
import { getInitialSession, usePersistSession } from "./hooks/useSession";

// Components
import { InputSection }     from "./components/forms/InputSection";
import { HistorySidebar }   from "./components/modals/HistorySidebar";
import { PdfSettingsModal } from "./components/modals/PdfSettingsModal";
import { FinancialCharts, FinancialDashboard } from "./components/charts/FinancialCharts";
import { CustomRoicTooltip } from "./components/charts/Tooltips";

// Utils
import { cn, sanitizeMarkdown, extractReportMetadata } from "./lib/utils";

// ─── Markdown helpers ─────────────────────────────────────────────────────────

const toSectionId = (text: string) =>
  "section-" +
  text.replace(/\*|#/g, "").replace(/<[^>]+>/g, "").trim()
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const markdownComponents = {
  h2: ({ node: _n, ...props }: { node?: unknown; [k: string]: unknown }) => {
    const text = String(props.children ?? "");
    return <h2 id={toSectionId(text)} className="scroll-mt-24" {...props} />;
  },
  code: ({ node: _n, inline, className, children, ...props }: {
    node?: unknown; inline?: boolean; className?: string; children?: React.ReactNode; [k: string]: unknown
  }) => {
    const lang = /language-(\w+)/.exec(className ?? "")?.[1] ?? "";
    if (lang === "mermaid" || lang === "pie") return null;
    if (!inline) {
      return (
        <span className="block p-4 bg-stone-50 border border-stone-200 shadow-sm rounded-md text-sm my-4 font-sans whitespace-pre-wrap text-stone-700" {...props}>
          {children}
        </span>
      );
    }
    return <code className="bg-stone-100 text-stone-800 px-1 py-0.5 rounded text-sm font-sans" {...props}>{children}</code>;
  },
  pre: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
};

// ─── Defaults ────────────────────────────────────────────────────────────────

const DEFAULT_ADVANCED: AdvancedSettings = {
  sizeDiscount: "10%",
  competitiveAdjustment: "0%",
  growthAdjustment: "0%",
  valuationWeight: "Équilibrée",
  alertMinEbitda: "",
  alertMaxDebt: "",
  esgWeightEnv: "33%",
  esgWeightSoc: "33%",
  esgWeightGov: "34%",
  industryMultiples: null,
};

// ─── App ─────────────────────────────────────────────────────────────────────

export default function App() {
  const initial = useMemo(() => getInitialSession(), []);

  const [activeTab,      setActiveTab]      = useState<TabType>(initial.activeTab ?? "siret");
  const [inputValue,     setInputValue]     = useState(initial.inputValue ?? "");
  const [inputFile,      setInputFile]      = useState<File | null>(null);
  const [financialImage, setFinancialImage] = useState<File | null>(null);

  const [advanced, setAdvanced] = useState<AdvancedSettings>({
    sizeDiscount:          initial.sizeDiscount          ?? DEFAULT_ADVANCED.sizeDiscount,
    competitiveAdjustment: initial.competitiveAdjustment ?? DEFAULT_ADVANCED.competitiveAdjustment,
    growthAdjustment:      initial.growthAdjustment      ?? DEFAULT_ADVANCED.growthAdjustment,
    valuationWeight:       initial.valuationWeight        ?? DEFAULT_ADVANCED.valuationWeight,
    alertMinEbitda:        initial.alertMinEbitda         ?? DEFAULT_ADVANCED.alertMinEbitda,
    alertMaxDebt:          initial.alertMaxDebt           ?? DEFAULT_ADVANCED.alertMaxDebt,
    esgWeightEnv:          initial.esgWeightEnv           ?? DEFAULT_ADVANCED.esgWeightEnv,
    esgWeightSoc:          initial.esgWeightSoc           ?? DEFAULT_ADVANCED.esgWeightSoc,
    esgWeightGov:          initial.esgWeightGov           ?? DEFAULT_ADVANCED.esgWeightGov,
    industryMultiples:     initial.industryMultiples      ?? DEFAULT_ADVANCED.industryMultiples,
  });

  const [pdfSettings, setPdfSettings] = useState<PdfSettings>({
    titleSize: "26px",
    bodySize: "14px",
    tableColumns: "auto",
    footerLeft:  initial.pdfFooterLeft  ?? `CONFIDENTIEL • ${new Date().toLocaleDateString("fr-FR")}`,
    footerRight: initial.pdfFooterRight ?? "DOCUMENT GÉNÉRÉ PAR IA",
    executiveSummary: initial.pdfExecutiveSummary ?? "",
    risks:       initial.pdfRisks       ?? "",
    annotations: initial.pdfAnnotations ?? "",
    excludedSections: initial.excludedSections ?? [],
    logo: null,
  });

  const [isHistoryOpen,   setIsHistoryOpen]   = useState(false);
  const [showPdfSettings, setShowPdfSettings] = useState(false);
  const [exportError,     setExportError]     = useState<string | null>(null);

  // ── Core hooks ─────────────────────────────────────────────────────────────
  const {
    loading, result, error, chartData,
    analyze, setResult, setChartData,
  } = useAnalysis({ activeTab, inputValue, inputFile, financialImage, advancedSettings: advanced });

  const { history, addEntry, deleteEntry } = useHistory();

  const { clearSession } = usePersistSession({
    result, chartData, activeTab, inputValue,
    executiveSummary: pdfSettings.executiveSummary,
    risks:            pdfSettings.risks,
    annotations:      pdfSettings.annotations,
    footerLeft:       pdfSettings.footerLeft,
    footerRight:      pdfSettings.footerRight,
    excludedSections: pdfSettings.excludedSections,
    advancedSettings: advanced,
  });

  const { isExporting, execute: executePdf } = usePdfExport({
    result: result ?? "",
    activeTabInput: activeTab === "siret" ? inputValue : "",
    settings: pdfSettings,
    onClose: () => setShowPdfSettings(false),
    onError: setExportError,
  });

  const { execute: executeWord } = useWordExport({ result: result ?? "", settings: pdfSettings });

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleAnalyze = async () => {
    const res = await analyze();
    if (!res) return;
    const meta = extractReportMetadata(res.result);
    if (meta.resumeExecutif) {
      setPdfSettings(prev => ({ ...prev, executiveSummary: meta.resumeExecutif }));
    }
    addEntry({
      id: Date.now().toString(),
      date: new Date().toISOString(),
      type: activeTab,
      inputValue:
        (activeTab === "image" || activeTab === "rubypayeur") && inputFile && !inputValue.trim()
          ? inputFile.name : inputValue,
      result: res.result,
      chartData: res.chartData,
    });
  };

  const handleNewValuation = () => {
    clearSession();
    setResult(null);
    setChartData(null);
    setInputValue("");
    setInputFile(null);
    setFinancialImage(null);
    setAdvanced(DEFAULT_ADVANCED);
    setActiveTab("siret");
    setPdfSettings(prev => ({ ...prev, logo: null, executiveSummary: "", risks: "", excludedSections: [] }));
    setShowPdfSettings(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRestore = (item: HistoryEntry) => {
    setResult(item.result);
    setChartData(item.chartData ?? null);
    setActiveTab(item.type);
    if (item.type !== "image" && item.type !== "rubypayeur") setInputValue(item.inputValue);
    else { setInputValue(""); setInputFile(null); }
    const meta = extractReportMetadata(item.result);
    if (meta.resumeExecutif) setPdfSettings(prev => ({ ...prev, executiveSummary: meta.resumeExecutif }));
    setIsHistoryOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ── Computed ───────────────────────────────────────────────────────────────
  const filteredResult = useMemo(() => {
    if (!result) return "";
    let r = result.replace(/<ResumeExecutif[^>]*>[\s\S]*?<\/ResumeExecutif[^>]*>/gi, "").trim();
    if (pdfSettings.excludedSections.length) {
      const parts = r.split(/(?=#{2,3} )/);
      r = parts.filter(part => {
        const m = part.match(/^#{2,3}\s+([^\n]+)/);
        if (m) return !pdfSettings.excludedSections.includes(m[1].replace(/\*|#/g, "").trim());
        return true;
      }).join("");
    }
    return sanitizeMarkdown(r);
  }, [result, pdfSettings.excludedSections]);

  const metadata = useMemo(() => result ? extractReportMetadata(result) : null, [result]);

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#FDFCFB] text-[#1A1A1A] font-sans p-4 md:p-8 flex flex-col border-[12px] md:border-[16px] border-[#F4F1ED] print:bg-white print:border-none print:p-0 print:m-0">

      {/* Header */}
      <header className="flex justify-between items-end border-b border-black pb-4 mb-6 print:hidden">
        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-widest font-semibold text-[#666]">Rapport de Valorisation Indicative v2.1</span>
          <h1 className="text-4xl md:text-5xl font-serif italic leading-none mt-1">ValoPME</h1>
        </div>
        <div className="text-right flex items-center gap-6">
          <button onClick={handleNewValuation}
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#1A1A1A] border-2 border-transparent hover:border-[#1A1A1A] px-2 py-1 transition-all">
            <span className="text-lg leading-none">+</span>
            <span className="hidden sm:inline pt-0.5">Nouvelle Valo</span>
          </button>
          <button onClick={() => setIsHistoryOpen(true)}
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#666] hover:text-black transition-colors">
            <History className="w-4 h-4" />
            <span className="hidden sm:inline pt-0.5">Historique</span>
          </button>
          <div className="hidden sm:block border-l border-black/10 pl-6 text-right">
            <span className="text-[10px] uppercase tracking-widest font-semibold block text-[#666]">Moteur IA</span>
            <span className="text-sm font-medium">Finance & M&A</span>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 w-full max-w-5xl mx-auto flex flex-col gap-8 print:gap-0 print:m-0 print:w-full print:max-w-none">

        <InputSection
          activeTab={activeTab}
          inputValue={inputValue}
          inputFile={inputFile}
          financialImage={financialImage}
          loading={loading}
          error={error ?? exportError}
          advancedSettings={advanced}
          onTabChange={t => { setActiveTab(t); }}
          onInputChange={setInputValue}
          onFileChange={setInputFile}
          onFinancialImageChange={setFinancialImage}
          onAdvancedSettingsChange={patch => setAdvanced(prev => ({ ...prev, ...patch }))}
          onAnalyze={handleAnalyze}
        />

        {/* Results */}
        {result && (
          <div className="flex flex-col lg:flex-row gap-6 mt-4 mb-16 print:block">

            {/* TOC sidebar */}
            {metadata && metadata.toc.length > 0 && (
              <aside className="hidden lg:block w-64 xl:w-72 flex-shrink-0 print:hidden relative">
                <div className="sticky top-8 bg-white border border-black/10 shadow-[0_4px_24px_rgba(0,0,0,0.02)] p-5 max-h-[calc(100vh-4rem)] overflow-y-auto">
                  <h3 className="text-[11px] uppercase tracking-widest font-bold text-[#1A1A1A] mb-4 border-b border-black/10 pb-3 flex items-center gap-2">
                    <List className="w-4 h-4" /> Sommaire Rapide
                  </h3>
                  <nav className="flex flex-col gap-3">
                    {metadata.toc.map((title, i) => (
                      <a key={i} href={`#${toSectionId(title)}`}
                        className="text-[13px] leading-snug text-[#666] hover:text-[#1A1A1A] hover:font-bold transition-all block border-l-2 border-transparent hover:border-[#1A1A1A] pl-2"
                        title={title}>
                        {title}
                      </a>
                    ))}
                  </nav>
                </div>
              </aside>
            )}

            {/* Report */}
            <section className="flex-1 bg-white border border-black/10 shadow-[0_4px_24px_rgba(0,0,0,0.02)] print:border-none print:shadow-none print:m-0 print:p-0 min-w-0">

              {/* Toolbar */}
              <div className="flex justify-end p-4 border-b border-black/5 bg-[#F9F7F5] print:hidden gap-3 flex-wrap">
                <button onClick={handleNewValuation}
                  className="flex items-center gap-2 border-2 border-transparent hover:border-[#1A1A1A] text-[#1A1A1A] px-4 py-2 text-xs uppercase tracking-widest font-bold transition-colors mr-auto">
                  + Nouvelle Valorisation
                </button>
                <button onClick={executeWord}
                  className="flex items-center gap-2 border-2 border-[#1A1A1A] hover:bg-[#F4F1ED] text-[#1A1A1A] px-4 py-2 text-xs uppercase tracking-widest font-bold transition-colors">
                  <FileText className="w-4 h-4" /> Exporter en Word
                </button>
                <button onClick={() => setShowPdfSettings(true)}
                  className="flex items-center gap-2 bg-[#1A1A1A] hover:bg-black text-white px-4 py-2 text-xs uppercase tracking-widest font-bold transition-colors">
                  <Download className="w-4 h-4" /> Exporter en PDF
                </button>
              </div>

              <div id="report-content">

                {/* PDF cover + TOC + optional pages */}
                {metadata && (
                  <>
                    {/* Cover page */}
                    <div className="pdf-only pdf-page-height p-10 relative">
                      <div className="absolute top-10 left-10 text-xl font-bold tracking-widest uppercase border-b-2 border-[#cbd5e1] pb-2 text-[#0f172a]">ValoPME</div>
                      {pdfSettings.logo && <LogoPreview file={pdfSettings.logo} />}
                      <div className="pt-24 max-w-3xl">
                        <h1 className="text-6xl font-serif italic mb-4 text-[#0f172a]">Rapport de Valorisation Indicative</h1>
                        <h2 className="text-5xl font-bold mb-12 text-[#0f172a] leading-tight">{metadata.companyName}</h2>
                        <div className="grid grid-cols-1 gap-6 text-xl text-[#334155] mt-12 bg-[#f8fafc] border-l-4 border-[#4f46e5] p-8">
                          {metadata.sector  && <MetaLine label="Secteur"             value={metadata.sector} />}
                          {metadata.siret   && <MetaLine label="SIRET"               value={metadata.siret} />}
                          {metadata.address && <MetaLine label="Adresse"             value={metadata.address} />}
                          {metadata.contact && <MetaLine label="Contact / Dirigeant" value={metadata.contact} />}
                          {metadata.site    && <MetaLine label="Site Web"            value={metadata.site} />}
                        </div>
                      </div>
                      <div className="absolute bottom-10 left-10 right-10 flex justify-between items-center text-sm font-bold uppercase tracking-widest text-[#64748b] border-t border-[#cbd5e1] pt-6">
                        <span>{pdfSettings.footerLeft}</span><span>{pdfSettings.footerRight}</span>
                      </div>
                    </div>

                    {/* Executive summary */}
                    {pdfSettings.executiveSummary && (
                      <PdfPage footerLeft={pdfSettings.footerLeft} footerRight={pdfSettings.footerRight}>
                        <h2 className="text-4xl font-serif italic mb-12 border-b border-[#cbd5e1] pb-6 text-[#0f172a]">Résumé Exécutif</h2>
                        <div id="rendered-executive-summary" className="prose prose-base sm:prose-lg max-w-none text-[#334155] whitespace-pre-wrap pb-20 prose-strong:font-bold prose-strong:text-[#1A1A1A]">
                          <Markdown components={markdownComponents as object} remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                            {sanitizeMarkdown(pdfSettings.executiveSummary)}
                          </Markdown>
                        </div>
                      </PdfPage>
                    )}

                    {/* Risks */}
                    {pdfSettings.risks && (
                      <PdfPage footerLeft={pdfSettings.footerLeft} footerRight={pdfSettings.footerRight}>
                        <h2 className="text-4xl font-serif italic mb-12 border-b border-[#cbd5e1] pb-6 text-[#0f172a]">Principaux Risques Identifiés</h2>
                        <div id="rendered-risks" className="prose prose-base sm:prose-lg max-w-none text-[#334155] whitespace-pre-wrap pb-20">
                          <Markdown components={markdownComponents as object} remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                            {sanitizeMarkdown(pdfSettings.risks)}
                          </Markdown>
                        </div>
                      </PdfPage>
                    )}

                    {/* TOC page */}
                    <div className="pdf-only page-break-section pdf-page-height p-12">
                      <h2 className="text-4xl font-serif italic mb-12 border-b border-[#cbd5e1] pb-6 text-[#0f172a]">Sommaire</h2>
                      <div className="flex flex-col gap-6 max-w-4xl mx-auto">
                        {metadata.toc.map((item, i) => (
                          <div key={i} className="flex justify-between items-end w-full">
                            <span className="text-xl font-medium text-[#1e293b] bg-white pr-4">{item}</span>
                            <div className="flex-grow border-b-2 border-dotted border-[#cbd5e1] mb-1.5 mx-4" />
                            <span id={`toc-page-${i}`} className="text-lg font-bold text-[#0f172a] bg-white pl-4">
                              {String(i + 3).padStart(2, "0")}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Report body */}
                <div className="p-6 sm:p-10 print:p-0 page-break-section">
                  {chartData?.financials?.length ? <FinancialDashboard chartData={chartData} /> : null}

                  {/* Prose */}
                  <div id="main-report-prose" className={cn(
                    "prose prose-sm sm:prose-base max-w-none",
                    "prose-headings:text-[#1A1A1A]",
                    "prose-h2:font-serif prose-h2:italic prose-h2:text-3xl sm:prose-h2:text-4xl prose-h2:border-b prose-h2:border-black prose-h2:pb-4 prose-h2:mb-8",
                    "prose-h3:font-sans prose-h3:text-[11px] prose-h3:uppercase prose-h3:tracking-widest prose-h3:font-bold prose-h3:bg-[#F4F1ED] prose-h3:px-3 prose-h3:py-2 prose-h3:mt-10 prose-h3:mb-4",
                    "prose-p:text-[#444] prose-p:leading-relaxed prose-p:text-[13px] sm:prose-p:text-[14px] print:prose-p:text-black",
                    "prose-strong:font-bold prose-strong:text-[#1A1A1A]",
                    "prose-table:w-full prose-table:text-left prose-table:text-[12px] sm:prose-table:text-[13px] prose-table:border-collapse prose-table:my-6",
                    "prose-th:font-serif prose-th:italic prose-th:font-medium prose-th:py-3 prose-th:px-2 prose-th:border-b prose-th:border-black prose-th:text-[#1A1A1A]",
                    "prose-td:py-3 prose-td:px-2 prose-td:border-b prose-td:border-black/5 prose-td:break-normal prose-td:text-[#444] print:prose-td:text-black",
                    "prose-ul:text-[12px] sm:prose-ul:text-[13px] prose-ul:text-[#444] prose-ul:list-disc prose-ul:pl-4 prose-li:my-1 print:prose-ul:text-black",
                    "prose-hr:border-black/10 prose-hr:my-8",
                    "prose-blockquote:border-l-[4px] prose-blockquote:border-[#F4F1ED] prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:text-[#666]"
                  )}>
                    <Markdown
                      remarkPlugins={[remarkGfm]}
                      rehypePlugins={[rehypeRaw]}
                      components={{
                        ...(markdownComponents as object),
                        h3: ({ node: _n, ...props }: { node?: unknown; [k: string]: unknown }) => {
                          const text = String(props.children ?? "");
                          const id = toSectionId(text);
                          if (text.includes("Calcul et Analyse du ROIC") && chartData?.roic?.length) {
                            const latest = chartData.roic[chartData.roic.length - 1];
                            const wacc = chartData.dcfParams?.wacc ?? 0;
                            const destroying = wacc > 0 && (latest?.roic ?? 0) < wacc;
                            return (
                              <>
                                <h3 id={id} className="scroll-mt-24" {...props} />
                                {destroying && (
                                  <div className="mt-4 mb-4 p-4 bg-orange-50 border border-orange-200 rounded-md flex items-start gap-3">
                                    <span className="text-orange-500 mt-0.5">⚠️</span>
                                    <div>
                                      <h4 className="text-sm font-bold text-orange-800 uppercase tracking-wide">Alerte : Destruction de valeur (ROIC &lt; WACC)</h4>
                                      <p className="text-xs text-orange-700 mt-1">ROIC ({latest?.roic}%) &lt; WACC ({wacc}%). Les capitaux investis ne couvrent pas leur coût de financement.</p>
                                    </div>
                                  </div>
                                )}
                                <div className="mt-8 mb-8 border border-black/5 p-6 bg-white shadow-sm avoid-break-inside not-prose">
                                  <h4 className="text-[10px] uppercase font-bold text-[#666] mb-6 text-center">Comparaison Marges vs ROIC</h4>
                                  <div className="h-[300px] w-full max-w-lg mx-auto">
                                    <ResponsiveContainer width="100%" height="100%">
                                      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={chartData.roic}>
                                        <PolarGrid stroke="#e2e8f0" />
                                        <PolarAngleAxis dataKey="year" tick={{ fill: "#475569", fontSize: 12, fontWeight: 500 }} />
                                        <PolarRadiusAxis angle={90} domain={[0, "auto"]} tick={{ fill: "#94a3b8", fontSize: 10 }} />
                                        <Radar name="Marge Opérationnelle (%)" dataKey="margeOp" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.4} isAnimationActive={false} />
                                        <Radar name="ROIC (%)" dataKey="roic" stroke="#10b981" fill="#10b981" fillOpacity={0.4} isAnimationActive={false} />
                                        <RechartsTooltip content={<CustomRoicTooltip />} />
                                        <RechartsLegend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} iconType="circle" />
                                      </RadarChart>
                                    </ResponsiveContainer>
                                  </div>
                                </div>
                              </>
                            );
                          }
                          return <h3 id={id} className="scroll-mt-24" {...props} />;
                        },
                      }}
                    >
                      {filteredResult}
                    </Markdown>
                  </div>

                  {/* Charts */}
                  {chartData?.financials && chartData.balance && (
                    <FinancialCharts
                      chartData={chartData}
                      industryMultiples={advanced.industryMultiples}
                      esgWeightEnv={advanced.esgWeightEnv}
                      esgWeightSoc={advanced.esgWeightSoc}
                      esgWeightGov={advanced.esgWeightGov}
                    />
                  )}
                </div>

                {/* Annotations PDF page */}
                {pdfSettings.annotations && (
                  <div className="pdf-only page-break-section p-12 relative pdf-page-height flex flex-col">
                    <h2 className="text-4xl font-serif italic mb-12 border-b border-[#cbd5e1] pb-6 text-[#0f172a]">Remarques et Annotations</h2>
                    <div id="rendered-annotations" className="prose prose-base sm:prose-lg max-w-none text-[#334155] whitespace-pre-wrap flex-1">
                      <Markdown components={markdownComponents as object} remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                        {sanitizeMarkdown(pdfSettings.annotations)}
                      </Markdown>
                    </div>
                    <div className="absolute bottom-10 left-10 right-10 flex justify-between items-center text-sm font-bold uppercase tracking-widest text-[#64748b] border-t border-[#cbd5e1] pt-6">
                      <span>{pdfSettings.footerLeft}</span><span>{pdfSettings.footerRight}</span>
                    </div>
                  </div>
                )}

                {/* Footer strip */}
                <div className="bg-[#F9F7F5] border-t border-black/5 px-6 py-4 flex justify-between items-center text-[10px] text-[#888] uppercase tracking-widest font-semibold">
                  <div>Avertissement : Estimation indicative, non certifiée (Art. 1592 Code Civil).</div>
                  <div className="hidden sm:block">ValoPME • Réf: AI-M&A</div>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Modals */}
      {isHistoryOpen && (
        <HistorySidebar
          history={history}
          onClose={() => setIsHistoryOpen(false)}
          onRestore={handleRestore}
          onDelete={deleteEntry}
        />
      )}
      {showPdfSettings && (
        <PdfSettingsModal
          settings={pdfSettings}
          onChange={patch => setPdfSettings(prev => ({ ...prev, ...patch }))}
          result={result ?? ""}
          isExporting={isExporting}
          onClose={() => setShowPdfSettings(false)}
          onExport={executePdf}
        />
      )}
    </div>
  );
}

// ─── Local helpers ────────────────────────────────────────────────────────────

const MetaLine = ({ label, value }: { label: string; value: string }) => (
  <div>
    <span className="font-bold text-[#0f172a] uppercase tracking-wider text-sm block mb-1">{label}</span>
    {value}
  </div>
);

const PdfPage = ({ children, footerLeft, footerRight }: {
  children: React.ReactNode; footerLeft: string; footerRight: string;
}) => (
  <div className="pdf-only page-break-section pdf-page-height p-12 relative">
    {children}
    <div className="absolute bottom-10 left-10 right-10 flex justify-between items-center text-sm font-bold uppercase tracking-widest text-[#64748b] border-t border-[#cbd5e1] pt-6">
      <span>{footerLeft}</span><span>{footerRight}</span>
    </div>
  </div>
);

/** Stable object URL — no memory leak */
const LogoPreview = ({ file }: { file: File }) => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url ? (
    <div className="absolute top-10 right-10">
      <img src={url} alt="Logo" className="h-20 object-contain" />
    </div>
  ) : null;
};
