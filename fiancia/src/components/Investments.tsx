import React, { useState } from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { Asset, UserProfile } from "../types";
import { Plus, Wallet, Trash, Search, ArrowUpRight, ArrowDownRight, Layers, DollarSign, X } from "lucide-react";

interface InvestmentsProps {
  profile: UserProfile;
  assets: Asset[];
  onAddAsset: (newAsset: Omit<Asset, "id">) => void;
  onRemoveAsset: (id: string) => void;
}

export default function Investments({ profile, assets, onAddAsset, onRemoveAsset }: InvestmentsProps) {
  const [showModal, setShowModal] = useState(false);
  
  // Modal states
  const [ticker, setTicker] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>("Renda Fixa");
  const [amount, setAmount] = useState<number>(10);
  const [avgPrice, setAvgPrice] = useState<number>(100);

  // Group assets for charts
  const groupedData = [
    { name: "Renda Fixa", value: assets.filter(a => a.category === "Renda Fixa").reduce((acc, crr) => acc + (crr.amount * crr.currentPrice), 0) },
    { name: "Renda Variável", value: assets.filter(a => (a.category === "Renda Variável" || a.category === "Ações")).reduce((acc, crr) => acc + (crr.amount * crr.currentPrice), 0) },
    { name: "Imóveis", value: assets.filter(a => (a.category === "Imóveis" || a.category === "FIIs")).reduce((acc, crr) => acc + (crr.amount * crr.currentPrice), 0) },
    { name: "Moedas", value: assets.filter(a => a.category === "Moedas").reduce((acc, crr) => acc + (crr.amount * crr.currentPrice), 0) },
  ].filter(item => item.value > 0);

  const totalValue = assets.reduce((acc, crr) => acc + (crr.amount * crr.currentPrice), 0);

  const COLORS = ["#0F172A", "#6366F1", "#10B981", "#F59E0B"];

  const handleCreateAporte = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticker || !name) {
      alert("Por favor, preencha o Ticker e o Nome do ativo.");
      return;
    }
    
    // Auto estimate close variation
    const variation = Math.round((Math.random() * 4 - 1.5) * 100) / 100; // -1.50% to +2.50%
    const currentPrice = avgPrice * (1 + (variation / 100));

    onAddAsset({
      ticker: ticker.toUpperCase().trim(),
      name: name.trim(),
      category,
      amount: Number(amount) || 1,
      avgPrice: Number(avgPrice) || 10,
      currentPrice: Math.round(currentPrice * 100) / 100,
      variation,
    });

    // Reset fields
    setTicker("");
    setName("");
    setCategory("Renda Fixa");
    setAmount(10);
    setAvgPrice(100);
    setShowModal(false);
  };

  const formatterBRL = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  // Pre-fill fields helper for demo ease of use
  const prefillAsset = (type: string) => {
    switch (type) {
      case "selic":
        setTicker("TESOURO SELIC");
        setName("Tesouro Selic 2029");
        setCategory("Renda Fixa");
        setAvgPrice(1000);
        break;
      case "mxrf":
        setTicker("MXRF11");
        setName("Maxi Renda FII");
        setCategory("FIIs");
        setAvgPrice(10.15);
        break;
      case "wege":
        setTicker("WEGE3");
        setName("WEG S.A. ON");
        setCategory("Ações");
        setAvgPrice(38.50);
        break;
      default:
        break;
    }
  };

  return (
    <div className="space-y-6" id="investments-view">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Investimentos & Alocação</h1>
          <p className="text-xs text-slate-500 font-medium">Desenhe sua estrutura de ativos teóricos para treinar sua tomada de decisões.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 shadow transition focus:outline-none"
        >
          <Plus className="h-4 w-4" />
          Novo Aporte
        </button>
      </div>

      {assets.length === 0 ? (
        <div className="bg-white p-10 text-center rounded-2xl border border-slate-200 max-w-md mx-auto space-y-4 shadow-sm">
          <Layers className="h-10 w-10 text-indigo-505 mx-auto text-indigo-500/80" />
          <h3 className="text-base font-bold text-slate-800">Sua carteira está vazia</h3>
          <p className="text-slate-500 text-xs leading-relaxed">
            Para ver o gráfico de alocação de classes de ativos e analisar suas variações, adicione ativos em seu portfólio de testes clicando no botão abaixo.
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="bg-slate-100 hover:bg-slate-250 text-slate-800 font-bold px-4 py-2 rounded-xl text-xs transition"
          >
            Adicionar Primeiro Ativo
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Pie Chart of allocations (5 cols on Desktop) */}
          <div className="lg:col-span-5 bg-white p-5 md:p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">Divisão por Classes</h3>
              <p className="text-[11px] text-slate-500 mb-4">Proporções dinâmicas com o saldo atual: <strong className="text-slate-800 font-mono">{formatterBRL(totalValue)}</strong></p>
            </div>

            {groupedData.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-xs text-slate-400">Sem dados operáveis</div>
            ) : (
              <div className="h-64 w-full flex items-center justify-center relative">
                <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                  <PieChart>
                    <Pie
                      data={groupedData}
                      cx="50%"
                      cy="48%"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {groupedData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: any) => formatterBRL(Number(value))} />
                    <Legend iconType="circle" layout="horizontal" align="center" verticalAlign="bottom" wrapperStyle={{ fontSize: "11px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

             <div className="bg-slate-50/70 p-5 border border-slate-200 rounded-2xl text-[11px] mt-4 leading-relaxed space-y-3 shadow-2xs">
              <span className="font-bold block text-xs text-slate-800 border-b border-slate-200 pb-1.5 uppercase tracking-wide">
                Diretrizes Acadêmicas Recomendadas ({profile.riskProfile?.toUpperCase()})
              </span>
              
              {profile.riskProfile === "conservador" && (
                <div className="space-y-2.5">
                  <div className="flex items-start gap-2 text-slate-600">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <div>
                      <strong className="text-slate-800">Renda Fixa Pós-Fixada (90%+):</strong> Excelente indicação técnica para blindar seu patrimônio de oscilações indesejadas e assegurar liquidez diária imediata para imprevistos.
                    </div>
                  </div>
                  <div className="flex items-start gap-2 text-slate-600">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <div>
                      <strong className="text-slate-800">Títulos de Inflação IPCA+ (10%):</strong> Indicado para propiciar ganho real garantido acima do indicador IPCA nacional de modo previsível.
                    </div>
                  </div>
                </div>
              )}

              {profile.riskProfile === "moderado" && (
                <div className="space-y-2.5">
                  <div className="flex items-start gap-2 text-slate-600">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <div>
                      <strong className="text-slate-800">Renda Fixa Geral (65%):</strong> Mantém o equilíbrio estrutural da carteira gerindo oscilações e estabilizando a linha de patrimônio total.
                    </div>
                  </div>
                  <div className="flex items-start gap-2 text-slate-600">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <div>
                      <strong className="text-slate-800">Fundos Imobiliários - FIIs (25%):</strong> Indicados para gerar proventos de aluguéis mensais isentos diretamente em carteira para potencializar aportes futuros.
                    </div>
                  </div>
                  <div className="flex items-start gap-2 text-slate-600">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <div>
                      <strong className="text-slate-800">Ações de Dividendos (10%):</strong> Excelente para participar da distribuição de lucros residuais de marcas concessionárias líderes na B3.
                    </div>
                  </div>
                </div>
              )}

              {profile.riskProfile === "arrojado" && (
                <div className="space-y-2.5">
                  <div className="flex items-start gap-2 text-slate-600">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                    <div>
                      <strong className="text-slate-800">Renda Fixa de Oportunidade (40%):</strong> Reserva de caixa para arrematar ativos de alta qualidade a preços descontados em quedas agudas de mercado.
                    </div>
                  </div>
                  <div className="flex items-start gap-2 text-slate-600">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                    <div>
                      <strong className="text-slate-800">Fundos Imobiliários e Tijolos (20%):</strong> Garante o recebimento previsível de fluxos mensais isentos de impostos.
                    </div>
                  </div>
                  <div className="flex items-start gap-2 text-slate-600">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                    <div>
                      <strong className="text-slate-800">Ações e Crescimento (40%):</strong> Indicação pedagógica para colher altos prêmios de longo prazo impulsionados pelo PIB empresarial.
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* List of active Assets (7 cols on Desktop) */}
          <div className="lg:col-span-7 bg-white p-5 md:p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-bold text-slate-900 tracking-tight">Ativos em Carteira</h3>
              <span className="text-[10px] font-mono text-slate-400 font-bold">Total: {assets.length} ativos</span>
            </div>

            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {assets.map((asset) => {
                const isPositive = asset.variation >= 0;
                const totalAssetValue = asset.amount * asset.currentPrice;
                return (
                  <div
                    key={asset.id}
                    className="p-3 border border-slate-200 hover:border-indigo-150 bg-slate-50/30 hover:bg-slate-50 rounded-xl flex justify-between items-center gap-4 transition group"
                  >
                    <div className="flex items-center gap-3">
                      {/* Logo Mockup */}
                      <div className={`p-2 rounded-xl flex items-center justify-center font-bold text-xs uppercase ${
                        asset.category === "Renda Fixa" ? "bg-slate-900 text-white" :
                        asset.category === "Renda Variável" || asset.category === "Ações" ? "bg-indigo-100 text-indigo-700" :
                        asset.category === "Imóveis" || asset.category === "FIIs" ? "bg-emerald-100 text-emerald-800" :
                        "bg-amber-100 text-amber-800"
                      }`}>
                        {asset.ticker.substring(0, 4)}
                      </div>
                      
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 font-mono">{asset.ticker}</span>
                          <span className="text-[9px] font-medium bg-white border border-slate-200 px-1.5 py-0.5 rounded-full text-slate-400 capitalize">
                            {asset.category}
                          </span>
                        </div>
                        <span className="text-xs text-slate-400 block truncate max-w-[150px] sm:max-w-xs">{asset.name}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      {/* Values */}
                      <div className="text-right">
                        <span className="text-sm font-bold text-slate-900 font-mono block">
                          {formatterBRL(totalAssetValue)}
                        </span>
                        <div className="flex items-center justify-end gap-1.5 text-xs text-slate-500 font-mono">
                          <span>{asset.amount} un</span>
                          <span>•</span>
                          <span className={isPositive ? "text-emerald-600" : "text-amber-600"}>
                            {isPositive ? <ArrowUpRight className="h-3 w-3 inline" /> : <ArrowDownRight className="h-3 w-3 inline" />}
                            {asset.variation}%
                          </span>
                        </div>
                      </div>

                      {/* Remove Button */}
                      <button
                        onClick={() => onRemoveAsset(asset.id)}
                        className="text-slate-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition opacity-0 group-hover:opacity-100 focus:opacity-100"
                        title="Remover investimento"
                        aria-label={`Remover investimento ${asset.name}`}
                      >
                        <Trash aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Novo Aporte */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={() => setShowModal(false)}>
          <div className="relative w-full max-w-md bg-white rounded-2xl p-6 md:p-8 border border-slate-200 shadow-2xl animate-scale-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900 tracking-tight">Fazer Novo Aporte Simulado</h3>
                <p className="text-xs text-slate-500 mt-0.5">Insira os dados do ativo para calcular rentabilidades e testar alocações.</p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-650 p-1 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Autofill Demo Shortcuts */}
            <div className="mb-5 p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Sugestões de Ativos Rápidos</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => prefillAsset("selic")}
                  className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 px-2.5 py-1 rounded-lg text-xs font-semibold"
                >
                  + Tesouro Selic (RF)
                </button>
                <button
                  type="button"
                  onClick={() => prefillAsset("mxrf")}
                  className="bg-white border border-slate-200 text-[#6366F1] hover:bg-indigo-50 px-2.5 py-1 rounded-lg text-xs font-semibold"
                >
                  + MXRF11 (FIIs)
                </button>
                <button
                  type="button"
                  onClick={() => prefillAsset("wege")}
                  className="bg-white border border-slate-200 text-emerald-600 hover:bg-emerald-50 px-2.5 py-1 rounded-lg text-xs font-semibold"
                >
                  + WEGE3 (Ações)
                </button>
              </div>
            </div>

            <form onSubmit={handleCreateAporte} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Classe de Ativo</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCategory("Renda Fixa")}
                    className={`p-2 rounded-xl border text-xs font-semibold text-center transition ${
                      category === "Renda Fixa" ? "bg-slate-900 border-slate-900 text-white" : "border-slate-200 hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    Renda Fixa
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategory("Renda Variável")}
                    className={`p-2 rounded-xl border text-xs font-semibold text-center transition ${
                      category === "Renda Variável" ? "bg-slate-900 border-slate-900 text-white" : "border-slate-200 hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    Renda Variável
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategory("Imóveis")}
                    className={`p-2 rounded-xl border text-xs font-semibold text-center transition ${
                      category === "Imóveis" ? "bg-slate-900 border-slate-900 text-white" : "border-slate-200 hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    Imóveis
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategory("Moedas")}
                    className={`p-2 rounded-xl border text-xs font-semibold text-center transition ${
                      category === "Moedas" ? "bg-slate-900 border-slate-900 text-white" : "border-slate-200 hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    Moedas
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="input-ticker" className="block text-xs font-semibold text-slate-700 mb-1">Ticker / Código</label>
                  <input
                    id="input-ticker"
                    type="text"
                    required
                    placeholder="Ex: MXRF11, WEGE3"
                    value={ticker}
                    onChange={(e) => setTicker(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-250 rounded-xl font-mono focus:outline-none focus:ring-1 focus:ring-slate-900 uppercase"
                  />
                </div>
                <div>
                  <label htmlFor="input-name-ativo" className="block text-xs font-semibold text-slate-700 mb-1">Nome do Ativo</label>
                  <input
                    id="input-name-ativo"
                    type="text"
                    required
                    placeholder="Ex: Maxi Renda"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-250 rounded-xl focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="input-amount" className="block text-xs font-semibold text-slate-700 mb-1">Quantidade</label>
                  <input
                    id="input-amount"
                    type="number"
                    required
                    min="1"
                    placeholder="10"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-250 rounded-xl font-mono focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="input-avg-price" className="block text-xs font-semibold text-slate-700 mb-1">Preço Médio Pago (R$)</label>
                  <input
                    id="input-avg-price"
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    placeholder="99,50"
                    value={avgPrice}
                    onChange={(e) => setAvgPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-250 rounded-xl font-mono focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 rounded-xl text-sm shadow transition"
                >
                  Adicionar à Carteira Teórica
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
