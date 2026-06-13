import { formatValue } from "../../lib/utils";

// ─── Shared style tokens ─────────────────────────────────────────────────────

const box =
  "bg-[#0f172a]/95 backdrop-blur-md text-white p-4 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.24)] text-sm border border-[#334155] min-w-[220px]";
const title =
  "font-bold mb-3 text-[#94a3b8] uppercase tracking-widest text-[10px] border-b border-[#334155] pb-2";
const row = "flex justify-between items-center gap-8 mb-2 last:mb-0";
const val = "font-bold text-[13px]";

// ─── Tooltip props types ─────────────────────────────────────────────────────

interface TooltipProps {
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string; dataKey?: string; payload?: Record<string, unknown> }[];
  label?: string;
}

// ─── Financial ───────────────────────────────────────────────────────────────

export const CustomFinancialTooltip = ({ active, payload, label }: TooltipProps) => {
  if (!active || !payload?.length) return null;
  return (
    <div className={box}>
      <p className={title}>{`Année : ${label}`}</p>
      {payload.map((entry, i) => (
        <div key={i} className={row}>
          <span style={{ color: entry.color ?? "#e2e8f0" }} className="font-medium drop-shadow-sm">{entry.name}</span>
          <span className={val}>{formatValue(entry.value, "currency")}</span>
        </div>
      ))}
    </div>
  );
};

// ─── Ratios ──────────────────────────────────────────────────────────────────

export const CustomRatiosTooltip = ({ active, payload, label }: TooltipProps) => {
  if (!active || !payload?.length) return null;
  return (
    <div className={box}>
      <p className={title}>{`Année : ${label}`}</p>
      {payload.map((entry, i) => {
        const isPct = ["margeBrute", "tauxEbitda", "rentabiliteNette", "solvabilite"].includes(
          entry.dataKey ?? ""
        );
        return (
          <div key={i} className={row}>
            <span style={{ color: entry.color ?? "#e2e8f0" }} className="font-medium drop-shadow-sm">{entry.name}</span>
            <span className={val}>{formatValue(entry.value, isPct ? "percent" : "multiple")}</span>
          </div>
        );
      })}
    </div>
  );
};

// ─── Balance ─────────────────────────────────────────────────────────────────

export const CustomBalanceTooltip = ({ active, payload }: TooltipProps) => {
  if (!active || !payload?.length) return null;
  const data = (payload[0]?.payload ?? payload[0]) as { name?: string; value?: number } | undefined;
  if (!data) return null;
  return (
    <div className={box}>
      <p className={title} style={{ color: payload[0]?.color ?? "#94a3b8" }}>{data.name}</p>
      <div className={row}>
        <span className="text-[#cbd5e1] font-medium">Valeur</span>
        <span className={val}>{formatValue(data.value, "currency")}</span>
      </div>
    </div>
  );
};

// ─── LBO ─────────────────────────────────────────────────────────────────────

export const CustomLboTooltip = ({ active, payload, label }: TooltipProps) => {
  if (!active || !payload?.length) return null;
  return (
    <div className={box}>
      <p className={title}>{`Scénario : ${label}`}</p>
      {payload.map((entry, i) => (
        <div key={i} className={row}>
          <span style={{ color: entry.color ?? "#e2e8f0" }} className="font-medium drop-shadow-sm">{entry.name}</span>
          <span className={val}>{formatValue(entry.value, entry.dataKey === "dscr" ? "multiple" : "percent")}</span>
        </div>
      ))}
    </div>
  );
};

// ─── DCF ─────────────────────────────────────────────────────────────────────

export const CustomDcfTooltip = ({ active, payload, label }: TooltipProps) => {
  if (!active || !payload?.length) return null;
  return (
    <div className={box}>
      <p className={title}>{`Année : ${label}`}</p>
      {payload.map((entry, i) => (
        <div key={i} className={row}>
          <span style={{ color: entry.color ?? "#e2e8f0" }} className="font-medium drop-shadow-sm">{entry.name}</span>
          <span className={val}>{formatValue(entry.value, "currency")}</span>
        </div>
      ))}
    </div>
  );
};

// ─── Scatter / Peers ─────────────────────────────────────────────────────────

export const CustomScatterTooltip = ({ active, payload }: TooltipProps) => {
  if (!active || !payload?.length) return null;
  const data = (payload[0]?.payload ?? {}) as { name?: string; margin?: number; growth?: number; size?: number };
  return (
    <div className={box}>
      <p className={title}>{data.name}</p>
      <div className={row}><span className="text-[#cbd5e1] font-medium">Marge EBITDA</span><span className={val}>{formatValue(data.margin, "percent")}</span></div>
      <div className={row}><span className="text-[#cbd5e1] font-medium">Croissance CA</span><span className={val}>{formatValue(data.growth, "percent")}</span></div>
      <div className={row}><span className="text-[#cbd5e1] font-medium">Taille relative</span><span className={val}>{formatValue(data.size, "raw")}</span></div>
    </div>
  );
};

// ─── Working Capital ──────────────────────────────────────────────────────────

export const CustomWorkingCapitalTooltip = ({ active, payload, label }: TooltipProps) => {
  if (!active || !payload?.length) return null;
  return (
    <div className={box}>
      <p className={title}>{`Année : ${label}`}</p>
      {payload.map((entry, i) => (
        <div key={i} className={row}>
          <span style={{ color: entry.color ?? "#e2e8f0" }} className="font-medium drop-shadow-sm">{entry.name}</span>
          <span className={val}>{formatValue(entry.value, "currency")}</span>
        </div>
      ))}
    </div>
  );
};

// ─── ROIC ─────────────────────────────────────────────────────────────────────

export const CustomRoicTooltip = ({ active, payload, label }: TooltipProps) => {
  if (!active || !payload?.length) return null;
  return (
    <div className={box}>
      <p className={title}>{`Année : ${label}`}</p>
      {payload.map((entry, i) => (
        <div key={i} className={row}>
          <span style={{ color: entry.color ?? "#e2e8f0" }} className="font-medium drop-shadow-sm">{entry.name}</span>
          <span className={val}>{formatValue(entry.value, "percent")}</span>
        </div>
      ))}
    </div>
  );
};

// ─── ESG ─────────────────────────────────────────────────────────────────────

export const CustomEsgTooltip = ({ active, payload, label }: TooltipProps) => {
  if (!active || !payload?.length) return null;
  return (
    <div className={box}>
      <p className={title}>{`Critère : ${label}`}</p>
      {payload.map((entry, i) => (
        <div key={i} className={row}>
          <span style={{ color: entry.color ?? "#e2e8f0" }} className="font-medium drop-shadow-sm">{entry.name}</span>
          <span className={val}>{formatValue(entry.value, "raw")} / 100</span>
        </div>
      ))}
    </div>
  );
};
