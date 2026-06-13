import { useState } from "react";
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, Legend as RechartsLegend,
  ResponsiveContainer, LabelList,
} from "recharts";
import type { LboScenario } from "../../types";

interface Props {
  baseData: LboScenario[];
}

export const InteractiveLBOSimulator = ({ baseData }: Props) => {
  const baseCase = baseData.find((d) => d.scenario === "Base Case") ?? baseData[0];
  const [interestDelta, setInterestDelta]     = useState(0);
  const [exitMultipleDelta, setExitMultipleDelta] = useState(0);
  const [debtMaturity, setDebtMaturity]       = useState(5);
  const [exitDiscount, setExitDiscount]       = useState(0);

  if (!baseCase) return null;

  const baseTri  = Number(baseCase.tri)  || 0;
  const baseDscr = Number(baseCase.dscr) || 0;

  const simulationData = [];
  for (let ebitdaVar = -30; ebitdaVar <= 30; ebitdaVar += 10) {
    const maturityEffect      = (debtMaturity - 5) * 1.8;
    const dscrMaturityEffect  = (debtMaturity - 5) * 0.15;
    const discountEffect      = exitDiscount * -0.4;
    const tri  = baseTri  - interestDelta * 1.5 + exitMultipleDelta * 3.5 + ebitdaVar * 0.85 + maturityEffect + discountEffect;
    const dscr = baseDscr - interestDelta * 0.15 + ebitdaVar * 0.035 + dscrMaturityEffect;
    simulationData.push({
      ebitdaVariation: `${ebitdaVar > 0 ? "+" : ""}${ebitdaVar}% EBITDA`,
      tri:  Number((isNaN(tri)  ? 0 : tri).toFixed(1)),
      dscr: Number((isNaN(dscr) ? 0 : Math.max(0, dscr)).toFixed(2)),
    });
  }

  const Slider = ({
    label, valueLabel, min, max, step, value, onChange, low, high, initial,
  }: {
    label: string; valueLabel: string; min: number; max: number; step: number;
    value: number; onChange: (v: number) => void; low: string; high: string; initial: string;
  }) => (
    <div className="flex-1">
      <label className="text-[10px] uppercase font-bold text-[#666] tracking-widest mb-3 block flex justify-between">
        <span>{label}</span><span className="text-black">{valueLabel}</span>
      </label>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-black h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
      />
      <div className="flex justify-between text-[9px] text-gray-400 mt-2 uppercase font-bold">
        <span>{low}</span>
        <span>Initial (<span className="text-black">{initial}</span>)</span>
        <span>{high}</span>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="grid grid-cols-2 gap-8 print:hidden bg-[#F9F7F5] p-5 border border-black/5 rounded-sm">
        <Slider label="Variation du Taux d'intérêt" valueLabel={`${interestDelta > 0 ? "+" : ""}${interestDelta}%`}
          min={-3} max={5} step={0.5} value={interestDelta} onChange={setInterestDelta}
          low="-3%" high="+5%" initial="0%" />
        <Slider label="Maturité de la Dette" valueLabel={`${debtMaturity} ans`}
          min={3} max={7} step={1} value={debtMaturity} onChange={setDebtMaturity}
          low="3 ans" high="7 ans" initial="5 ans" />
        <Slider label="Variation Multiple de Sortie" valueLabel={`${exitMultipleDelta > 0 ? "+" : ""}${exitMultipleDelta}x`}
          min={-3} max={3} step={0.5} value={exitMultipleDelta} onChange={setExitMultipleDelta}
          low="-3x" high="+3x" initial="0x" />
        <Slider label="Décote de sortie (Illiquidité)" valueLabel={`${exitDiscount}%`}
          min={0} max={30} step={5} value={exitDiscount} onChange={setExitDiscount}
          low="0%" high="30%" initial="0%" />
      </div>
      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={simulationData} margin={{ top: 20, right: 30, left: 10, bottom: 25 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E0D8" />
            <XAxis dataKey="ebitdaVariation" axisLine={false} tickLine={false}
              tick={{ fontSize: 10, fill: "#64748b", fontWeight: 500 }} dy={10} />
            <YAxis yAxisId="left" axisLine={false} tickLine={false}
              tick={{ fontSize: 11, fill: "#8b5cf6" }} tickFormatter={(v) => `${v}%`} />
            <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false}
              tick={{ fontSize: 11, fill: "#0f172a" }} tickFormatter={(v) => `${v}x`} />
            <RechartsTooltip
              cursor={{ fill: "#f1f5f9" }}
              contentStyle={{ borderRadius: "0px", border: "1px solid rgba(0,0,0,0.1)", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)", fontSize: "12px" }}
            />
            <RechartsLegend wrapperStyle={{ fontSize: "12px", paddingTop: "15px" }} iconType="circle" verticalAlign="bottom" />
            <Bar yAxisId="left" dataKey="tri" name="TRI Projeté" fill="#94a3b8" maxBarSize={40} radius={[4, 4, 0, 0]} isAnimationActive={false}>
              <LabelList dataKey="tri" position="top" fill="#64748b" fontSize={10} fontWeight={500} formatter={(v: number) => `${v}%`} />
            </Bar>
            <Line yAxisId="right" type="monotone" dataKey="dscr" name="DSCR" stroke="#0f172a"
              strokeWidth={3} dot={{ r: 5 }} activeDot={{ r: 7 }} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
