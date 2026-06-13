import { useState, useCallback } from "react";
import html2pdf from "html2pdf.js";
import type { PdfSettings } from "../types";
import { extractReportMetadata } from "../lib/utils";

const PAGE_CONTENT_HEIGHT = 1713.33; // A4 at 1200px width with 20mm margins

interface UsePdfExportOptions {
  result: string;
  activeTabInput: string;
  settings: PdfSettings;
  onClose: () => void;
  onError: (msg: string) => void;
}

export const usePdfExport = ({
  result, activeTabInput, settings, onClose, onError,
}: UsePdfExportOptions) => {
  const [isExporting, setIsExporting] = useState(false);

  const execute = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    const element = document.getElementById("report-content");
    if (!element) return;

    setIsExporting(true);

    let sirenStr = "";
    if (activeTabInput) {
      const clean = activeTabInput.replace(/[^0-9]/g, "");
      if (clean.length >= 9) sirenStr = `-${clean.substring(0, 9)}`;
    }
    if (!sirenStr && result) {
      const m = result.match(/(?:SIREN|SIRET)[^\d]*([\d\s]{9,17})/i);
      if (m) sirenStr = `-${m[1].replace(/\s/g, "").substring(0, 9)}`;
    }

    // Capture layout containers so we can restore their classes after export
    const mainContainer = document.querySelector("main");
    const layoutContainer = mainContainer?.parentElement;
    const mainOriginalClass    = mainContainer?.className ?? "";
    const layoutOriginalClass  = layoutContainer?.className ?? "";

    const restore = () => {
      element.style.width = "";
      element.classList.remove("pdf-export-mode", "legacy-format", "pdf-table-fixed");
      element.style.removeProperty("--pdf-title-size");
      element.style.removeProperty("--pdf-body-size");
      if (mainContainer)   mainContainer.className   = mainOriginalClass;
      if (layoutContainer) layoutContainer.className = layoutOriginalClass;
      setIsExporting(false);
      onClose();
    };

    // Apply PDF-mode classes
    element.classList.add("pdf-export-mode");
    const isLegacy = result.includes("### 📋 1.");
    if (isLegacy) element.classList.add("legacy-format");
    element.style.setProperty("--pdf-title-size", settings.titleSize);
    element.style.setProperty("--pdf-body-size", settings.bodySize);
    if (settings.tableColumns === "fixed") element.classList.add("pdf-table-fixed");

    if (mainContainer) {
      mainContainer.classList.remove("overflow-y-auto", "overflow-x-hidden", "h-screen", "max-w-5xl");
      mainContainer.classList.add("overflow-visible", "h-auto", "max-w-none");
    }
    if (layoutContainer) {
      layoutContainer.classList.remove("overflow-hidden", "h-screen");
      layoutContainer.classList.add("overflow-visible", "h-auto");
    }

    element.style.width = "1200px";

    setTimeout(() => {
      // Calculate TOC page numbers
      const { toc } = extractReportMetadata(result);
      let basePages = 2; // cover + TOC
      if (settings.executiveSummary) basePages++;
      if (settings.risks) basePages++;
      const START_PAGE = basePages + 1;

      const mainProse = document.getElementById("main-report-prose");
      if (mainProse) {
        const proseRect = mainProse.getBoundingClientRect();
        const allBlocks = mainProse.querySelectorAll("h2, h3, h4, p, table, ul, blockquote, img, .avoid-break-inside");
        let simY = 0;
        let currentPage = START_PAGE;
        const pageMap = new Map<Element, number>();

        allBlocks.forEach((el) => {
          const rect = el.getBoundingClientRect();
          const elTop = rect.top - proseRect.top;
          if (elTop < simY - 50) return;
          const elH = rect.height;
          const isAvoid = /^H[2-4]$/i.test(el.tagName) || el.tagName === "TABLE" || el.tagName === "IMG" || el.classList.contains("avoid-break-inside");
          let relPos = simY % PAGE_CONTENT_HEIGHT;
          if (relPos + elH > PAGE_CONTENT_HEIGHT && isAvoid) {
            simY += PAGE_CONTENT_HEIGHT - relPos;
            currentPage++;
          } else if (relPos + elH / 2 > PAGE_CONTENT_HEIGHT) {
            currentPage++;
          }
          if (/^H[23]$/i.test(el.tagName)) pageMap.set(el, currentPage);
          simY += elH;
        });

        const tocNorm = toc.map((t) => t.toLowerCase().replace(/[^a-z0-9]/g, ""));
        mainProse.querySelectorAll("h2, h3").forEach((hEl) => {
          const raw = hEl.textContent ?? "";
          const norm = raw.toLowerCase().replace(/[^a-z0-9]/g, "");
          const idx = tocNorm.findIndex((t) => t === norm || t.includes(norm) || norm.includes(t));
          if (idx !== -1) {
            const span = document.getElementById(`toc-page-${idx}`);
            if (span) {
              const estimated = pageMap.get(hEl) ?? START_PAGE + Math.floor((hEl.getBoundingClientRect().top - proseRect.top) / PAGE_CONTENT_HEIGHT);
              span.innerText = String(estimated).padStart(2, "0");
            }
          }
        });
      }

      const headingAvoidSelectors = isLegacy
        ? ["h2", "h4", ".avoid-break-inside", "img", "tr"]
        : ["h3", "h4", ".avoid-break-inside", "img", "tr"];

      const opt = {
        margin:      [20, 15, 20, 15] as [number, number, number, number],
        filename:    `Rapport_Valorisation_PME${sirenStr}.pdf`,
        image:       { type: "jpeg" as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, letterRendering: true, backgroundColor: "#ffffff", windowWidth: 1200 },
        jsPDF:       { unit: "mm" as const, format: "a4" as const, orientation: "portrait" as const },
        pagebreak:   { mode: ["css", "legacy"], before: [".page-break-section"], avoid: headingAvoidSelectors },
      };

      setTimeout(() => {
        html2pdf().set(opt).from(element).save()
          .then(restore)
          .catch((err: unknown) => {
            restore();
            onError("Une erreur s'est produite lors de la génération du PDF.");
            console.error(err);
          });
      }, 800);
    }, 800);
  }, [result, activeTabInput, settings, onClose, onError]);

  return { isExporting, execute };
};
