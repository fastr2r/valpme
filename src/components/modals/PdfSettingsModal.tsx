import { useRef } from "react";
import { X, Download, Loader2 } from "lucide-react";
import type { PdfSettings } from "../../types";
import { extractReportMetadata } from "../../lib/utils";

interface Props {
  settings: PdfSettings;
  onChange: (patch: Partial<PdfSettings>) => void;
  result: string;
  isExporting: boolean;
  onClose: () => void;
  onExport: () => void;
}

export const PdfSettingsModal = ({ settings, onChange, result, isExporting, onClose, onExport }: Props) => {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const toc = extractReportMetadata(result).toc;

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white p-6 max-w-xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-serif italic text-black border-b border-black/10 pb-3 mb-6">Paramètres d'Export PDF</h3>

        <div className="space-y-6">
          {/* Typography */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase font-bold text-[#666] mb-2 tracking-widest">Taille des titres</label>
              <select value={settings.titleSize} onChange={(e) => onChange({ titleSize: e.target.value })}
                className="w-full p-2 border border-black/10 text-sm focus:outline-none focus:border-black">
                <option value="22px">Petite (22px)</option>
                <option value="26px">Moyenne (26px)</option>
                <option value="32px">Grande (32px)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs uppercase font-bold text-[#666] mb-2 tracking-widest">Taille du corps</label>
              <select value={settings.bodySize} onChange={(e) => onChange({ bodySize: e.target.value })}
                className="w-full p-2 border border-black/10 text-sm focus:outline-none focus:border-black">
                <option value="12px">Petite (12px)</option>
                <option value="14px">Moyenne (14px)</option>
                <option value="16px">Grande (16px)</option>
              </select>
            </div>
          </div>

          {/* Table columns */}
          <div>
            <label className="block text-xs uppercase font-bold text-[#666] mb-2 tracking-widest">Format des tableaux</label>
            <select value={settings.tableColumns} onChange={(e) => onChange({ tableColumns: e.target.value })}
              className="w-full p-2 border border-black/10 text-sm focus:outline-none focus:border-black">
              <option value="auto">Automatique</option>
              <option value="fixed">Fixe (largeur équitable)</option>
            </select>
          </div>

          {/* Logo */}
          <div>
            <label className="block text-xs uppercase font-bold text-[#666] mb-2 tracking-widest">Logo sur la page de garde</label>
            <input type="file" accept="image/*" ref={logoInputRef} className="hidden"
              onChange={(e) => e.target.files?.[0] && onChange({ logo: e.target.files[0] })} />
            <div className="flex items-center gap-4">
              <button onClick={() => logoInputRef.current?.click()}
                className="px-4 py-2 border border-black/10 text-sm hover:bg-gray-50 transition-colors bg-white font-medium shadow-sm">
                Sélectionner une image
              </button>
              {settings.logo && (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-green-600 truncate max-w-[150px]">{settings.logo.name}</span>
                  <button onClick={() => onChange({ logo: null })} className="text-gray-400 hover:text-red-500 transition-colors"><X className="w-4 h-4" /></button>
                </div>
              )}
            </div>
          </div>

          {/* Executive summary */}
          <div>
            <label className="block text-xs uppercase font-bold text-[#666] mb-2 tracking-widest">Résumé Exécutif (Optionnel)</label>
            <textarea value={settings.executiveSummary} onChange={(e) => onChange({ executiveSummary: e.target.value })}
              placeholder="Saisir un résumé exécutif..."
              className="w-full h-32 p-3 border border-black/10 text-sm focus:outline-none focus:border-black resize-y leading-relaxed" />
          </div>

          {/* Risks */}
          <div>
            <label className="block text-xs uppercase font-bold text-[#666] mb-2 tracking-widest">Principaux Risques (Optionnel)</label>
            <textarea value={settings.risks} onChange={(e) => onChange({ risks: e.target.value })}
              placeholder="Saisir les principaux risques..."
              className="w-full h-32 p-3 border border-black/10 text-sm focus:outline-none focus:border-black resize-y leading-relaxed" />
          </div>

          {/* Annotations */}
          <div>
            <label className="block text-xs uppercase font-bold text-[#666] mb-2 tracking-widest">Annotations Manuelles (Optionnel)</label>
            <textarea value={settings.annotations} onChange={(e) => onChange({ annotations: e.target.value })}
              placeholder="Vos remarques et recommandations..."
              className="w-full h-32 p-3 border border-black/10 text-sm focus:outline-none focus:border-black resize-y leading-relaxed" />
          </div>

          {/* Footer */}
          <div>
            <label className="block text-xs uppercase font-bold text-[#666] mb-2 tracking-widest">Pied de page</label>
            <div className="grid grid-cols-2 gap-4">
              <input type="text" placeholder="Texte à gauche" value={settings.footerLeft}
                onChange={(e) => onChange({ footerLeft: e.target.value })}
                className="w-full p-2 border border-black/10 text-sm focus:outline-none focus:border-black placeholder:text-gray-400" />
              <input type="text" placeholder="Texte à droite" value={settings.footerRight}
                onChange={(e) => onChange({ footerRight: e.target.value })}
                className="w-full p-2 border border-black/10 text-sm focus:outline-none focus:border-black placeholder:text-gray-400" />
            </div>
          </div>

          {/* Section exclusions */}
          {toc.length > 0 && (
            <div>
              <label className="block text-xs uppercase font-bold text-[#666] mb-2 tracking-widest">Sections à inclure</label>
              <div className="space-y-2 border border-black/10 p-3 bg-gray-50/50 max-h-[30vh] overflow-y-auto">
                {toc.map((title, i) => (
                  <label key={i} className="flex items-start gap-2 cursor-pointer group">
                    <input type="checkbox" className="mt-1"
                      checked={!settings.excludedSections.includes(title)}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? settings.excludedSections.filter((s) => s !== title)
                          : [...settings.excludedSections, title];
                        onChange({ excludedSections: next });
                      }} />
                    <span className="text-sm text-[#444] group-hover:text-black transition-colors">{title}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-8 flex justify-end gap-3 pt-4 border-t border-black/10">
          <button onClick={onClose} className="px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#666] hover:text-black transition-colors">
            Annuler
          </button>
          <button onClick={onExport} disabled={isExporting}
            className="bg-black text-white px-6 py-2 text-xs uppercase font-bold tracking-widest hover:bg-gray-800 transition-colors flex items-center gap-2 disabled:opacity-50">
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isExporting ? "Création du PDF..." : "Confirmer et Exporter"}
          </button>
        </div>
      </div>
    </div>
  );
};
