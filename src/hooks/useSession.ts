import { useEffect, useCallback } from "react";
import type { ChartData, TabType, AdvancedSettings, PersistedSession } from "../types";
import { safeLocalStorageGet, safeLocalStorageSet } from "../lib/utils";

const SESSION_KEY = "valopme_current_session";

export const getInitialSession = (): PersistedSession =>
  safeLocalStorageGet<PersistedSession>(SESSION_KEY) ?? {};

interface SessionState {
  result: string | null;
  chartData: ChartData | null;
  activeTab: TabType;
  inputValue: string;
  executiveSummary: string;
  risks: string;
  annotations: string;
  footerLeft: string;
  footerRight: string;
  excludedSections: string[];
  advancedSettings: AdvancedSettings;
}

export const usePersistSession = (state: SessionState) => {
  useEffect(() => {
    if (!state.result) return;

    const session: PersistedSession = {
      result:               state.result,
      chartData:            state.chartData,
      activeTab:            state.activeTab,
      inputValue:           state.inputValue,
      pdfExecutiveSummary:  state.executiveSummary,
      pdfRisks:             state.risks,
      pdfAnnotations:       state.annotations,
      pdfFooterLeft:        state.footerLeft,
      pdfFooterRight:       state.footerRight,
      excludedSections:     state.excludedSections,
      sizeDiscount:         state.advancedSettings.sizeDiscount,
      competitiveAdjustment: state.advancedSettings.competitiveAdjustment,
      growthAdjustment:     state.advancedSettings.growthAdjustment,
      valuationWeight:      state.advancedSettings.valuationWeight,
      alertMinEbitda:       state.advancedSettings.alertMinEbitda,
      alertMaxDebt:         state.advancedSettings.alertMaxDebt,
      esgWeightEnv:         state.advancedSettings.esgWeightEnv,
      esgWeightSoc:         state.advancedSettings.esgWeightSoc,
      esgWeightGov:         state.advancedSettings.esgWeightGov,
      industryMultiples:    state.advancedSettings.industryMultiples,
    };

    safeLocalStorageSet(SESSION_KEY, JSON.stringify(session));
  }, [state]);

  const clearSession = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
  }, []);

  return { clearSession };
};
