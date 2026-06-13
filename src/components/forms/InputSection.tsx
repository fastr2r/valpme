import { useRef, useState, useEffect } from "react";
import {
  Building2, Globe, FileImage, Search, Loader2, TextSearch,
  SlidersHorizontal, ChevronDown, ChevronUp, ClipboardPaste, X,
} from "lucide-react";
import * as XLSX from "xlsx";
import { cn, formatValue } from "../../lib/utils";
import type { TabType, AdvancedSettings, NafMultiplesResult, SuggestionResult } from "../../types";

export const TABS = [
  { id: "siret"      as TabType, label: "SIRET / SIREN",            icon: Building2,    placeholder: "Ex: 40483304800022" },
  { id: "url"        as TabType, label: "Site Internet",             icon: Globe,        placeholder: "Ex: https://www.doctolib.fr/" },
  { id: "name"       as TabType, label: "Nom Commercial",            icon: Search,       placeholder: "Ex: Alan, Spendesk..." },
  { id: "advanced"   as TabType, label: "Recherche Avancée",         icon: TextSearch,   placeholder: "Mots-clés, localisation..." },
  { id: "rubypayeur" as TabType, label: "Fichier de données RubyPayeur", icon: ClipboardPaste, placeholder: "Collez le texte RubyPayeur..." },
  { id: "image"      as TabType, label: "Image / Logo",              icon: FileImage,    placeholder: "Uploader une capture d'écran" },
] as const;

interface Props {
  activeTab: TabType;
  inputValue: string;
  inputFile: File | null;
  financialImage: File | null;
  loading: boolean;
  error: string | null;
  advancedSettings: AdvancedSettings;
  onTabChange: (t: TabType) => void;
  onInputChange: (v: string) => void;
  onFileChange: (f: File | null) => void;
  onFinancialImageChange: (f: File | null) => void;
  onAdvancedSettingsChange: (patch: Partial<AdvancedSettings>) => void;
  onAnalyze: () => void;
}

