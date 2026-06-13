import { X, Trash2 } from "lucide-react";
import type { HistoryEntry, TabType, ChartData } from "../../types";
import { extractReportMetadata } from "../../lib/utils";

const TAB_LABELS: Record<TabType, string> = {
  siret: "SIRET / SIREN",
  url: "Site Internet",
  name: "Nom Commercial",
  advanced: "Recherche Avancée",
  rubypayeur: "RubyPayeur",
  image: "Image / Logo",
};

interface Props {
  history: HistoryEntry[];
  onClose: () => void;
  onRestore: (item: HistoryEntry) => void;
  onDelete: (id: string) => void;
}

export const HistorySidebar = ({ history, onClose, onRestore, onDelete }: Props) => (
  <div className="fixed inset-0 z-50 flex justify-end print:hidden">
    <div className="absolute inset-0 bg-black/20" onClick={onClose} />
    <div className="relative w-full max-w-sm bg-[#FDFCFB] h-full shadow-2xl border-l-[12px] border-[#F4F1ED] flex flex-col animate-in slide-in-from-right duration-300">
      <div className="flex justify-between items-center p-6 border-b border-black">
        <h2 className="text-sm uppercase tracking-widest font-bold">Historique</h2>
        <button onClick={onClose} className="text-[#666] hover:text-black">
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {history.length === 0 ? (
          <p className="text-[13px] text-[#888] italic">Aucune analyse récente.</p>
        ) : (
          history.map((item) => {
            const meta = extractReportMetadata(item.result);
            return (
              <div key={item.id} className="relative group/item">
                <button
                  onClick={() => onRestore(item)}
                  className="w-full text-left p-4 border border-black/10 bg-white hover:border-black hover:bg-[#F9F7F5] transition-all group"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-widest font-semibold text-[#666]">
                        {new Date(item.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </span>
                      {meta.companyName !== "Nom Inconnu" && (
                        <span className="text-[13px] font-bold text-black mt-1 truncate max-w-[160px]">{meta.companyName}</span>
                      )}
                    </div>
                    <div className="flex flex-col items-end mr-6">
                      <span className="text-[10px] uppercase tracking-widest font-bold text-[#666] group-hover:text-black transition-colors">
                        {TAB_LABELS[item.type] ?? item.type}
                      </span>
                      <span className="text-[11px] text-[#444] mt-1 truncate max-w-[100px]">
                        {meta.siret || item.inputValue || "Analyse d'image"}
                      </span>
                    </div>
                  </div>
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                  className="absolute top-4 right-4 p-1.5 text-[#888] hover:text-red-500 hover:bg-red-50 rounded bg-white opacity-0 group-hover/item:opacity-100 transition-opacity z-10"
                  title="Supprimer de l'historique"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  </div>
);
