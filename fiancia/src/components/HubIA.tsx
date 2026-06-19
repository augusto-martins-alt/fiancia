import React, { useState, useEffect, useRef } from "react";
import { UserProfile, MarketIndicators, ChatMessage } from "../types";
import { 
  Sparkles, Send, RefreshCw, Compass, AlertCircle, Quote, 
  ExternalLink, ArrowUpRight, TrendingUp, HelpCircle, ArrowDown 
} from "lucide-react";
import FormattedText from "./FormattedText";

interface HubIAProps {
  profile: UserProfile;
  indicators: MarketIndicators | null;
  onRefreshIndicators: () => void;
  isLoadingIndicators?: boolean;
}

export default function HubIA({ profile, indicators, onRefreshIndicators, isLoadingIndicators = false }: HubIAProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [generatingBrief, setGeneratingBrief] = useState(false);
  
  // Custom IA Brief (News summaries custom for user profile)
  const [aiBrief, setAiBrief] = useState<string>("");

  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Initialize first chat prompt and briefing
  useEffect(() => {
    // Standard starting message
    setMessages([
      {
        id: "welcome-msg",
        sender: "bot",
        text: `Olá, ${profile.name}! Sou a Bússola, seu Assistente Financeiro IA. 

Com base no seu perfil traçado como **${(profile.riskProfile || "moderado").toUpperCase()}**, estou pronto para te ajudar a entender sobre taxas de juros, analisar ativos econômicos ou tirar dúvidas de forma didática.

⚠️ **Aviso de Isenção**: Esta plataforma possui fins pedagógicos. Sugestões de alocação não devem ser levadas como decisões absolutas e a responsabilidade final da aplicação de recursos é inteiramente sua. Recomendações formais regulamentadas competem a analistas credenciados.

O que gostaria de desvendar hoje? Você pode me perguntar coisas como:
- *O que significa a variação da taxa SELIC no meu cotidiano?*
- *Como o petróleo Brent afeta a inflação brasileira?*
- *Quais as opções de renda fixa ideais para o perfil ${profile.riskProfile || "moderado"}?*`,
        timestamp: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      }
    ]);

    // Build the first briefing
    generateBriefing();
  }, [profile]);

  // Handle automatic scrolling to bottom when new messages arrive
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatLoading]);

  // Generate personalized economic briefing
  const generateBriefing = async () => {
    setGeneratingBrief(true);
    try {
      const aspects = [
        "oportunidades e riscos na Renda Fixa",
        "o impacto profundo da inflação (IPCA) no longo prazo e poder de compra",
        "como a variação do dólar afeta os seus investimentos",
        "o papel do atual ciclo da taxa SELIC e como se proteger",
        "a importância da diversificação global ou em setores defensivos",
        "como interpretar ruídos políticos e notícias do dia a dia no mercado",
        "estratégias para aproveitar momentos de queda e volatilidade"
      ];
      const randomAspect = aspects[Math.floor(Math.random() * aspects.length)];

      const prompt = `Crie uma **análise nova, original e inédita** (não repita textos passados).
      Gere um resumo macroeconômico financeiro educativo (máximo de 3 parágrafos curtos) para o perfil '${profile.riskProfile?.toUpperCase()}'.
      Nesta análise, VOCÊ DEVE DAR UM FOCO ESPECIAL NO SEGUINTE TEMA: **${randomAspect}**.
      Mapeie as taxas de mercado (SELIC, IPCA) e conecte com o objetivo do usuário: ${profile.onboardingAnswers.objective === "emergency" ? "Criação de reserva de emergência e segurança de liquidez" : profile.onboardingAnswers.objective === "property" ? "Adquirir um bem material (imóvel/carro) a médio prazo e fugir do financiamento caro" : "Independência financeira, previdência e aposentadoria de longo longo prazo"}.
      Adote tom motivador, muito humano e de fácil compreensão. [Ref aleatória de geração: ${Date.now()}]`;

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ sender: "user", text: prompt }],
          riskProfile: profile.riskProfile
        })
      });

      if (response.ok) {
        const data = await response.json();
        setAiBrief(data.text);
      } else {
        setAiBrief("Não foi possível carregar o briefing educativo de IA no momento. Configure sua chave da API no AI Studio para respostas reais.");
      }
    } catch (e) {
      setAiBrief("Erro ao conectar à API do educador. Verifique sua chave ou use os dados offline.");
    } finally {
      setGeneratingBrief(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || chatLoading) return;

    const userMsgText = inputText;
    setInputText("");

    const userMessage: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: "user",
      text: userMsgText,
      timestamp: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setChatLoading(true);

    try {
      // Map and send current history to server-side endpoint
      // Limit to last 8 turns of history to prevent token limits
      const apiMessages = newMessages.slice(-8).map(m => ({
        sender: m.sender,
        text: m.text
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: apiMessages,
          riskProfile: profile.riskProfile
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        const botMessage: ChatMessage = {
          id: `bot-${Date.now()}`,
          sender: "bot",
          text: data.text,
          timestamp: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
          sources: data.sources // Carry live citation sources of grounding!
        };

        setMessages(prev => [...prev, botMessage]);
      } else {
        throw new Error("Erro de resposta do servidor.");
      }
    } catch (error) {
      const errorMsg: ChatMessage = {
         id: `err-${Date.now()}`,
         sender: "bot",
         text: "Desculpe, meu motor de buscas financeiras do Gemini está enfrentando oscilações na rede. Verifique seu status de conexão ou as configurações de credenciais.",
         timestamp: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" id="hub-ia-view">
      
      {/* Top Section: Title & Macroeconomic Indicators panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            Hub Bússola IA
            <Sparkles className="h-5 w-5 text-indigo-600 animate-pulse" />
          </h1>
          <p className="text-xs text-slate-500 font-medium">Métricas financeiras correntes e bate-papo educacional fundamentado com IA.</p>
        </div>

        {/* Refresh button */}
        <button
          onClick={onRefreshIndicators}
          disabled={isLoadingIndicators}
          className="self-end md:self-auto flex items-center gap-2 border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold px-4 py-2 rounded-xl text-xs transition disabled:opacity-60"
        >
          <RefreshCw className={`h-3 w-3 ${isLoadingIndicators ? "animate-spin text-indigo-600" : ""}`} />
          {isLoadingIndicators ? "Atualizando..." : "Atualizar Taxas"}
        </button>
      </div>

      {/* Macro Indicators Panel row in High Density sharp format */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4" id="indicators-list">
        {/* IBOVESPA */}
        <div className="bg-[#0F172A] text-white p-4 rounded-xl border border-slate-800 flex flex-col justify-between shadow-sm animate-fade-in">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">IBOVESPA</span>
          <span className="text-xl font-bold font-mono text-indigo-300 mt-2 block">{indicators?.ibovespa || "120.000 pts"}</span>
          <span className="text-[10px] text-slate-500 mt-2">Bolsa Brasileira</span>
        </div>

        {/* SELIC */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col justify-between shadow-sm animate-fade-in">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">Taxa SELIC Alvo</span>
          <span className="text-xl font-bold font-mono text-slate-900 mt-2 block">{indicators?.selic || "10.50%"}</span>
          <span className="text-[10px] text-slate-400 mt-2">Taxa básica de juros</span>
        </div>

        {/* CDI */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">Taxa CDI</span>
          <span className="text-xl font-bold font-mono text-slate-900 mt-2 block">{indicators?.cdi || "10.40%"}</span>
          <span className="text-[10px] text-slate-400 mt-2">Termômetro Interbancário</span>
        </div>

        {/* IPCA */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">IPCA (12 meses)</span>
          <span className="text-xl font-bold font-mono text-slate-900 mt-2 block">{indicators?.ipca || "4.52%"}</span>
          <span className="text-[10px] text-slate-400 mt-2">Inflação ao Consumidor</span>
        </div>

        {/* Dólar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">Dólar Comercial</span>
          <span className="text-xl font-bold font-mono text-slate-900 mt-2 block">{indicators?.dolar || "R$ 5.48"}</span>
          <span className="text-[10px] text-slate-400 mt-2">Moeda estrangeira</span>
        </div>

        {/* Petróleo Brent */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 col-span-2 md:col-span-1 shadow-sm flex flex-col justify-between">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">Petróleo Brent</span>
          <span className="text-xl font-bold font-mono text-slate-900 mt-2 block">{indicators?.petroleo || "$82.30"}</span>
          <span className="text-[10px] text-slate-400 mt-2">Cotação internacional/barril</span>
        </div>
      </div>

      {/* STAR SECTION: Educational News feed in High Density style */}
      <section className="bg-gradient-to-r from-slate-50 via-white to-indigo-50/10 border border-slate-200 p-5 md:p-6 rounded-2xl shadow-sm relative overflow-hidden">
        <div className="absolute right-0 top-0 h-40 w-40 bg-indigo-200/5 rounded-full blur-2xl pointer-events-none" />

        <div className="relative">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700">Resumo da Conjuntura para {profile.name}</h3>
          </div>

          <h2 className="text-lg font-bold text-slate-900 tracking-tight leading-snug">
            {profile.riskProfile === "conservador" ? "Protegendo seu Capital na Selic Atual" :
             profile.riskProfile === "arrojado" ? "Explorando Oportunidades na Volatilidade da B3" :
             "Equilibrando Caixa e Dividendos no Cenário Corrente"}
          </h2>

          <div className="text-slate-600 text-xs mt-3 leading-relaxed max-w-4xl max-h-48 overflow-y-auto pr-1">
            {generatingBrief ? (
              <div className="space-y-2 py-4">
                <div className="h-3 w-3/4 bg-indigo-100 rounded animate-pulse" />
                <div className="h-3 w-1/2 bg-indigo-100 rounded animate-pulse" />
                <div className="h-3 w-2/3 bg-indigo-100 rounded animate-pulse" />
              </div>
            ) : aiBrief ? (
              <FormattedText text={aiBrief} />
            ) : (
              <p className="text-xs text-slate-400">Carregando análises educacionais da IA...</p>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-indigo-100/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-indigo-805">
            <span className="font-mono text-[10px] text-slate-400">Origem da busca: Google Grounding • Filtro de domínios ativado</span>
            <button
              onClick={generateBriefing}
              disabled={generatingBrief}
              className="px-3 py-1.5 bg-white hover:bg-slate-50 font-bold border border-slate-200 text-slate-700 rounded-lg transition flex items-center gap-1 w-fit disabled:opacity-50"
            >
              <RefreshCw className="h-3 w-3" />
              Gerar Nova Análise
            </button>
          </div>
        </div>
      </section>

      {/* ChatGPT-Style Chat Assessor Area */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[520px] overflow-hidden" id="ai-chat-assessor">
        {/* Chat header */}
        <div className="bg-[#0F172A] text-white p-4 px-6 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-1.5 rounded-xl text-white">
              <Compass className="h-4.5 w-4.5 text-indigo-200" />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight">Assessor Pedagógico Bússola</h3>
              <p className="text-[10px] text-slate-400">Baseado no modelo Gemini com Busca Web Integrada</p>
            </div>
          </div>
          <span className="text-[9px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700 uppercase">
            CVM Compliant
          </span>
        </div>

        {/* Live Conversation Feed */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50">
          {messages.map((msg, index) => {
            const isBot = msg.sender === "bot";
            return (
              <div key={msg.id || index} className={`flex ${isBot ? "justify-start" : "justify-end"} animate-fade-in`}>
                <div className={`max-w-[85%] rounded-xl p-4 shadow-sm text-sm ${
                  isBot 
                    ? "bg-white border border-slate-200 text-slate-800" 
                    : "bg-[#0F172A] text-white"
                }`}>
                  {/* Sender Name */}
                  <span className={`text-[10px] uppercase tracking-wider font-semibold block mb-1 opacity-60 ${isBot ? "text-indigo-600" : "text-indigo-300"}`}>
                    {isBot ? "Bússola Copiloto" : profile.name}
                  </span>

                  {/* Body Text */}
                  <div className="leading-relaxed select-text">
                    <FormattedText text={msg.text} isDarkBg={!isBot} />
                  </div>

                  {/* Attachment sources of Grounding */}
                  {isBot && msg.sources && msg.sources.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-slate-105 space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                        <ExternalLink className="h-3 w-3" />
                        Fontes consultadas em tempo real:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.sources.map((src, sIdx) => {
                          let hostname = src.uri;
                          try {
                            hostname = new URL(src.uri).hostname;
                          } catch (e) {
                            // fallback
                          }
                          return (
                            <a
                              key={sIdx}
                              href={src.uri}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] font-medium bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-900 rounded-lg px-2 py-0.5 inline-flex items-center gap-1 transition"
                            >
                              {hostname}
                              <ArrowUpRight className="h-2.5 w-2.5" />
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Bottom timestamps and disclaimer */}
                  <div className="mt-2 text-[9px] text-slate-400 font-mono space-y-1">
                    {isBot && (
                      <div className="text-amber-600/80 italic leading-tight">
                        *Aviso: Conteúdo puramente educacional para simulação. Não representa recomendação oficial regulamentada.
                      </div>
                    )}
                    <div className={isBot ? "text-right" : "text-right"}>{msg.timestamp}</div>
                  </div>
                </div>
              </div>
            );
          })}

          {chatLoading && (
            <div className="flex justify-start">
              <div className="bg-white border border-slate-200 text-slate-800 max-w-sm rounded-xl p-4 shadow-sm">
                <span className="text-[10px] uppercase font-semibold text-indigo-600 block mb-1">Bússola</span>
                <div className="flex items-center gap-1 py-1">
                  <div className="bg-indigo-500 h-2 w-2 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <div className="bg-indigo-500 h-2 w-2 rounded-full animate-bounce" style={{ animationDelay: "155ms" }} />
                  <div className="bg-indigo-500 h-2 w-2 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  <span className="text-xs text-slate-400 ml-2 font-medium">Buscando na web e analisando...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Input box form */}
        <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-200/80 flex items-center gap-3">
          <input
            type="text"
            placeholder="A taxa IPCA alta afeta o Tesouro Selic? Pergunte aqui..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={chatLoading}
            className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 hover:border-slate-300 focus:outline-none focus:border-slate-900 rounded-xl text-sm transition focus:bg-white"
          />
          <button
            type="submit"
            disabled={chatLoading || !inputText.trim()}
            className="bg-slate-900 text-white p-2.5 rounded-xl hover:bg-slate-800 transition disabled:opacity-40 shrink-0 flex items-center justify-center focus:outline-none"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </section>

      {/* Strict disclaimer footnote inside page */}
      <div className="bg-amber-50 border border-amber-200/50 p-4 rounded-xl flex items-start gap-3 text-xs text-amber-900 leading-relaxed max-w-3xl mx-auto shadow-sm">
        <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Aviso sobre conformidade (Compliance):</span> A IA com busca integrada acessa domínios autorizados (como Banco Central bcb.gov.br e Portal do Tesouro Direto) apenas para fins informativos e analítico-didáticos. Não recomendamos investimentos em carteira. Os dados e simulações gerados servem como base acadêmica para tomada de decisão individual com autonomia educacional.
        </div>
      </div>
    </div>
  );
}