export const InputSection = ({
  activeTab, inputValue, inputFile, financialImage, loading, error,
  advancedSettings, onTabChange, onInputChange, onFileChange,
  onFinancialImageChange, onAdvancedSettingsChange, onAnalyze,
}: Props) => {
  const fileInputRef      = useRef<HTMLInputElement>(null);
  const finFileInputRef   = useRef<HTMLInputElement>(null);
  const suggestionRef     = useRef<HTMLDivElement>(null);

  const [showAdvanced, setShowAdvanced]       = useState(false);
  const [suggestions, setSuggestions]         = useState<SuggestionResult[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSug, setLoadingSug]           = useState(false);
  const [nafSearch, setNafSearch]             = useState("");
  const [searchingNaf, setSearchingNaf]       = useState(false);

  // Close suggestions on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (suggestionRef.current && !suggestionRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Autocomplete suggestions
  useEffect(() => {
    if ((activeTab !== "name" && activeTab !== "advanced") || inputValue.length < 3) {
      setShowSuggestions(false);
      return;
    }
    const timer = setTimeout(async () => {
      setLoadingSug(true);
      try {
        const res = await fetch(`/api/entreprise-search?q=${encodeURIComponent(inputValue)}&per_page=5`);
        if (!res.ok) throw new Error("Erreur réseau");
        const data = await res.json();
        setSuggestions(data.results ?? []);
        setShowSuggestions(true);
      } catch {
        setSuggestions([]);
      } finally {
        setLoadingSug(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [inputValue, activeTab]);

  // Global paste handler for images
  useEffect(() => {
    const handler = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith("image/")) {
          const blob = items[i].getAsFile();
          if (!blob) continue;
          if (activeTab === "siret") onFinancialImageChange(blob);
          else if (activeTab === "image" || activeTab === "rubypayeur") onFileChange(blob);
        }
      }
    };
    window.addEventListener("paste", handler);
    return () => window.removeEventListener("paste", handler);
  }, [activeTab, onFileChange, onFinancialImageChange]);

  const handleNafSearch = async () => {
    if (!nafSearch.trim()) return;
    setSearchingNaf(true);
    try {
      const res = await fetch(`/api/naf-multiples?naf=${encodeURIComponent(nafSearch.trim())}`);
      if (!res.ok) throw new Error("Erreur NAF");
      const data: NafMultiplesResult = await res.json();
      onAdvancedSettingsChange({ industryMultiples: data });
    } catch {
      // silently fail — errors shown at higher level
    } finally {
      setSearchingNaf(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !loading) { e.preventDefault(); onAnalyze(); }
  };

  return (
    <section className="bg-white border border-black/10 shadow-[0_4px_24px_rgba(0,0,0,0.02)] overflow-hidden print:hidden">
      {/* Tabs */}
      <div className="border-b border-black/5 bg-[#F9F7F5]">
        <nav className="flex divide-x divide-black/5 overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={cn(
                  "flex items-center gap-2 px-6 py-4 text-[10px] sm:text-xs font-semibold uppercase tracking-widest transition-all flex-1 justify-center whitespace-nowrap",
                  active ? "bg-white text-black shadow-[inset_0_2px_0_#000]" : "text-[#666] hover:text-black hover:bg-black/5"
                )}>
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-6 sm:p-8">
        <h2 className="text-[10px] uppercase tracking-widest font-bold mb-4 border-b border-black/10 pb-2">
          1. Identification de la Cible
        </h2>

        <div className="flex flex-col gap-4">
          {/* Input area */}
          {activeTab !== "image" ? (
            <div className="flex flex-col gap-4">
              <div className="relative" ref={suggestionRef}>
                {activeTab === "rubypayeur" ? (
                  <div className="flex flex-col gap-4">
                    <textarea
                      className="w-full h-32 border border-black/20 bg-[#FDFCFB] px-4 py-3 text-sm focus:outline-none focus:border-black transition-colors rounded-none placeholder:text-[#888] resize-y"
                      placeholder={TABS.find((t) => t.id === activeTab)?.placeholder}
                      value={inputValue} onChange={(e) => onInputChange(e.target.value)} disabled={loading}
                    />
                    <div className="flex items-center gap-4 py-2">
                      <div className="flex-1 h-px bg-black/10" />
                      <span className="text-[10px] uppercase font-bold text-[#666] tracking-widest">OU / ET</span>
                      <div className="flex-1 h-px bg-black/10" />
                    </div>
                    <div className="w-full border-2 border-dashed border-black/20 bg-[#FDFCFB] p-4 flex flex-col items-center justify-center hover:bg-[#F4F1ED] transition-colors cursor-pointer"
                      onClick={() => fileInputRef.current?.click()}>
                      <input type="file" accept="image/*,application/pdf,.csv,.xlsx,.xls"
                        onChange={(e) => e.target.files?.[0] && onFileChange(e.target.files[0])}
                        ref={fileInputRef} className="hidden" />
                      <FileImage className="w-6 h-6 text-[#666] mb-2" />
                      <p className="text-sm font-medium text-[#1A1A1A] mb-1">{inputFile ? inputFile.name : "Téléverser un PDF ou Image RubyPayeur"}</p>
                    </div>
                  </div>
                ) : (
                  <input
                    type={activeTab === "url" ? "url" : "text"}
                    className="w-full border border-black/20 bg-[#FDFCFB] px-4 py-3 text-sm focus:outline-none focus:border-black transition-colors rounded-none placeholder:text-[#888]"
                    placeholder={TABS.find((t) => t.id === activeTab)?.placeholder}
                    value={inputValue} onChange={(e) => onInputChange(e.target.value)}
                    onKeyDown={handleKeyDown} disabled={loading}
                  />
                )}

                {/* Autocomplete dropdown */}
                {showSuggestions && (activeTab === "name" || activeTab === "advanced") && inputValue.length >= 3 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-black/20 shadow-lg max-h-60 overflow-y-auto">
                    {loadingSug ? (
                      <div className="p-4 text-sm text-[#666] text-center">Recherche en cours...</div>
                    ) : suggestions.length > 0 ? (
                      suggestions.map((s) => (
                        <button key={s.siren}
                          onClick={() => { onInputChange(s.siren); onTabChange("siret"); setShowSuggestions(false); }}
                          className="w-full text-left p-3 hover:bg-black/5 border-b border-black/5 last:border-0 transition-colors flex flex-col">
                          <span className="font-semibold text-sm">{s.nom_complet ?? s.nom_raison_sociale}</span>
                          <span className="text-xs text-[#666] mt-1">
                            SIREN : <span className="font-mono">{s.siren}</span> • {s.siege?.adresse ?? "Adresse non disponible"}
                            {s.activite_principale ? ` • NAF: ${s.activite_principale}` : ""}
                          </span>
                        </button>
                      ))
                    ) : (
                      <div className="p-4 text-sm text-[#666] text-center">Aucune entreprise trouvée</div>
                    )}
                  </div>
                )}
              </div>

              {/* Financial file upload (SIRET tab only) */}
              {activeTab === "siret" && (
                <div className="w-full animate-in fade-in slide-in-from-top-2 border-t border-black/10 pt-4 mt-4">
                  <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
                    <div className="flex-1">
                      <label className="block text-[10px] uppercase font-bold text-[#666] mb-1">Données financières (Optionnel)</label>
                      <p className="text-xs text-[#888]">Importez une capture d'écran, un PDF ou un fichier <span className="font-semibold text-black">CSV/Excel</span>.</p>
                    </div>
                    <input type="file" accept="image/*,application/pdf,.csv,.xlsx,.xls" ref={finFileInputRef} style={{ display: "none" }}
                      onChange={(e) => e.target.files?.[0] && onFinancialImageChange(e.target.files[0])} />
                    <button type="button" onClick={() => finFileInputRef.current?.click()}
                      className="bg-[#F4F1ED] hover:bg-[#E6E0D8] text-black text-[11px] uppercase tracking-widest font-bold px-6 py-3 transition-colors border border-black/10 flex items-center whitespace-nowrap">
                      <FileImage className="w-4 h-4 mr-2" /> Importer un fichier
                    </button>
                  </div>
                  {financialImage && (
                    <div className="mt-4 relative bg-[#F4F1ED] p-2 border border-black/10 inline-block">
                      <button onClick={() => onFinancialImageChange(null)}
                        className="absolute -top-2 -right-2 bg-black text-white rounded-full p-1 hover:bg-black/80 transition-colors z-10">
                        <X className="w-3 h-3" />
                      </button>
                      {financialImage.name.match(/\.(pdf)$/i) ? (
                        <div className="h-20 w-32 flex flex-col items-center justify-center bg-gray-100 text-xs font-semibold text-center border-2 border-dashed border-gray-300">
                          <span className="text-red-500 mb-1 font-bold">PDF</span>
                          <span className="truncate w-full px-2">{financialImage.name}</span>
                        </div>
                      ) : financialImage.name.match(/\.(csv|xlsx|xls)$/i) ? (
                        <div className="h-20 w-32 flex flex-col items-center justify-center bg-gray-100 text-xs font-semibold text-center border-2 border-dashed border-gray-300">
                          <span className="text-green-600 mb-1 font-bold">EXCEL / CSV</span>
                          <span className="truncate w-full px-2">{financialImage.name}</span>
                        </div>
                      ) : (
                        <FinancialImagePreview file={financialImage} />
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            // Image drop zone
            <div className="w-full border-2 border-dashed border-black/20 bg-[#FDFCFB] p-6 flex flex-col items-center justify-center hover:bg-[#F4F1ED] transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}>
              <input type="file" accept="image/*,application/pdf,.csv,.xlsx,.xls"
                onChange={(e) => e.target.files?.[0] && onFileChange(e.target.files[0])}
                ref={fileInputRef} className="hidden" />
              <FileImage className="w-8 h-8 text-[#666] mb-3" />
              <p className="text-sm font-medium text-[#1A1A1A] mb-1">{inputFile ? inputFile.name : "Téléverser un document ou logo"}</p>
              <p className="text-xs text-[#666] uppercase tracking-widest">Cliquez ou glissez l'image</p>
            </div>
          )}

          {/* Advanced settings toggle */}
          <div className="w-full mt-4">
            <button onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#666] hover:text-black transition-colors">
              <SlidersHorizontal className="w-4 h-4" />
              <span>Paramètres Avancés de Valorisation</span>
              {showAdvanced ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />}
            </button>

            {showAdvanced && (
              <AdvancedSettingsPanel
                settings={advancedSettings}
                onChange={onAdvancedSettingsChange}
                nafSearch={nafSearch}
                setNafSearch={setNafSearch}
                searchingNaf={searchingNaf}
                onNafSearch={handleNafSearch}
              />
            )}
          </div>

          {/* Analyze button */}
          <div className="w-full flex justify-end mt-6">
            <button
              className="bg-[#1A1A1A] hover:bg-black text-white text-xs uppercase tracking-widest font-bold py-3 px-8 transition-colors flex items-center justify-center whitespace-nowrap min-w-[200px]"
              onClick={onAnalyze} disabled={loading}>
              {loading ? (
                <><Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" />Analyse en cours...</>
              ) : "Lancer l'analyse"}
            </button>
          </div>
        </div>

        {/* Error display */}
        {error && (
          <div className="mt-4 p-4 bg-[#F4F1ED] text-[#9A3412] text-xs uppercase tracking-wide font-medium border border-[#E6E0D8] flex items-start gap-2">
            <span className="font-bold">Erreur :</span> {error}
          </div>
        )}
      </div>
    </section>
  );
};

// ─── Financial image preview — uses a stable object URL ─────────────────────

const FinancialImagePreview = ({ file }: { file: File }) => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const objUrl = URL.createObjectURL(file);
    setUrl(objUrl);
    return () => URL.revokeObjectURL(objUrl);
  }, [file]);
  if (!url) return null;
  return <img src={url} alt="Données financières" className="h-20 object-contain" />;
};

// ─── Advanced settings panel ─────────────────────────────────────────────────

interface AdvancedPanelProps {
  settings: AdvancedSettings;
  onChange: (patch: Partial<AdvancedSettings>) => void;
  nafSearch: string;
  setNafSearch: (v: string) => void;
  searchingNaf: boolean;
  onNafSearch: () => void;
}

const AdvancedSettingsPanel = ({ settings, onChange, nafSearch, setNafSearch, searchingNaf, onNafSearch }: AdvancedPanelProps) => (
  <div className="mt-4 p-5 bg-[#F9F7F5] border border-black/5 grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-top-2">
    {/* Valuation adjustments */}
    <SelectField label="Décote de taille" value={settings.sizeDiscount} onChange={(v) => onChange({ sizeDiscount: v })}>
      <option value="0%">Aucune (0%)</option>
      <option value="5%">Faible (5%)</option>
      <option value="10%">Moyenne (10%)</option>
      <option value="20%">Forte (20%)</option>
      <option value="30%">Très forte (30%)</option>
    </SelectField>

    <SelectField label="Ajustement Concurrentiel" value={settings.competitiveAdjustment} onChange={(v) => onChange({ competitiveAdjustment: v })}>
      <option value="-20%">Prime Leader (+20%)</option>
      <option value="-10%">Avantage (+10%)</option>
      <option value="0%">Neutre (0%)</option>
      <option value="10%">Désavantage (-10%)</option>
      <option value="20%">Forte concurrence (-20%)</option>
    </SelectField>

    <SelectField label="Ajustement Croissance" value={settings.growthAdjustment} onChange={(v) => onChange({ growthAdjustment: v })}>
      <option value="-20%">Forte prime croissance (+20%)</option>
      <option value="-10%">Prime modérée (+10%)</option>
      <option value="0%">Neutre (0%)</option>
      <option value="10%">Décote déclin (-10%)</option>
    </SelectField>

    <SelectField label="Pondération des méthodes" value={settings.valuationWeight} onChange={(v) => onChange({ valuationWeight: v })}>
      <option value="Équilibrée">Équilibrée (Moyenne simple)</option>
      <option value="Priorité Multiples (70%) / DCF (30%)">Priorité Multiples (70%)</option>
      <option value="Priorité DCF (70%) / Multiples (30%)">Priorité DCF (70%)</option>
      <option value="Priorité Patrimoniale (Pondération 50%)">Priorité Patrimoniale (VNC)</option>
    </SelectField>

    {/* Alert thresholds */}
    <div className="md:col-span-2 pt-2 border-t border-black/5 mt-2">
      <p className="text-[11px] font-bold text-[#444] uppercase tracking-wider mb-4">Seuils d'alertes personnalisés</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <TextInput label="Seuil minimal d'EBITDA" placeholder="ex: 5% ou 100 k€" value={settings.alertMinEbitda}
          onChange={(v) => onChange({ alertMinEbitda: v })} hint="Badge si EBITDA (N) inférieur" />
        <TextInput label="Seuil maximal de Dette" placeholder="ex: 3x EBITDA ou 500 k€" value={settings.alertMaxDebt}
          onChange={(v) => onChange({ alertMaxDebt: v })} hint="Badge si endettement net supérieur" />
      </div>
    </div>

    {/* NAF multiples */}
    <div className="md:col-span-2 pt-2 border-t border-black/5 mt-2">
      <div className="flex justify-between items-center mb-4">
        <p className="text-[11px] font-bold text-[#444] uppercase tracking-wider">Multiples du Secteur (NAF/APE)</p>
        {settings.industryMultiples && (
          <span className="text-[10px] px-2 py-0.5 bg-green-100 text-green-700 font-bold border border-green-200">
            Trouvés : {settings.industryMultiples.naf}
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <input type="text" placeholder="ex: 6201Z" value={nafSearch} onChange={(e) => setNafSearch(e.target.value.toUpperCase())}
          className="w-full p-2 text-sm border border-black/10 bg-white focus:outline-none focus:ring-1 focus:ring-black/20 uppercase placeholder:normal-case placeholder:text-gray-400" />
        <button onClick={onNafSearch} disabled={searchingNaf || !nafSearch.trim()}
          className="bg-black text-white px-4 py-2 text-sm font-semibold hover:bg-black/80 transition-colors disabled:opacity-50 flex items-center whitespace-nowrap">
          {searchingNaf ? <Loader2 className="w-4 h-4 animate-spin" /> : "Rechercher"}
        </button>
      </div>
      {settings.industryMultiples && (
        <div className="grid grid-cols-4 gap-2 mt-3">
          {[
            { label: "Marge moy.", value: formatValue(settings.industryMultiples.margin, "percent") },
            { label: "Croissance moy.", value: formatValue(settings.industryMultiples.growth, "percent") },
            { label: "Multiple moy.", value: `${Number(settings.industryMultiples.multiple).toFixed(1)}x` },
            ...(settings.industryMultiples.bfrDays !== undefined ? [{ label: "BFR moy.", value: `${settings.industryMultiples.bfrDays}j` }] : []),
          ].map(({ label, value }, i) => (
            <div key={i} className="bg-white border border-black/5 p-2 text-center">
              <div className="text-[9px] font-bold text-[#666] uppercase mb-1">{label}</div>
              <div className="text-sm font-bold text-black">{value}</div>
            </div>
          ))}
        </div>
      )}
    </div>

    {/* ESG weights */}
    <div className="md:col-span-2 pt-2 border-t border-black/5 mt-2">
      <p className="text-[11px] font-bold text-[#444] uppercase tracking-wider mb-4">Pondération des critères ESG</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <TextInput label="Environnement (E)" placeholder="ex: 33%" value={settings.esgWeightEnv}
          onChange={(v) => onChange({ esgWeightEnv: v })} hint="Poids dans le score global" />
        <TextInput label="Social (S)" placeholder="ex: 33%" value={settings.esgWeightSoc}
          onChange={(v) => onChange({ esgWeightSoc: v })} hint="Poids dans le score global" />
        <TextInput label="Gouvernance (G)" placeholder="ex: 34%" value={settings.esgWeightGov}
          onChange={(v) => onChange({ esgWeightGov: v })} hint="Poids dans le score global" />
      </div>
    </div>
  </div>
);

// ─── Helpers ─────────────────────────────────────────────────────────────────

const SelectField = ({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) => (
  <div>
    <label className="block text-[10px] uppercase font-bold text-[#666] mb-2">{label}</label>
    <select value={value} onChange={(e) => onChange(e.target.value)}
      className="w-full p-2 text-sm border border-black/10 bg-white focus:outline-none focus:ring-1 focus:ring-black/20">
      {children}
    </select>
  </div>
);

const TextInput = ({ label, placeholder, value, onChange, hint }: { label: string; placeholder: string; value: string; onChange: (v: string) => void; hint?: string }) => (
  <div>
    <label className="block text-[10px] uppercase font-bold text-[#666] mb-2">{label}</label>
    <input type="text" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)}
      className="w-full p-2 text-sm border border-black/10 bg-white focus:outline-none focus:ring-1 focus:ring-black/20 placeholder:text-gray-400" />
    {hint && <p className="text-[9px] text-[#888] mt-1 italic">{hint}</p>}
  </div>
);
