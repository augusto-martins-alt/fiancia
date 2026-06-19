import React, { useState, useEffect } from "react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { UserProfile, MarketIndicators, Asset } from "../types";
import { motion } from "motion/react";
import { 
  TrendingUp, Compass, ArrowRight, Sparkles, Shield, ArrowUpRight, 
  Wallet, Users, BookOpen, Layers, Zap, AlertTriangle, Newspaper, Clock, RefreshCw, ExternalLink
} from "lucide-react";
import Simulador from "./Simulador";

interface DashboardProps {
  profile: UserProfile;
  indicators: MarketIndicators | null;
  assets?: Asset[];
  onNavigate: (screen: "dashboard" | "investimentos" | "hub-ia" | "configuracoes") => void;
}

export default function Dashboard({ profile, indicators, assets = [], onNavigate }: DashboardProps) {
  const [showSimuladorModal, setShowSimuladorModal] = useState(false);
  const [activeDashboardTab, setActiveDashboardTab] = useState<"resumo" | "noticias">("resumo");
  const [news, setNews] = useState<any[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);

  // Load economy news from server
  useEffect(() => {
    const fetchNews = async () => {
      setNewsLoading(true);
      try {
        const res = await fetch("/api/market-news");
        if (res.ok) {
          const data = await res.json();
          setNews(data);
        }
      } catch (e) {
        console.warn("Erro ao buscar notícias do mercado:", e);
      } finally {
        setNewsLoading(false);
      }
    };
    fetchNews();
  }, [indicators?.updatedAt]);

  const totalValue = assets.reduce((acc, curr) => acc + (curr.amount * curr.currentPrice), 0);
  const formattedTotalValue = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalValue);

  // Growth line data mock for 6 months
  const growthData = [
    { name: "Jan", saldo: totalValue * 0.8 },
    { name: "Fev", saldo: totalValue * 0.85 },
    { name: "Mar", saldo: totalValue * 0.9 },
    { name: "Abr", saldo: totalValue * 0.95 },
    { name: "Mai", saldo: totalValue * 0.98 },
    { name: "Jun", saldo: totalValue || 0 },
  ];

  const getRiskDetails = () => {
    switch (profile.riskProfile) {
      case "conservador":
        return {
          title: "Conservador",
          color: "text-emerald-600 bg-emerald-50 border-emerald-200",
          bgBadge: "bg-emerald-500",
          barWidth: "w-1/3",
          description: "Seu foco é a preservação de capital e altíssima liquidez. Ativos ideais: Tesouro Selic, CDB 100% liquidez diária, e LCI/LCA de bancos sólidos.",
        };
      case "arrojado":
        return {
          title: "Arrojado",
          color: "text-indigo-600 bg-indigo-50 border-indigo-200",
          bgBadge: "bg-indigo-500",
          barWidth: "w-full",
          description: "Você prioriza a rentabilidade e suporta variações de mercado no longo prazo. Ativos ideais: Ações brasileiras (B3), fundos de ações, e Small Caps.",
        };
      case "moderado":
      default:
        return {
          title: "Moderado",
          color: "text-amber-600 bg-amber-50 border-amber-200",
          bgBadge: "bg-amber-500",
          barWidth: "w-2/3",
          description: "Você busca segurança, mas quer maximizar os retornos com certa diversificação. Ativos ideais: Mistura balanceada de Renda Fixa e Fundos Imobiliários (FIIs).",
        };
    }
  };

  const currentRisk = getRiskDetails();

  // Highlight message custom tailored by profile with actual real-time indicators
  const getAIAdviseMessage = () => {
    switch (profile.riskProfile) {
      case "conservador":
        return `Com a Taxa SELIC atual corrigida em ${indicators?.selic || "10.50%"} e CDI em ${indicators?.cdi || "10.40%"}, a Renda Fixa pós-fixada de liquidez diária é imbatível em segurança e retorno real para você. Sugiro focar sua retaguarda líquida no Tesouro Selic no momento.`;
      case "arrojado":
        return `O mercado atual com IPCA anualizado em ${indicators?.ipca || "3.93%"} abriu excelentes prêmios reais e oportunidades de dividend yield excelentes no Ibovespa (B3) e ativos cíclicos líquidos em descontos.`;
      case "moderado":
      default:
        return `Os Fundos Imobiliários de Papel estão captando indexações elevadas ao CDI de ${indicators?.cdi || "10.40%"} e inflação IPCA de ${indicators?.ipca || "3.93%"}. Mantendo 70% em Renda Fixa, você garante uma renda previsível confortável.`;
    }
  };

  return (
    <div className="space-y-6" id="dashboard-view">
      {/* Dynamic Greetings Banner */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            Olá, {profile.name}!
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" title="Sessão Ativa e Conectada"></div>
          </h1>
          <p className="text-xs text-slate-500">
            Acompanhe seu progresso, explore taxas de mercado atualizadas no topo e gerencie sua carteira.
          </p>
        </div>

        {/* Risk Thermometer Card */}
        <div className={`p-4 rounded-xl border ${currentRisk.color} max-w-sm w-full md:w-auto shrink-0 flex items-center gap-4 shadow-sm`}>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${currentRisk.bgBadge}`} />
              <span className="text-xs font-bold uppercase tracking-wider">Perfil {currentRisk.title}</span>
            </div>
            <div className="w-44 h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1">
              <div className={`h-full ${currentRisk.bgBadge} ${currentRisk.barWidth}`} />
            </div>
            <p className="text-[9px] text-slate-500 mt-1 font-medium">
              {profile.riskProfile === "arrojado" ? "Maximizador de Variável" : profile.riskProfile === "conservador" ? "Segurança Máxima" : "Diversificação Equilibrada"}
            </p>
          </div>
          <Compass className="h-8 w-8 text-indigo-500/85 shrink-0" />
        </div>
      </section>

      {/* Tabs of the Dashboard Container */}
      <div className="border-b border-slate-200 flex items-center gap-2">
        <button
          onClick={() => setActiveDashboardTab("resumo")}
          className={`px-4 py-2 text-xs font-bold transition-all relative flex items-center gap-1.5 ${
            activeDashboardTab === "resumo"
              ? "text-indigo-600 border-b-2 border-indigo-600"
              : "text-slate-400 hover:text-slate-650"
          }`}
          id="tab-resumo-dashboard"
        >
          <Wallet className="h-3.5 w-3.5 text-indigo-500" />
          Resumo Patrimonial
        </button>
        <button
          onClick={() => setActiveDashboardTab("noticias")}
          className={`px-4 py-2 text-xs font-bold transition-all relative flex items-center gap-1.5 ${
            activeDashboardTab === "noticias"
              ? "text-indigo-600 border-b-2 border-indigo-600"
              : "text-slate-400 hover:text-slate-650"
          }`}
          id="tab-noticias-dashboard"
        >
          <Newspaper className="h-3.5 w-3.5 text-indigo-500" />
          Notícias
        </button>
      </div>

      {activeDashboardTab === "resumo" ? (
        <>
          {assets.length === 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-6 text-center shadow-sm">
              <AlertTriangle className="h-8 w-8 text-yellow-500 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-yellow-800 mb-1">Patrimônio Zerado</h3>
              <p className="text-xs text-yellow-700 mb-4">Adicione seus investimentos e o valor dos seus primeiros aportes na plataforma para que possamos iniciar a recomendação inteligente e popular nossos gráficos.</p>
              <button
                onClick={() => onNavigate("investimentos")}
                className="bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-2 px-4 rounded-xl text-xs flex items-center justify-center gap-2 mx-auto shadow-sm transition"
              >
                <Layers className="h-4 w-4" />
                Começar a Adicionar Investimentos
              </button>
            </div>
          )}

          {/* Main Portfolio Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Balance & Chart Card (60% width on Desktop) */}
            <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Saldo Total Estimado</span>
                  <h2 className="text-2xl font-bold text-slate-900 font-mono mt-0.5">{formattedTotalValue}</h2>
                  <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1 mt-0.5">
                    <TrendingUp className="h-3 w-3 inline" />
                    +0.0% este mês
                  </span>
                </div>
                <span className="text-[9px] font-mono font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                  Modo Acadêmico Ativo
                </span>
              </div>

              {/* Line Chart */}
              <div className="h-44 w-full bg-slate-50/70 p-3 rounded-xl border border-slate-100">
                <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                  <LineChart data={growthData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#64748B" }} stroke="#E2E8F0" />
                    <YAxis tick={{ fontSize: 9, fill: "#64748B" }} stroke="#E2E8F0" tickFormatter={(v) => `R$${v}`} />
                    <Tooltip 
                      formatter={(v: any) => [`R$ ${v.toLocaleString("pt-BR")}`, "Saldo"]}
                      contentStyle={{ backgroundColor: "#0F172A", borderRadius: "10px", border: "none", color: "#F8FAFC", fontSize: "11px" }}
                    />
                    <Line type="monotone" dataKey="saldo" stroke="#0F172A" strokeWidth={2.2} activeDot={{ r: 5 }} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <p className="text-[9px] text-slate-400 text-right mt-2 font-mono">
                Rendimento histórico teórico baseado em aportes moderados em Renda Fixa e FIIs.
              </p>
            </div>

            {/* AI Insight banner WITH GLASSMORPHISM */}
            <div className="lg:col-span-5 bg-indigo-600 rounded-2xl p-6 text-white relative overflow-hidden shadow-lg border border-indigo-400/30 flex flex-col justify-between">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Compass className="h-40 w-40 text-white" />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-200 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></div>
                  Insights da Bússola IA
                </h3>
                <h2 className="text-lg font-bold mt-2 leading-tight">Copiloto Inteligente de Perfil</h2>

                <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20 text-xs leading-relaxed mt-4 font-normal">
                  &ldquo;{getAIAdviseMessage()}&rdquo;
                </div>

                <div className="mt-3.5 p-2.5 bg-white/5 rounded-lg text-[10px] text-indigo-100 leading-relaxed italic border border-white/5">
                  Seu perfil de investidor indica que as decisões devem priorizar as metas de <strong className="text-white">
                    {profile.onboardingAnswers.objective === "emergency" ? "Reserva Física" : profile.onboardingAnswers.objective === "property" ? "Adquirir Bens" : "Aposentadoria de Longo Prazo"}
                  </strong>.
                </div>
              </div>

              <div className="pt-4">
                <button
                  onClick={() => onNavigate("hub-ia")}
                  className="w-full bg-white hover:bg-slate-50 text-indigo-600 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow transition cursor-pointer"
                >
                  Conversar com Assessor IA
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </section>

          {/* Fast Shortcuts Row */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              onClick={() => setShowSimuladorModal(true)}
              className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-xl hover:border-indigo-200 hover:bg-indigo-50/20 cursor-pointer shadow-sm transition text-left group"
            >
              <div className="space-y-0.5">
                <h4 className="font-bold text-slate-800 text-xs group-hover:text-indigo-700 transition">Testar no Simulador</h4>
                <p className="text-slate-400 text-[10px]">Simule o poder dos juros compostos</p>
              </div>
              <ArrowUpRight className="h-4.5 w-4.5 text-slate-400 group-hover:text-indigo-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
            </button>

            <button
              onClick={() => onNavigate("investimentos")}
              className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-xl hover:border-slate-350 hover:bg-slate-50 cursor-pointer shadow-sm transition text-left group"
            >
              <div className="space-y-0.5">
                <h4 className="font-bold text-slate-800 text-xs">Estrutura de Carteira</h4>
                <p className="text-slate-400 text-[10px]">Ajuste e revise sua alocação teórica</p>
              </div>
              <Layers className="h-4.5 w-4.5 text-slate-400" />
            </button>

            <button
              onClick={() => onNavigate("hub-ia")}
              className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-xl hover:border-indigo-200 hover:bg-indigo-50/20 cursor-pointer shadow-sm transition text-left group"
            >
              <div className="space-y-0.5">
                <h4 className="font-bold text-slate-800 text-xs group-hover:text-indigo-700 transition">Painel Macroeconômico</h4>
                <p className="text-slate-400 text-[10px]">Consulte taxas SELIC, IPCA e notícias</p>
              </div>
              <Zap className="h-4.5 w-4.5 text-slate-400 group-hover:text-indigo-500 transition" />
            </button>
          </section>
        </>
      ) : (
        /* Daily Economics News View - Tab */
        <section className="space-y-4 animate-fade-in" id="daily-news-tab-section">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                Resumo de Notícias Macroeconômicas
                <span className="bg-rose-100 text-rose-700 text-[8px] font-extrabold px-1.5 rounded animate-pulse">
                  Atualizadas pela IA
                </span>
              </h3>
              <p className="text-xs text-slate-500">Mantenha-se informado sobre os cenários que incidem diretamente sobre a inflação e rentabilidade do seu perfil.</p>
            </div>
            <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-1 rounded-lg flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Tempo Real
            </span>
          </div>

          {newsLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2">
              <RefreshCw className="h-6 w-6 text-indigo-600 animate-spin" />
              <p className="text-xs text-slate-500">Buscando notícias nos portais oficiais financeiros...</p>
            </div>
          ) : news.length === 0 ? (
            <div className="bg-white p-8 text-center rounded-2xl border border-slate-250">
              <p className="text-xs text-slate-500">Nenhuma notícia carregada no momento. Tente atualizar.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {news.map((item) => (
                <div key={item.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="text-[9px] uppercase font-bold bg-indigo-50 text-indigo-750 px-2 py-0.5 rounded">
                        {item.category}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {item.source} • {item.date}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-sm leading-snug mb-2 hover:text-indigo-650 transition">
                      {item.title}
                    </h4>
                    <p className="text-slate-500 text-xs leading-relaxed mb-4">
                      {item.summary}
                    </p>
                    {item.url && (
                      <div className="mb-4">
                        <a 
                          href={item.url} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="inline-flex items-center gap-1 text-[11px] text-indigo-600 hover:text-indigo-800 font-semibold hover:underline"
                          id={`news-link-${item.id}`}
                        >
                          Ver fonte da notícia <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-[10px]">
                    <span className="font-semibold text-slate-600 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping"></span>
                      Tendência: <span className="text-indigo-650 font-bold">{item.impact}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="bg-slate-100 p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-[10px] text-slate-500 leading-relaxed">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-slate-550 shrink-0" />
              <span>Pedagógico: Estas notícias refletem acontecimentos macroeconômicos e servem apenas para simular seu discernimento de portfólio.</span>
            </div>
            <span className="font-mono text-slate-400 text-[9px] uppercase font-bold shrink-0 hidden md:inline">CVM 2026 Compliant</span>
          </div>
        </section>
      )}

      {/* Render the full-screen simulator directly inside if requested! */}
      <section className="pt-4 border-t border-slate-250">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-800">Estúdio de Simulação</h3>
          <span className="text-[10px] uppercase font-semibold text-slate-400">Atalho Rápido Comparador</span>
        </div>
        <Simulador />
      </section>

      {/* Simulator Overlay Modal */}
      {showSimuladorModal && (
        <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto" onClick={() => setShowSimuladorModal(false)}>
          <div className="relative w-full max-w-5xl bg-slate-50 rounded-2xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="absolute top-4 right-4 z-10">
              <button 
                onClick={() => setShowSimuladorModal(false)}
                className="bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold px-3 py-1.5 rounded-lg shadow border border-slate-200 focus:outline-none"
              >
                Fechar [X]
              </button>
            </div>
            <div className="p-4 md:p-6 max-h-[85vh] overflow-y-auto">
              <Simulador />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
