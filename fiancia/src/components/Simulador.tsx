import React, { useState, useEffect } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { Calculator, DollarSign, Wallet, Calendar, HelpCircle, ArrowRight, ShieldCheck, Percent, ToggleLeft, Edit3, Sliders } from "lucide-react";

export default function Simulador() {
  const [initialAmount, setInitialAmount] = useState<number>(1000);
  const [monthlyContribution, setMonthlyContribution] = useState<number>(200);
  const [periodMonths, setPeriodMonths] = useState<number>(12);
  
  // Custom Values settings
  const [useManualInputs, setUseManualInputs] = useState<boolean>(false);
  
  // Custom Asset parameters
  const [enableCustomAsset, setEnableCustomAsset] = useState<boolean>(false);
  const [customAnnualRate, setCustomAnnualRate] = useState<number>(12);
  const [customIsTaxFree, setCustomIsTaxFree] = useState<boolean>(false);
  const [customAssetName, setCustomAssetName] = useState<string>("Ativo Customizado");

  const [loading, setLoading] = useState<boolean>(false);
  
  const [results, setResults] = useState<{
    totalContributed: number;
    poupanca: number;
    selic: number;
    cdb: number;
    custom?: number;
    irApplied: string;
    customIrApplied?: string;
    timeline: Array<{
      month: number;
      contributed: number;
      poupanca: number;
      selic: number;
      cdb: number;
      custom?: number;
    }>;
  } | null>(null);

  const calculateSimulation = async () => {
    setLoading(true);
    try {
      const payload: any = {
        initialAmount,
        monthlyContribution,
        periodMonths,
      };
      
      if (enableCustomAsset) {
        payload.customAnnualRate = customAnnualRate;
        payload.customIsTaxFree = customIsTaxFree;
      }

      const response = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        const data = await response.json();
        setResults(data);
      }
    } catch (error) {
      console.warn("Falha ao calcular simulação:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    calculateSimulation();
  }, [initialAmount, monthlyContribution, periodMonths, enableCustomAsset, customAnnualRate, customIsTaxFree]);

  const formatterBRL = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="bg-white rounded-2xl p-5 md:p-6 border border-slate-200 shadow-sm" id="simulator-section">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <Calculator className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Simulador Comparativo Realista</h2>
            <p className="text-xs text-slate-500">Compare em tempo real: Poupança livre vs Tesouro Selic vs CDB vs Seu Ativo Personalizado</p>
          </div>
        </div>

        {/* Input Style Switcher */}
        <button
          onClick={() => setUseManualInputs(!useManualInputs)}
          className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-250 hover:bg-slate-100 text-slate-700 font-bold rounded-lg text-xs transition cursor-pointer self-start sm:self-auto"
        >
          {useManualInputs ? (
            <>
              <Sliders className="h-3.5 w-3.5 text-indigo-500" />
              Usar Sliders (Arreche)
            </>
          ) : (
            <>
              <Edit3 className="h-3.5 w-3.5 text-indigo-500" />
              Inserir Valores Numéricos
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Parametrization Panel (Left side) */}
        <div className="lg:col-span-12 xl:col-span-5 space-y-6">
          
          {/* Slider/Input Section: Initial Amount */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-slate-700 flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-slate-400" />
                Valor Inicial Requerido
              </span>
              <span className="font-mono text-slate-950 font-bold bg-slate-100 px-2.5 py-0.5 rounded border border-slate-200">
                {formatterBRL(initialAmount)}
              </span>
            </div>
            
            {useManualInputs ? (
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-450 text-xs font-bold">R$</span>
                <input
                  type="number"
                  min="1"
                  max="5000000"
                  value={initialAmount}
                  onChange={(e) => setInitialAmount(Math.max(1, Number(e.target.value)))}
                  className="w-full pl-9 pr-4 py-2 border border-slate-250 rounded-xl text-xs focus:outline-none focus:border-slate-800"
                />
              </div>
            ) : (
              <>
                <input
                  type="range"
                  min="100"
                  max="100000"
                  step="100"
                  value={initialAmount}
                  onChange={(e) => setInitialAmount(Number(e.target.value))}
                  className="w-full accent-indigo-600 h-2 bg-slate-105 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>R$ 100</span>
                  <span>R$ 100.000</span>
                </div>
              </>
            )}
          </div>

          {/* Slider/Input Section: Monthly Contribution */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-slate-700 flex items-center gap-1.5">
                <DollarSign className="h-4 w-4 text-slate-400" />
                Acréscimo Mensal (Aporte)
              </span>
              <span className="font-mono text-slate-950 font-bold bg-slate-100 px-2.5 py-0.5 rounded border border-slate-200">
                {formatterBRL(monthlyContribution)}
              </span>
            </div>

            {useManualInputs ? (
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-450 text-xs font-bold">R$</span>
                <input
                  type="number"
                  min="0"
                  max="1000000"
                  value={monthlyContribution}
                  onChange={(e) => setMonthlyContribution(Math.max(0, Number(e.target.value)))}
                  className="w-full pl-9 pr-4 py-2 border border-slate-250 rounded-xl text-xs focus:outline-none focus:border-slate-800"
                />
              </div>
            ) : (
              <>
                <input
                  type="range"
                  min="0"
                  max="10000"
                  step="50"
                  value={monthlyContribution}
                  onChange={(e) => setMonthlyContribution(Number(e.target.value))}
                  className="w-full accent-indigo-600 h-2 bg-slate-105 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>R$ 0</span>
                  <span>R$ 10.000</span>
                </div>
              </>
            )}
          </div>

          {/* Slider/Input Section: Period Months */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-slate-700 flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-slate-400" />
                Prazo Total Estimado
              </span>
              <span className="font-mono text-slate-950 font-bold bg-slate-100 px-2.5 py-0.5 rounded border border-slate-200">
                {periodMonths} meses {(periodMonths / 12) >= 1 ? `(${(periodMonths / 12).toFixed(1)} anos)` : ""}
              </span>
            </div>

            {useManualInputs ? (
              <input
                type="number"
                min="1"
                max="360"
                value={periodMonths}
                onChange={(e) => setPeriodMonths(Math.max(1, Number(e.target.value)))}
                className="w-full px-4 py-2 border border-slate-250 rounded-xl text-xs focus:outline-none focus:border-slate-800"
              />
            ) : (
              <>
                <input
                  type="range"
                  min="3"
                  max="60"
                  step="1"
                  value={periodMonths}
                  onChange={(e) => setPeriodMonths(Number(e.target.value))}
                  className="w-full accent-indigo-600 h-2 bg-slate-105 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>3 meses</span>
                  <span>60 meses (5 anos)</span>
                </div>
              </>
            )}
          </div>

          {/* ENHANCEMENT: Custom Interactive Interest Rate Simulator Element */}
          <div className="border border-slate-200 rounded-2xl p-4 bg-indigo-50/20 space-y-4">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 font-bold text-xs text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableCustomAsset}
                  onChange={(e) => setEnableCustomAsset(e.target.checked)}
                  className="rounded text-indigo-650 h-4 w-4 focus:ring-0 cursor-pointer"
                />
                Ativar Ativo Personalizado
              </label>
            </div>

            {enableCustomAsset && (
              <div className="space-y-4 pt-1 animate-fade-in border-t border-indigo-100/30">
                {/* Custom Name */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Nome do Ativo</span>
                  <input
                    type="text"
                    value={customAssetName}
                    onChange={(e) => setCustomAssetName(e.target.value)}
                    placeholder="Ex: LCI Prefixo ou Ações Target"
                    className="w-full px-3 py-1.5 border border-slate-250 rounded-lg text-xs focus:outline-none focus:border-slate-800 bg-white"
                  />
                </div>

                {/* Custom Rate Slider + Input */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-[10px] text-slate-550">
                    <span className="font-semibold flex items-center gap-1">
                      <Percent className="h-3 w-3" />
                      Rentabilidade Alvo (% a.a.)
                    </span>
                    <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                      {customAnnualRate.toFixed(1)}% a.a.
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="1"
                      max="40"
                      step="0.5"
                      value={customAnnualRate}
                      onChange={(e) => setCustomAnnualRate(Number(e.target.value))}
                      className="flex-1 accent-indigo-600 h-1.5 bg-slate-200 rounded cursor-pointer"
                    />
                    <input
                      type="number"
                      min="0.1"
                      placeholder="Taxa"
                      value={customAnnualRate}
                      onChange={(e) => setCustomAnnualRate(Number(e.target.value))}
                      className="w-16 px-1.5 py-0.5 border border-slate-250 rounded text-center text-xs font-semibold focus:outline-none focus:border-slate-800 bg-white"
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-400">
                    <span>1.0% a.a.</span>
                    <span>40.0% a.a.</span>
                  </div>
                </div>

                {/* Custom IR exemption toggle */}
                <div className="flex items-center justify-between bg-white/70 p-2 rounded-xl border border-slate-100">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-750">Isento de Imposto de Renda?</span>
                    <p className="text-[9px] text-slate-400">FIIs, LCI, LCA ou Debêntures Incentivadas</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={customIsTaxFree}
                    onChange={(e) => setCustomIsTaxFree(e.target.checked)}
                    className="rounded text-emerald-500 h-4 w-4 focus:ring-0 cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          {/* IR Table Banner warning */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-[11px] text-slate-500 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-slate-700">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Tabela Regressiva Aplicada
            </div>
            <p className="leading-relaxed">
              O simulador deduz o imposto regressivo sobre ganhos de capital de forma científica:
            </p>
            <div className="grid grid-cols-2 gap-1.5 text-[9px] font-mono mt-1 pt-1.5 border-t border-slate-200/50">
              <div>Até 6 meses: 22,5%</div>
              <div>6 a 12 meses: 20%</div>
              <div>12 a 24 meses: 17,5%</div>
              <div>Acima 24 meses: 15%</div>
            </div>
          </div>
        </div>

        {/* Dynamic Simulation Results (Right side) */}
        <div className="lg:col-span-12 xl:col-span-7 flex flex-col justify-between space-y-6">
          {results && (
            <div className="space-y-6">
              
              {/* Cards Comparison Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-3">
                {/* Contributed */}
                <div className="bg-slate-50 p-4 border border-slate-150 rounded-xl shadow-sm text-center">
                  <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block">Total Aportado</span>
                  <span className="text-base font-bold text-slate-800 font-mono block mt-1">
                    {formatterBRL(results.totalContributed)}
                  </span>
                  <span className="text-[9px] text-slate-400 block mt-0.5">Soma investida</span>
                </div>

                {/* Poupança */}
                <div className="bg-amber-50/50 p-4 border border-amber-100/50 rounded-xl shadow-sm text-center">
                  <span className="text-[9px] font-semibold text-amber-600 uppercase tracking-wider block">Poupança</span>
                  <span className="text-base font-bold text-amber-800 font-mono block mt-1">
                    {formatterBRL(results.poupanca)}
                  </span>
                  <span className="text-[9px] text-amber-600 font-medium block mt-0.5">
                    Líquido: {formatterBRL(results.poupanca - results.totalContributed)}
                  </span>
                </div>

                {/* Tesouro Selic */}
                <div className="bg-emerald-55 bg-emerald-50 p-4 border border-emerald-150 rounded-xl shadow-sm text-center relative overflow-hidden">
                  <span className="text-[9px] font-semibold text-emerald-800 uppercase tracking-wider block">Tesouro Selic</span>
                  <span className="text-base font-bold text-emerald-950 font-mono block mt-1">
                    {formatterBRL(results.selic)}
                  </span>
                  <span className="text-[9px] text-emerald-700 font-bold block mt-0.5">
                    Líq: +{formatterBRL(results.selic - results.totalContributed)}
                  </span>
                </div>

                {/* Custom/Optional Target Asset Card */}
                {enableCustomAsset && results.custom !== undefined ? (
                  <div className="bg-indigo-50 p-4 border border-indigo-150 rounded-xl shadow-sm text-center relative overflow-hidden animate-fade-in col-span-2 xl:col-span-1">
                    <span className="text-[9px] font-bold text-indigo-750 uppercase tracking-widest truncate block" title={customAssetName}>
                      {customAssetName}
                    </span>
                    <span className="text-base font-bold text-indigo-950 font-mono block mt-1">
                      {formatterBRL(results.custom)}
                    </span>
                    <span className="text-[9px] text-indigo-700 font-bold block mt-0.5">
                      Líq: +{formatterBRL(results.custom - results.totalContributed)}
                    </span>
                  </div>
                ) : (
                  /* Standard fallback CDB card when custom is disabled */
                  <div className="bg-slate-50 p-4 border border-slate-150 rounded-xl shadow-sm text-center col-span-2 xl:col-span-1">
                    <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-wider block">CDB 100% CDI</span>
                    <span className="text-base font-bold text-slate-800 font-mono block mt-1">
                      {formatterBRL(results.cdb)}
                    </span>
                    <span className="text-[9px] text-slate-600 font-medium block mt-0.5 font-mono">
                      IR deduzido: {results.irApplied}
                    </span>
                  </div>
                )}
              </div>

              {/* Chart Comparison area utilizing custom curves dynamically */}
              <div className="h-60 w-full bg-slate-50 p-4 rounded-2xl border border-slate-150 shadow-inner">
                <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                  <AreaChart data={results.timeline} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorSelic" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorPoup" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.15}/>
                        <stop offset="95%" stopColor="#F59E0B" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorCustom" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366F1" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 9, fill: "#94A3B8" }} stroke="#CBD5E1" tickFormatter={(v) => `Mês ${v}`} />
                    <YAxis tick={{ fontSize: 9, fill: "#94A3B8" }} stroke="#CBD5E1" tickFormatter={(v) => `R$${v}`} />
                    <Tooltip 
                      formatter={(v: any) => [formatterBRL(v), ""]}
                      contentStyle={{ backgroundColor: "#0F172A", borderRadius: "12px", border: "none", color: "#F8FAFC", fontSize: "11px" }}
                      labelFormatter={(label) => `Mês ${label}`}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                    
                    {enableCustomAsset && results.custom !== undefined && (
                      <Area name={customAssetName} type="monotone" dataKey="custom" stroke="#6366F1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorCustom)" />
                    )}
                    
                    <Area name="Tesouro Selic" type="monotone" dataKey="selic" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#colorSelic)" />
                    <Area name="Poupança" type="monotone" dataKey="poupanca" stroke="#F59E0B" strokeWidth={1.5} fillOpacity={1} fill="url(#colorPoup)" />
                    <Area name="Aportado" type="monotone" dataKey="contributed" stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" fill="none" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Comparative Highlight Message */}
              <div className="bg-indigo-50/50 border border-indigo-100 p-4 rounded-xl text-xs text-indigo-950 leading-relaxed flex items-start gap-3 shadow-sm">
                <HelpCircle className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold text-indigo-900 block mb-0.5">Análise Científica do Rendimento:</span> 
                  Após <span className="font-bold">{periodMonths} meses</span> de acumulação sistemática:
                  <ul className="list-disc pl-4 mt-1.5 space-y-1">
                    <li>O investimento regulado no <span className="font-bold text-emerald-800">Tesouro Selic</span> gera <span className="font-extrabold text-emerald-900">{formatterBRL(results.selic - results.poupanca)} adicionais</span> em juros reais líquidos comparado à Poupança (já deduzindo IR de {results.irApplied}).</li>
                    
                    {enableCustomAsset && results.custom !== undefined && (
                      <li>O ativo personalizado <span className="font-bold text-indigo-800">&ldquo;{customAssetName}&rdquo;</span> operando a <span className="font-bold">{customAnnualRate}% a.a.</span> acumula um saldo total de <span className="font-bold">{formatterBRL(results.custom)}</span> ({customIsTaxFree ? "Isento de IR" : `Dedução de IR em ${results.customIrApplied}`}).</li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
