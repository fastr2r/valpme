// ─── Chart / Report Data ───────────────────────────────────────────────────

export interface FinancialYear {
  year: string;
  ca: number;
  ebitda: number;
  rn: number;
}

export interface BalanceItem {
  name: string;
  value: number;
}

export interface RatioYear {
  year: string;
  margeBrute: number;
  tauxEbitda: number;
  rentabiliteNette: number;
  debtToEquity: number;
  currentRatio: number;
  solvabilite?: number;
}

export interface WorkingCapitalYear {
  year: string;
  fdr: number;
  bfr: number;
  tresorerie: number;
  bfrDays?: number;
}

export interface LboScenario {
  scenario: string;
  tri: number;
  dscr: number;
}

export interface DcfYear {
  year: string;
  fcfBrut: number;
  fcfActualise: number;
}

export interface DcfParams {
  wacc: number;
  growthRate: number;
  npv: number;
  terminalValue: number;
  netDebt: number;
  enterpriseValue: number;
}

export interface DcfSensitivity {
  growthRates: number[];
  rows: { wacc: number; values: number[] }[];
}

export interface PeerComparable {
  name: string;
  margin: number;
  growth: number;
  size: number;
}

export interface EsgItem {
  category: string;
  score: number;
}

export interface RoicYear {
  year: string;
  margeOp: number;
  roic: number;
}

export interface FinalValuation {
  pessimist: number;
  central: number;
  optimist: number;
  retenue: number;
}

export interface ChartData {
  financials: FinancialYear[];
  balance: BalanceItem[];
  ratios?: RatioYear[];
  workingCapital?: WorkingCapitalYear[];
  lboSensitivity?: LboScenario[];
  dcf?: DcfYear[];
  dcfParams?: DcfParams;
  dcfSensitivity?: DcfSensitivity;
  peerComparables?: PeerComparable[];
  esg?: EsgItem[];
  roic?: RoicYear[];
  finalValuation?: FinalValuation;
}

// ─── App State ──────────────────────────────────────────────────────────────

export type TabType = "siret" | "url" | "name" | "advanced" | "image" | "rubypayeur";

export interface HistoryEntry {
  id: string;
  date: string;
  type: TabType;
  inputValue: string;
  result: string;
  chartData?: ChartData | null;
}

export interface ReportMetadata {
  companyName: string;
  siret: string;
  address: string;
  sector: string;
  contact: string;
  site: string;
  toc: string[];
  resumeExecutif: string;
}

// ─── API ────────────────────────────────────────────────────────────────────

export interface SuggestionResult {
  siren: string;
  nom_complet?: string;
  nom_raison_sociale?: string;
  siege?: {
    siret?: string;
    adresse?: string;
    activite_principale_registre_metiers?: string;
  };
  activite_principale?: string;
  nature_juridique?: string;
  categorie_entreprise?: string;
  dirigeants?: { prenoms?: string; nom?: string; qualite?: string }[];
  nombre_etablissements_ouverts?: number;
  date_creation?: string;
  tranche_effectif_salarie?: string;
}

export interface NafMultiplesResult {
  naf: string;
  margin: number;
  growth: number;
  multiple: number;
  bfrDays?: number;
}

// ─── Advanced Settings ───────────────────────────────────────────────────────

export interface AdvancedSettings {
  sizeDiscount: string;
  competitiveAdjustment: string;
  growthAdjustment: string;
  valuationWeight: string;
  alertMinEbitda: string;
  alertMaxDebt: string;
  esgWeightEnv: string;
  esgWeightSoc: string;
  esgWeightGov: string;
  industryMultiples: NafMultiplesResult | null;
}

// ─── PDF Settings ───────────────────────────────────────────────────────────

export interface PdfSettings {
  titleSize: string;
  bodySize: string;
  tableColumns: string;
  footerLeft: string;
  footerRight: string;
  executiveSummary: string;
  risks: string;
  annotations: string;
  excludedSections: string[];
  logo: File | null;
}

// ─── Persisted Session ──────────────────────────────────────────────────────

export interface PersistedSession {
  result?: string;
  chartData?: ChartData | null;
  activeTab?: TabType;
  inputValue?: string;
  pdfExecutiveSummary?: string;
  pdfRisks?: string;
  pdfAnnotations?: string;
  pdfFooterLeft?: string;
  pdfFooterRight?: string;
  excludedSections?: string[];
  sizeDiscount?: string;
  competitiveAdjustment?: string;
  growthAdjustment?: string;
  valuationWeight?: string;
  alertMinEbitda?: string;
  alertMaxDebt?: string;
  esgWeightEnv?: string;
  esgWeightSoc?: string;
  esgWeightGov?: string;
  industryMultiples?: NafMultiplesResult | null;
}
