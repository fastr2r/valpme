import { useState, useEffect, useCallback } from "react";
import type { HistoryEntry } from "../types";
import { safeLocalStorageGet, safeLocalStorageSet } from "../lib/utils";

const HISTORY_KEY = "valopme_history";
const MAX_ENTRIES = 20;

export const useHistory = () => {
  const [history, setHistory] = useState<HistoryEntry[]>(
    () => safeLocalStorageGet<HistoryEntry[]>(HISTORY_KEY) ?? []
  );

  useEffect(() => {
    safeLocalStorageSet(HISTORY_KEY, JSON.stringify(history));
  }, [history]);

  const addEntry = useCallback((entry: HistoryEntry) => {
    setHistory((prev) => [entry, ...prev].slice(0, MAX_ENTRIES));
  }, []);

  const deleteEntry = useCallback((id: string) => {
    setHistory((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  return { history, addEntry, deleteEntry, clearHistory };
};
