import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  Legend as RechartsLegend, ResponsiveContainer, PieChart, Pie, Cell,
  LabelList, LineChart, Line, ComposedChart, ScatterChart, Scatter,
  ZAxis, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from "recharts";
import { FileText } from "lucide-react";
import type { ChartData, NafMultiplesResult } from "../../types";
import { formatValue, parsePercent } from "../../lib/utils";
import {
  CustomFinancialTooltip, CustomRatiosTooltip, CustomBalanceTooltip,
  CustomLboTooltip, CustomDcfTooltip, CustomScatterTooltip,
  CustomWorkingCapitalTooltip, CustomRoicTooltip, CustomEsgTooltip,
} from "./Tooltips";
import { InteractiveLBOSimulator } from "./LboSimulator";

interface Props {
  chartData: ChartData;
  industryMultiples: NafMultiplesResult | null;
  esgWeightEnv: string;
  esgWeightSoc: string;
  esgWeightGov: string;
}

const BALANCE_COLORS = ["#0f172a", "#4f46e5", "#64748b", "#94a3b8", "#cbd5e1"];

export const FinancialCharts = ({
  chartData, industryMultiples, esgWeightEnv, esgWeightSoc, esgWeightGov,
}: Props) => {
  return (
    <div id="charts-container" className="mt-12 pt-8 border-t border-black/10 page-break-section">
      <h3 className="text-[11px] uppercase tracking-widest font-bold text-[#1A1A1A] bg-[#F4F1ED] px-3 py-2 mb-8 inline-block">
        Visualisation des Données
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Financials bar chart */}
        <div className="border border-black/5 p-6 bg-white shadow-sm avoid-break-inside">
          <h4 className="text-[10px] uppercase font-bold text-[#666] mb-6 text-center">Évolution Financière (k€)</h4>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData.financials} margin={{ top: 20, right: 10, left: 10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E0D8" />
                <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b", fontWeight: 500 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <RechartsTooltip content={<CustomFinancialTooltip />} cursor={{ fill: "#f1f5f9" }} />
                <RechartsLegend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} iconType="circle" verticalAlign="bottom" />
                <Bar dataKey="ca" name="CA" fill="#0f172a" maxBarSize={35} isAnimationActive={false} radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="ca" position="top" fill="#64748b" fontSize={10} fontWeight={500} formatter={(v: number) => (v > 0 ? v : "")} />
                </Bar>
                <Bar dataKey="ebitda" name="EBITDA" fill="#4f46e5" maxBarSize={35} isAnimationActive={false} radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="ebitda" position="top" fill="#64748b" fontSize={10} fontWeight={500} formatter={(v: number) => (v > 0 ? v : "")} />
                </Bar>
                <Bar dataKey="rn" name="Résultat Net" fill="#94a3b8" maxBarSize={35} isAnimationActive={false} radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="rn" position="top" fill="#64748b" fontSize={10} fontWeight={500} formatter={(v: number) => (v > 0 ? v : "")} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Balance pie chart */}
        <div className="border border-black/5 p-6 bg-white shadow-sm flex flex-col items-center avoid-break-inside">
          <h4 className="text-[10px] uppercase font-bold text-[#666] mb-2 text-center">Structure du Bilan — Année N</h4>
          <div className="h-[300px] w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart margin={{ top: 20, right: 20, left: 20, bottom: 20 }}>
                <Pie
                  data={chartData.balance} dataKey="value" nameKey="name"
                  cx="50%" cy="50%" innerRadius={45} outerRadius={55} paddingAngle={3}
                  isAnimationActive={false} labelLine
                  label={({ cx, cy, midAngle, outerRadius, percent, value, name }) => {
                    if (!value) return null;
                    const RADIAN = Math.PI / 180;
                    const r = outerRadius * 1.5;
                    const x = cx + r * Math.cos(-midAngle * RADIAN);
                    const y = cy + r * Math.sin(-midAngle * RADIAN);
                    return (
                      <text x={x} y={y} fill="#475569" textAnchor={x > cx ? "start" : "end"}
                        dominantBaseline="central" fontSize={10} fontWeight={600}>
                        {`${name} (${(percent * 100).toFixed(0)}%)`}
                      </text>
                    );
                  }}
                >
                  {chartData.balance.map((_, i) => (
                    <Cell key={`cell-${i}`} fill={BALANCE_COLORS[i % BALANCE_COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip content={<CustomBalanceTooltip />} />
                <RechartsLegend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} iconType="circle" verticalAlign="bottom" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Working capital */}
      {chartData.workingCapital && chartData.workingCapital.length > 0 && (
        <div className="mt-8 border border-black/5 p-6 bg-white shadow-sm avoid-break-inside">
          <h4 className="text-[10px] uppercase font-bold text-[#666] mb-6 text-center">Équilibre Financier : FDR, BFR & Trésorerie (k€)</h4>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData.workingCapital} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E0D8" />
                <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b", fontWeight: 500 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <RechartsTooltip content={<CustomWorkingCapitalTooltip />} cursor={{ fill: "#f1f5f9" }} />
                <RechartsLegend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} iconType="circle" verticalAlign="bottom" />
                <Bar dataKey="tresorerie" name="Trésorerie Nette" fill="#10b981" maxBarSize={40} isAnimationActive={false} radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="tresorerie" position="insideTop" fill="#fff" fontSize={10} fontWeight={500} formatter={(v: number) => (v !== 0 ? v : "")} />
                </Bar>
                <Bar dataKey="bfr" name="BFR" fill="#f59e0b" maxBarSize={40} isAnimationActive={false} radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="bfr" position="insideTop" fill="#fff" fontSize={10} fontWeight={500} formatter={(v: number) => (v !== 0 ? v : "")} />
                </Bar>
                <Line type="monotone" dataKey="fdr" name="Fonds de Roulement" stroke="#4f46e5" strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2, fill: "#fff" }} isAnimationActive={false}>
                  <LabelList dataKey="fdr" position="top" fill="#4f46e5" fontSize={10} fontWeight={700} formatter={(v: number) => (v !== 0 ? v : "")} />
                </Line>
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* BFR in days */}
          {chartData.workingCapital[0].bfrDays !== undefined && (
            <>
              <h4 className="text-[10px] uppercase font-bold text-[#666] mb-6 text-center mt-12 border-t border-black/5 pt-8">
                Évolution du BFR en jours de Chiffre d'Affaires
              </h4>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData.workingCapital} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E0D8" />
                    <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b", fontWeight: 500 }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#f59e0b" }} tickFormatter={(v) => `${v}j`} />
                    <RechartsTooltip
                      contentStyle={{ borderRadius: "0", border: "1px solid #e2e8f0", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }}
                      formatter={(v: number) => [`${v} jours`, "BFR en jours de CA"]}
                    />
                    <Line type="monotone" dataKey="bfrDays" name="BFR (jours de CA)" stroke="#f59e0b" strokeWidth={3}
                      dot={{ r: 5, fill: "#f59e0b", strokeWidth: 2, stroke: "#fff" }} activeDot={{ r: 7 }} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* BFR analysis block */}
              {(() => {
                const wc = chartData.workingCapital!;
                const current = wc[wc.length - 1].bfrDays;
                const previous = wc.length > 1 ? wc[wc.length - 2].bfrDays : undefined;
                if (current === undefined) return null;
                const isDeg  = previous !== undefined && current > previous;
                const isImpr = previous !== undefined && current < previous;
                return (
                  <div className="mt-8 p-5 bg-[#f8fafc] border border-black/5 text-[13px] text-[#334155] leading-relaxed">
                    <div className="font-bold text-[#0f172a] mb-2 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#64748b]" />
                      Analyse du Cycle d'Exploitation
                    </div>
                    <p className="mb-2">
                      Le BFR s'établit à <strong>{current} jours</strong> de chiffre d'affaires.
                      {previous !== undefined && (
                        <span> Par rapport à l'exercice précédent ({previous} j), on observe{" "}
                          {isDeg ? <span className="text-red-700 font-medium">une dégradation</span>
                            : isImpr ? <span className="text-green-700 font-medium">une amélioration</span>
                            : "une stagnation"} de l'indicateur.
                        </span>
                      )}
                      {industryMultiples?.bfrDays !== undefined && (
                        <span> Vs référentiel sectoriel ({industryMultiples.bfrDays} j) :{" "}
                          {current > industryMultiples.bfrDays
                            ? <span className="text-red-700 font-medium">au-dessus de la moyenne</span>
                            : <span className="text-green-700 font-medium">dans/sous la moyenne</span>}.
                        </span>
                      )}
                    </p>
                  </div>
                );
              })()}
            </>
          )}
        </div>
      )}

      {/* Ratios */}
      {chartData.ratios && chartData.ratios.length > 0 && (
        <div className="mt-8 border border-black/5 p-6 bg-white shadow-sm avoid-break-inside">
          <h4 className="text-[10px] uppercase font-bold text-[#666] mb-6 text-center">Évolution des Ratios Clés (%)</h4>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData.ratios} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E0D8" />
                <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b", fontWeight: 500 }} dy={10} />
                <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#3b82f6" }} tickFormatter={(v) => `${v}%`} />
                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#8b5cf6" }} tickFormatter={(v) => `${v}x`} />
                <RechartsTooltip content={<CustomRatiosTooltip />} />
                <RechartsLegend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} iconType="circle" verticalAlign="bottom" />
                <Line yAxisId="left" type="monotone" dataKey="margeBrute" name="Marge Brute" stroke="#0f172a" strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />
                <Line yAxisId="left" type="monotone" dataKey="tauxEbitda" name="Taux d'EBITDA" stroke="#4f46e5" strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />
                <Line yAxisId="left" type="monotone" dataKey="rentabiliteNette" name="Rentabilité Nette" stroke="#94a3b8" strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />
                <Line yAxisId="left" type="monotone" dataKey="solvabilite" name="Ratio de Solvabilité" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />
                <Line yAxisId="right" type="monotone" dataKey="debtToEquity" name="Debt-to-Equity" stroke="#64748b" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 4 }} isAnimationActive={false} />
                <Line yAxisId="right" type="monotone" dataKey="currentRatio" name="Current Ratio" stroke="#cbd5e1" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 4 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Peer comparables */}
      {chartData.peerComparables && chartData.peerComparables.length > 0 && (
        <div className="mt-8 border border-black/5 p-6 bg-white shadow-sm avoid-break-inside">
          <h4 className="text-[10px] uppercase font-bold text-[#666] mb-6 text-center">Positionnement Concurrentiel (Marge vs Croissance)</h4>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 30, bottom: 20, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E0D8" />
                <XAxis type="number" dataKey="growth" name="Croissance" tick={{ fontSize: 11, fill: "#64748b" }} tickFormatter={(v) => `${v}%`} />
                <YAxis type="number" dataKey="margin" name="Marge EBITDA" tick={{ fontSize: 11, fill: "#64748b" }} tickFormatter={(v) => `${v}%`} />
                <ZAxis type="number" dataKey="size" range={[100, 1000]} />
                <RechartsTooltip cursor={{ strokeDasharray: "3 3" }} content={<CustomScatterTooltip />} />
                <Scatter data={chartData.peerComparables} isAnimationActive={false}>
                  {chartData.peerComparables.map((entry, i) => (
                    <Cell key={`cell-${i}`}
                      fill={entry.name === "Entreprise Analysée" ? "#0f172a" : entry.name === "Moyenne Secteur" ? "#94a3b8" : "#4f46e5"}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 mt-4 text-xs font-medium text-[#64748b]">
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#0f172a]" /> Entreprise Analysée</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#4f46e5]" /> Pair Concurrent</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#94a3b8]" /> Moyenne Secteur</div>
          </div>
        </div>
      )}

      {/* LBO simulator */}
      {chartData.lboSensitivity && chartData.lboSensitivity.length > 0 && (
        <div className="mt-8 border border-black/5 p-6 bg-white shadow-sm avoid-break-inside">
          <h4 className="text-[10px] uppercase font-bold text-[#666] mb-6 text-center">Simulation Interactive LBO (TRI vs DSCR)</h4>
          <InteractiveLBOSimulator baseData={chartData.lboSensitivity} />
        </div>
      )}

      {/* DCF charts */}
      {chartData.dcf && chartData.dcf.length > 0 && (
        <div className="mt-8 border border-black/5 p-6 bg-white shadow-sm rounded-xl avoid-break-inside">
          <div className="mb-8">
            <h3 className="text-xl font-bold text-[#0f172a] mb-1">Détail de l'évaluation DCF</h3>
            <p className="text-[#64748b] text-sm">Flux de trésorerie libres projetés et actualisés.</p>
          </div>

          <div className="h-[300px] w-full mb-10">
            {(() => {
              let cum = 0;
              const data = chartData.dcf!.map((d) => { cum += d.fcfActualise; return { ...d, cumulFlux: cum }; });
              return (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={data} margin={{ top: 30, right: 30, left: 10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b", fontWeight: 500 }} dy={10} />
                    <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={(v) => `${v / 1000}k`} />
                    <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={(v) => `${v / 1000}k`} />
                    <RechartsTooltip content={<CustomDcfTooltip />} cursor={{ fill: "#f8fafc" }} />
                    <RechartsLegend wrapperStyle={{ fontSize: "11px", paddingTop: "10px", color: "#64748b" }} iconType="circle" verticalAlign="bottom" />
                    <Bar yAxisId="left" dataKey="fcfBrut" name="Flux Brut" fill="#94a3b8" maxBarSize={20} isAnimationActive={false} radius={[4, 4, 0, 0]}>
                      <LabelList dataKey="fcfBrut" position="top" fill="#94a3b8" fontSize={9} formatter={(v: number) => `${(v / 1000).toFixed(1)} k€`} />
                    </Bar>
                    <Bar yAxisId="left" dataKey="fcfActualise" name="Flux Actualisé" fill="#0ea5e9" maxBarSize={20} isAnimationActive={false} radius={[4, 4, 0, 0]}>
                      <LabelList dataKey="fcfActualise" position="top" fill="#0ea5e9" fontSize={9} formatter={(v: number) => `${(v / 1000).toFixed(1)} k€`} />
                    </Bar>
                    <Line yAxisId="right" type="monotone" dataKey="cumulFlux" name="Cumul Flux" stroke="#10b981" strokeWidth={2} dot={{ r: 4, strokeWidth: 2, fill: "#fff" }} isAnimationActive={false}>
                      <LabelList dataKey="cumulFlux" position="top" fill="#10b981" fontSize={9} fontWeight={700} formatter={(v: number) => `${Math.round(v / 1000)} k€`} />
                    </Line>
                  </ComposedChart>
                </ResponsiveContainer>
              );
            })()}
          </div>

          {chartData.dcfParams && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-black/10">
                    <th className="py-3 font-bold text-[10px] uppercase text-[#64748b] tracking-wider">Année</th>
                    <th className="py-3 font-bold text-[10px] uppercase text-[#64748b] tracking-wider text-right">Flux Brut</th>
                    <th className="py-3 font-bold text-[10px] uppercase text-[#64748b] tracking-wider text-right">Flux Actualisé</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {chartData.dcf.map((item, i) => (
                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 text-[#1e293b] font-medium">{item.year}</td>
                      <td className="py-3 text-[#475569] text-right">{item.fcfBrut.toLocaleString()} €</td>
                      <td className="py-3 text-[#0f172a] font-bold text-right">{item.fcfActualise.toLocaleString()} €</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div>
                <h5 className="font-bold text-[#1e293b] mb-4 text-sm">Hypothèses & Paramètres</h5>
                <div className="bg-[#f8fafc] border border-black/5 rounded-xl p-5 mb-8 flex gap-12">
                  <div><div className="text-xs text-[#64748b] mb-1">WACC</div><div className="font-bold text-xl text-[#0f172a]">{chartData.dcfParams.wacc}%</div></div>
                  <div><div className="text-xs text-[#64748b] mb-1">Taux de croissance à l'infini</div><div className="font-bold text-xl text-[#0f172a]">{chartData.dcfParams.growthRate}%</div></div>
                </div>
                <div className="space-y-4 text-[13px]">
                  <div className="flex justify-between border-b border-[#e2e8f0] pb-3">
                    <span className="text-[#475569]">Somme flux actualisés (1–5 ans)</span>
                    <span className="font-bold text-[#0f172a] text-sm">{chartData.dcfParams.npv?.toLocaleString() ?? "N/A"} €</span>
                  </div>
                  <div className="flex justify-between border-b border-[#e2e8f0] pb-3">
                    <div className="flex flex-col">
                      <span className="text-[#475569]">Valeur Terminale Actualisée</span>
                      <span className="text-[10px] text-[#94a3b8]">
                        Non actualisé : {Math.round(chartData.dcfParams.terminalValue / Math.pow(1 + chartData.dcfParams.wacc / 100, chartData.dcf.length)).toLocaleString()} €
                      </span>
                    </div>
                    <span className="font-bold text-[#0f172a] text-sm">{chartData.dcfParams.terminalValue?.toLocaleString() ?? "N/A"} €</span>
                  </div>
                  <div className="flex justify-between border-b border-[#e2e8f0] pb-3">
                    <span className="text-red-500">Dettes financières (à déduire)</span>
                    <span className="font-bold text-red-500 text-sm">-{chartData.dcfParams.netDebt?.toLocaleString() ?? "0"} €</span>
                  </div>
                  <div className="flex justify-between pt-2 mt-4 bg-[#f0f9ff] p-4 rounded-xl text-blue-900 border border-[#bae6fd]">
                    <span className="font-bold text-sm">Valeur d'Entreprise DCF</span>
                    <span className="font-black text-xl text-[#0369a1]">{chartData.dcfParams.enterpriseValue?.toLocaleString() ?? "N/A"} €</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* DCF sensitivity matrix */}
          {chartData.dcfSensitivity?.rows && chartData.dcfSensitivity.rows.length > 0 && (
            <div className="mt-12 pt-8 border-t border-black/10">
              <h4 className="font-bold text-[#1e293b] mb-2 text-sm text-center uppercase tracking-wider">Matrice de Sensibilité DCF (k€)</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-center border-collapse">
                  <thead>
                    <tr>
                      <th className="py-2 px-3 border border-[#e2e8f0] bg-[#f8fafc] font-bold text-[10px] text-[#475569] uppercase sticky left-0 z-10 w-24">WACC \ g</th>
                      {chartData.dcfSensitivity.growthRates.map((g, i) => (
                        <th key={i} className="py-2 px-3 border border-[#e2e8f0] bg-[#f1f5f9] font-bold text-[#334155]">{g}%</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {chartData.dcfSensitivity.rows.map((row, ri) => (
                      <tr key={ri}>
                        <td className="py-2 px-3 border border-[#e2e8f0] bg-[#f8fafc] font-bold text-[#334155] sticky left-0 z-10">{row.wacc}%</td>
                        {row.values.map((val, ci) => {
                          const isCentral =
                            Math.floor(chartData.dcfSensitivity!.rows.length / 2) === ri &&
                            Math.floor(chartData.dcfSensitivity!.growthRates.length / 2) === ci;
                          return (
                            <td key={ci} className={`py-2 px-3 border border-[#e2e8f0] transition-colors ${isCentral ? "bg-[#e0f2fe] font-bold text-[#0369a1]" : "hover:bg-slate-50 text-[#475569]"}`}>
                              {Math.round(val / 1000).toLocaleString()} <span className="text-[10px]">k€</span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ESG */}
      {chartData.esg && chartData.esg.length >= 3 && (
        <div className="mt-8 border border-black/5 p-6 bg-white shadow-sm rounded-xl avoid-break-inside">
          <div className="mb-6">
            <h3 className="text-xl font-bold text-[#0f172a] mb-1">Score ESG</h3>
            <p className="text-[#64748b] text-sm">Performance extra-financière et score global pondéré.</p>
          </div>
          <div className="flex flex-col lg:flex-row gap-6 items-center">
            <div className="h-[300px] w-full max-w-lg mx-auto lg:w-2/3">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={chartData.esg}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="category" tick={{ fill: "#475569", fontSize: 12, fontWeight: 500 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 10 }} />
                  <Radar name="Score ESG" dataKey="score" stroke="#10b981" fill="#10b981" fillOpacity={0.4} isAnimationActive={false} />
                  <RechartsTooltip content={<CustomEsgTooltip />} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full lg:w-1/3 flex flex-col gap-4">
              {(() => {
                const getWeight = (cat: string) => {
                  const l = cat.toLowerCase();
                  if (l.includes("env")) return parsePercent(esgWeightEnv);
                  if (l.includes("soc")) return parsePercent(esgWeightSoc);
                  if (l.includes("gouv")) return parsePercent(esgWeightGov);
                  return 33.33;
                };
                const weighted = chartData.esg!.reduce((acc, cur) => acc + cur.score * getWeight(cur.category) / 100, 0);
                return (
                  <div className="bg-[#f8fafc] border border-black/5 rounded-xl p-5">
                    <h5 className="font-bold text-[#1e293b] mb-4 text-sm text-center uppercase tracking-wider">Score Global Pondéré</h5>
                    <div className="text-4xl font-black text-[#10b981] text-center mb-6">
                      {Math.round(weighted)} <span className="text-lg text-[#94a3b8] font-medium">/ 100</span>
                    </div>
                    <div className="space-y-3">
                      {chartData.esg!.map((item, i) => (
                        <div key={i} className="flex justify-between items-center text-sm border-t border-[#e2e8f0] pt-2">
                          <div className="flex flex-col">
                            <span className="font-medium text-[#334155]">{item.category}</span>
                            <span className="text-[10px] text-[#64748b] uppercase tracking-wider">Poids : {getWeight(item.category)}%</span>
                          </div>
                          <span className="font-bold text-[#0f172a]">{item.score} <span className="text-xs text-[#64748b] font-normal">/ 100</span></span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Dashboard KPI summary ────────────────────────────────────────────────────

interface DashboardProps {
  chartData: ChartData;
}

export const FinancialDashboard = ({ chartData }: DashboardProps) => {
  const financials = chartData.financials;
  const latest  = financials[financials.length - 1];
  const prev    = financials.length > 1 ? financials[financials.length - 2] : null;
  const ratios  = chartData.ratios;
  const latRatio = ratios?.length ? ratios[ratios.length - 1] : null;
  const prevRatio = ratios && ratios.length > 1 ? ratios[ratios.length - 2] : null;

  const ca = latest?.ca;
  const ebitda = latest?.ebitda;
  const margeEbitda = latRatio?.tauxEbitda ?? (ca ? ((ebitda ?? 0) / ca) * 100 : undefined);
  const prevMargeEbitda = prevRatio?.tauxEbitda ?? (prev?.ca ? ((prev.ebitda ?? 0) / prev.ca) * 100 : undefined);
  const solvabilite = latRatio?.solvabilite;
  const prevSolvabilite = prevRatio?.solvabilite;

  const badge = (current?: number, previous?: number, isPts?: boolean) => {
    if (current === undefined || previous === undefined || previous === 0) return null;
    const variation = isPts ? current - previous : (current - previous) / Math.abs(previous);
    const formatted = isPts ? `${variation > 0 ? "+" : ""}${variation.toFixed(1)} pts` : `${variation > 0 ? "+" : ""}${(variation * 100).toFixed(1)}%`;
    const cls = variation > 0 ? "text-green-700 bg-green-50" : variation < 0 ? "text-red-700 bg-red-50" : "text-gray-500 bg-gray-100";
    const arrow = variation > 0 ? "↑" : variation < 0 ? "↓" : "→";
    return <span className={`text-[10px] md:text-xs font-medium ${cls} px-1.5 py-0.5 rounded-sm ml-2 inline-flex items-center`}>{arrow} {formatted}</span>;
  };

  const valRetenue = chartData.finalValuation?.retenue ?? chartData.dcfParams?.enterpriseValue;

  return (
    <div className="mb-12 avoid-break-inside">
      <h3 className="text-xl font-serif italic mb-6 border-b border-[#cbd5e1] pb-2 text-[#0f172a]">Dashboard Financier</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        {[
          { label: `CA (${latest?.year ?? "N"})`, value: ca, prev: prev?.ca, format: "currency" as const },
          { label: `EBITDA (${latest?.year ?? "N"})`, value: ebitda, prev: prev?.ebitda, format: "currency" as const },
          { label: "Marge EBITDA", value: margeEbitda, prev: prevMargeEbitda, format: "percent" as const, isPts: true },
          { label: "Solvabilité", value: solvabilite, prev: prevSolvabilite, format: "percent" as const, isPts: true },
        ].map(({ label, value, prev: pv, format, isPts }, i) => (
          <div key={i} className="bg-white border border-black/10 p-5 flex flex-col justify-center shadow-sm">
            <span className="text-[10px] uppercase font-bold text-[#666] tracking-widest mb-2">{label}</span>
            <div className="flex flex-wrap items-baseline gap-y-2">
              <span className="text-2xl md:text-3xl font-serif text-[#1e293b]">{value !== undefined ? formatValue(value, format) : "N/A"}</span>
              {badge(value, pv, isPts)}
            </div>
          </div>
        ))}
      </div>
      <div className="bg-[#0f172a] text-white border border-black/10 p-6 flex flex-col justify-center text-center shadow-sm">
        <span className="text-[10px] uppercase font-bold text-[#94a3b8] tracking-widest mb-2">Valeur Retenue (Capitaux Propres)</span>
        <span className="text-3xl font-serif text-white font-medium">{valRetenue !== undefined ? formatValue(valRetenue, "currency") : "N/A"}</span>
      </div>
    </div>
  );
};
