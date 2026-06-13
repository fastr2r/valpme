import { useCallback } from "react";
import { extractReportMetadata } from "../lib/utils";
import type { PdfSettings } from "../types";

interface UseWordExportOptions {
  result: string;
  settings: PdfSettings;
}

export const useWordExport = ({ result, settings }: UseWordExportOptions) => {
  const execute = useCallback(async () => {
    if (!result) return;
    const meta = extractReportMetadata(result);
    const markdownContainer  = document.getElementById("main-report-prose") as HTMLElement | null;
    const chartsContainer    = document.getElementById("charts-container")   as HTMLElement | null;

    // ── Convert SVG charts to PNG data-URLs ──────────────────────────────────
    let chartsHtml = "";
    if (chartsContainer) {
      const clone = chartsContainer.cloneNode(true) as HTMLElement;
      clone.querySelectorAll(".recharts-tooltip-wrapper").forEach((t) => t.remove());

      const origSvgs   = Array.from(chartsContainer.querySelectorAll("svg"));
      const cloneSvgs  = Array.from(clone.querySelectorAll("svg"));

      for (let i = 0; i < origSvgs.length; i++) {
        const orig  = origSvgs[i];
        const clonedSvg = cloneSvgs[i];
        if (!clonedSvg) continue;

        const rect = orig.getBoundingClientRect();
        const svgClone = orig.cloneNode(true) as SVGSVGElement;
        svgClone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        svgClone.setAttribute("width", String(rect.width));
        svgClone.setAttribute("height", String(rect.height));
        svgClone.style.backgroundColor = "#ffffff";
        svgClone.querySelector(".recharts-tooltip-cursor")?.remove();
        svgClone.querySelectorAll("*").forEach((el) => { (el as HTMLElement).style?.removeProperty("transition"); });

        const svgData = new XMLSerializer().serializeToString(svgClone);
        const dataUrl = await new Promise<string>((resolve) => {
          const canvas = document.createElement("canvas");
          canvas.width  = rect.width;
          canvas.height = rect.height;
          const ctx = canvas.getContext("2d");
          if (!ctx) { resolve(""); return; }
          const b64  = btoa(unescape(encodeURIComponent(svgData)));
          const img  = new Image();
          img.onload = () => {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
            resolve(canvas.toDataURL("image/png", 1.0));
          };
          img.onerror = () => resolve(`data:image/svg+xml;base64,${b64}`);
          img.src = `data:image/svg+xml;base64,${b64}`;
        });

        if (dataUrl) {
          const MAX_W = 600;
          const w = Math.min(rect.width, MAX_W);
          const h = rect.height * (w / rect.width);
          const imgEl = document.createElement("img");
          imgEl.src = dataUrl;
          imgEl.width  = w;
          imgEl.height = h;
          imgEl.style.width  = `${w}px`;
          imgEl.style.height = `${h}px`;
          imgEl.style.maxWidth = "100%";
          clonedSvg.parentNode?.replaceChild(imgEl, clonedSvg);
        }
      }

      clone.querySelectorAll(".avoid-break-inside").forEach((box) => {
        const b = box as HTMLElement;
        b.style.cssText = "display:block;width:100%;margin-bottom:30pt;padding:10pt;border:1px solid #e2e8f0;page-break-inside:avoid;box-sizing:border-box;";
      });

      chartsHtml = `<br class="page" />${clone.innerHTML}`;
    }

    const htmlContent = `
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head><meta charset='utf-8'><title>Rapport de Valorisation</title>
<style>
  @page { size:A4 portrait; margin:2.5cm; }
  body { font-family:'Arial',sans-serif; font-size:11pt; color:#333; line-height:1.5; }
  h1 { font-size:24pt; color:#111; border-bottom:2px solid #111; padding-bottom:10pt; margin-bottom:20pt; }
  h2 { font-size:18pt; color:#222; margin-top:24pt; border-bottom:1px solid #ccc; padding-bottom:5pt; }
  h3 { font-size:14pt; color:#444; margin-top:18pt; }
  table { width:100%; border-collapse:collapse; margin:15pt 0; }
  th,td { border:1px solid #ddd; padding:8pt; text-align:left; vertical-align:top; }
  th { background:#f4f1ed; font-weight:bold; }
  ul { margin:10pt 0 15pt; } li { margin-bottom:5pt; }
  strong { font-weight:bold; color:#111; }
  blockquote { border-left:4px solid #f4f1ed; padding-left:15pt; font-style:italic; color:#666; margin-left:0; }
  br.page { page-break-after:always; }
  .cover-page { text-align:left; padding:40pt; }
  .cover-brand { font-size:14pt; font-weight:bold; letter-spacing:2px; text-transform:uppercase; margin-bottom:10pt; }
  .cover-title { font-size:42pt; font-style:italic; font-family:Georgia,serif; margin:0 0 10pt; line-height:1.1; }
  .cover-company { font-size:36pt; font-weight:800; text-transform:uppercase; margin-bottom:50pt; }
  .cover-info-box { border-left:4px solid #4f46e5; background:#f8fafc; padding:20pt; margin-top:60pt; }
  .cover-label { font-size:10pt; font-weight:bold; text-transform:uppercase; letter-spacing:1px; margin-bottom:5pt; }
  .cover-value { font-size:12pt; color:#475569; margin-bottom:15pt; }
  .cover-footer { font-size:9pt; color:#64748b; text-transform:uppercase; letter-spacing:1px; margin-top:30pt; padding-top:10pt; border-top:1px solid #e2e8f0; }
</style>
</head>
<body>
  <div class="cover-page">
    <div class="cover-brand">VALOPME</div>
    <div class="cover-title">Rapport de Valorisation<br/>Indicative</div>
    <div class="cover-company">${meta.companyName ?? "Entreprise"}</div>
    <div class="cover-info-box">
      <div class="cover-label">Secteur</div><div class="cover-value">${meta.sector || "Non spécifié"}</div>
      <div class="cover-label">Contact / Dirigeant</div><div class="cover-value">${meta.contact || "Non spécifié"}</div>
      <div class="cover-label">Site Web</div><div class="cover-value" style="margin-bottom:0">${meta.site || "Non spécifié"}</div>
    </div>
    <div class="cover-footer">CONFIDENTIEL • ${new Date().toLocaleDateString("fr-FR")} &nbsp;|&nbsp; DOCUMENT GÉNÉRÉ PAR IA</div>
  </div>
  <br class="page" />
  ${settings.executiveSummary ? `<h2>Résumé Exécutif</h2><div>${document.getElementById("rendered-executive-summary")?.innerHTML ?? settings.executiveSummary.replace(/\n/g, "<br/>")}</div><br class="page" />` : ""}
  ${settings.risks ? `<h2>Principaux Risques Identifiés</h2><div>${document.getElementById("rendered-risks")?.innerHTML ?? settings.risks.replace(/\n/g, "<br/>")}</div><br class="page" />` : ""}
  <div>${markdownContainer?.innerHTML ?? ""}</div>
  ${chartsHtml}
  ${settings.annotations ? `<br class="page" /><h2>Remarques et Annotations</h2><div>${document.getElementById("rendered-annotations")?.innerHTML ?? settings.annotations.replace(/\n/g, "<br/>")}</div>` : ""}
</body>
</html>`;

    const blob = new Blob(["\ufeff", htmlContent], { type: "application/msword" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `Valorisation_${(meta.companyName ?? "PME").replace(/\s+/g, "_")}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [result, settings]);

  return { execute };
};
