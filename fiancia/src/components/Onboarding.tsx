import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { UserProfile, Asset } from "../types";
import { Shield, Sparkles, TrendingUp, Compass, ArrowRight, User, Key, AlertCircle } from "lucide-react";

interface OnboardingProps {
  onComplete: (profile: UserProfile, isNewUser: boolean, demoAssets?: Asset[]) => void;
  skipAuth?: boolean;
  defaultName?: string;
  defaultEmail?: string;
}

export default function Onboarding({ onComplete, skipAuth, defaultName, defaultEmail }: OnboardingProps) {
  const [step, setStep] = useState<"auth" | "questions">(skipAuth ? "questions" : "auth");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  
  const [email, setEmail] = useState(defaultEmail || "");
  const [password, setPassword] = useState("");
  const [name, setName] = useState(defaultName || "");

  const [experience, setExperience] = useState<string>("");
  const [reaction, setReaction] = useState<string>("");
  const [objective, setObjective] = useState<string>("");
  const [preferences, setPreferences] = useState<string>("");

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      alert("Por favor, preencha seu e-mail.");
      return;
    }
    
    if (authMode === "register") {
      if (!name) {
        alert("Por favor, preencha seu nome.");
        return;
      }
      setStep("questions");
    } else {
      // Mock login - simply complete with placeholder or existing data
      const profile: UserProfile = {
        name: "Usuário",
        email,
        riskProfile: "moderado",
        onboardingAnswers: {
          experience: "intermediario",
          reaction: "wait",
          objective: "property",
          preferences: "diversificado"
        },
      };
      onComplete(profile, false); // Not a new user, don't zero/suggest unless we lack assets
    }
  };

  const calculateProfile = (): "conservador" | "moderado" | "arrojado" => {
    if (reaction === "panic" || (experience === "iniciante" && objective === "emergency")) {
      return "conservador";
    }
    if (reaction === "buy_more" && experience === "avancado") {
      return "arrojado";
    }
    return "moderado";
  };

  const handleQuestionnaireSubmit = () => {
    if (!experience || !reaction || !objective || !preferences) {
      alert("Por favor, responda todas as perguntas para traçarmos seu perfil.");
      return;
    }

    const finalProfile = calculateProfile();
    const profile: UserProfile = {
      name: name || "Novo Usuário",
      email,
      riskProfile: finalProfile,
      onboardingAnswers: {
        experience,
        reaction,
        objective,
        preferences,
      },
    };
    onComplete(profile, true); // new user
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between" id="onboarding-page">
      {/* Top Brand Indicator */}
      <header className="p-4 md:p-6 flex items-center justify-between max-w-5xl mx-auto w-full border-b border-slate-200/50">
        <div className="flex items-center gap-2">
          <div className="bg-[#0F172A] text-white p-1.5 rounded-xl flex items-center justify-center">
            <Compass className="h-5 w-5 text-indigo-400" />
          </div>
          <span className="text-lg font-bold text-slate-900 tracking-tight">Fiancia</span>
          <span className="bg-indigo-55/70 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-indigo-100">COPILOTO IA</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono font-medium">
          <span>v1.0 MVP Demo</span>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-md mx-auto w-full px-4 flex flex-col justify-center py-6">
        <AnimatePresence mode="wait">
          {step === "auth" ? (
            <motion.div
              key="auth-card"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200"
            >
              <div className="mb-5">
                <div className="flex gap-4 mb-4 border-b border-slate-200">
                  <button
                    type="button"
                    onClick={() => setAuthMode("login")}
                    className={`pb-2 text-xs font-bold uppercase tracking-wider transition ${authMode === "login" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-slate-400 hover:text-slate-600"}`}
                  >
                    Entrar
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode("register")}
                    className={`pb-2 text-xs font-bold uppercase tracking-wider transition ${authMode === "register" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-slate-400 hover:text-slate-600"}`}
                  >
                    Criar Conta
                  </button>
                </div>
                <h1 className="text-xl font-bold text-slate-900 mt-2.5 tracking-tight">
                  {authMode === "login" ? "Acesse sua conta" : "Inicie sua jornada"}
                </h1>
                <p className="text-slate-500 text-xs mt-1">
                  {authMode === "login" ? "Acesse para ver seus investimentos e assessoria." : "Inscreva-se hoje para descobrir seu perfil e acessar sua assessoria."}
                </p>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                {authMode === "register" && (
                  <div>
                    <label htmlFor="input-name" className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">Nome</label>
                    <div className="relative">
                      <User aria-hidden="true" className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        id="input-name"
                        type="text"
                        required
                        placeholder="Seu Nome"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.8 text-xs border border-slate-250 rounded-xl focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white bg-slate-50/50"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="input-email" className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">E-mail</label>
                  <input
                    id="input-email"
                    type="email"
                    required
                    placeholder="voce@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-1.8 text-xs border border-slate-250 rounded-xl focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white bg-slate-50/50"
                  />
                </div>

                <div>
                  <label htmlFor="input-password" className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">Senha</label>
                  <div className="relative">
                    <Key aria-hidden="true" className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      id="input-password"
                      type="password"
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.8 text-xs border border-slate-250 rounded-xl focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white bg-slate-50/50"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition"
                  >
                    {authMode === "login" ? "Entrar na Plataforma" : "Avançar para Análise de Perfil"}
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              </form>

              <div className="relative my-5 text-center">
                <hr className="border-slate-100" />
                <span className="absolute bg-white px-2.5 text-[9px] text-slate-400 font-bold uppercase tracking-wider top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                  Acesso Rápido Demo
                </span>
              </div>

              {/* Quick login bypass for reviewers */}
              <button
                onClick={() => {
                  const demoProfile: UserProfile = {
                    name: "Estudante SI (Demo)",
                    email: "demo@bussola.com.br",
                    riskProfile: "moderado",
                    onboardingAnswers: {
                      experience: "intermediario",
                      reaction: "wait",
                      objective: "property",
                      preferences: "dividendos",
                    },
                  };
                  const demoAssets: Asset[] = [
                    { id: "demo-1", name: "Tesouro Selic 2029", ticker: "LFT", category: "Renda Fixa", amount: 10, avgPrice: 14500.00, currentPrice: 14850.50, variation: 2.41 },
                    { id: "demo-2", name: "Itaú Unibanco", ticker: "ITUB4", category: "Renda Variável", amount: 300, avgPrice: 32.50, currentPrice: 35.80, variation: 10.15 },
                    { id: "demo-3", name: "FII Maxi Renda", ticker: "MXRF11", category: "Renda Variável", amount: 500, avgPrice: 10.20, currentPrice: 10.65, variation: 4.41 },
                    { id: "demo-4", name: "Vale S.A.", ticker: "VALE3", category: "Renda Variável", amount: 200, avgPrice: 65.00, currentPrice: 62.30, variation: -4.15 },
                    { id: "demo-5", name: "ETF S&P 500", ticker: "IVVB11", category: "Exterior", amount: 50, avgPrice: 280.00, currentPrice: 310.50, variation: 10.89 }
                  ];
                  onComplete(demoProfile, false, demoAssets);
                }}
                className="w-full border border-slate-200 hover:border-slate-300 text-slate-600 bg-slate-50 font-bold py-2 rounded-xl text-[11px] transition cursor-pointer"
              >
                Ignorar Cadastro (Entrar como Demo)
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="questions-card"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200 space-y-5"
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full">Passo 2 de 2</span>
                <h1 className="text-xl font-bold text-slate-900 mt-2.5 tracking-tight">Análise de Perfil de Investidor</h1>
                <p className="text-slate-500 text-xs mt-1">A IA usará esses dados para personalizar sua carteira teórica e discussões educacionais.</p>
              </div>

              <div className="space-y-3">
                {/* Question 1 */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">1. Qual seu nível de experiência com investimentos?</label>
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setExperience("iniciante")}
                      className={`text-left p-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                        experience === "iniciante"
                          ? "border-[#0F172A] bg-slate-50 text-slate-900 ring-1 ring-[#0F172A]/10"
                          : "border-slate-200 hover:border-slate-350 bg-slate-50/20 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      Iniciante <span className="block text-[10px] text-slate-400 font-normal mt-0.5">Estou começando agora e não conheço muito sobre taxas ou bolsas.</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExperience("intermediario")}
                      className={`text-left p-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                        experience === "intermediario"
                          ? "border-[#0F172A] bg-slate-50 text-slate-900 ring-1 ring-[#0F172A]/10"
                          : "border-slate-200 hover:border-slate-350 bg-slate-50/20 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      Intermediário <span className="block text-[10px] text-slate-400 font-normal mt-0.5">Sei o básico de Renda Fixa (CDB, Selic) e já fiz algumas aplicações.</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExperience("avancado")}
                      className={`text-left p-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                        experience === "avancado"
                          ? "border-[#0F172A] bg-slate-50 text-slate-900 ring-1 ring-[#0F172A]/10"
                          : "border-slate-200 hover:border-slate-350 bg-slate-50/20 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      Avançado <span className="block text-[10px] text-slate-400 font-normal mt-0.5">Conheço ações, fundos imobiliários, riscos e opero com independência.</span>
                    </button>
                  </div>
                </div>

                {/* Question 2 */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">2. Se seus investimentos caírem 15% em um mês, o que você faria?</label>
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setReaction("panic")}
                      className={`text-left p-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                        reaction === "panic"
                          ? "border-[#0F172A] bg-slate-50 text-slate-900 ring-1 ring-[#0F172A]/10"
                          : "border-slate-200 hover:border-slate-350 bg-slate-50/20 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      Ficaria assustado e resgataria <span className="block text-[10px] text-slate-400 font-normal mt-0.5">Não tolero perdas temporárias de curto prazo.</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReaction("wait")}
                      className={`text-left p-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                        reaction === "wait"
                          ? "border-[#0F172A] bg-slate-50 text-slate-900 ring-1 ring-[#0F172A]/10"
                          : "border-slate-200 hover:border-slate-350 bg-slate-50/20 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      Apenas manteria a calma e esperaria <span className="block text-[10px] text-slate-400 font-normal mt-0.5">Entendo que o mercado oscila e voltará a subir futuramente.</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReaction("buy_more")}
                      className={`text-left p-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                        reaction === "buy_more"
                          ? "border-[#0F172A] bg-slate-50 text-slate-900 ring-1 ring-[#0F172A]/10"
                          : "border-slate-200 hover:border-slate-350 bg-slate-50/20 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      Aproveitaria para investir mais dinheiro <span className="block text-[10px] text-slate-400 font-normal mt-0.5">Vejo quedas como excelentes promoções de ativos de qualidade.</span>
                    </button>
                  </div>
                </div>

                {/* Question 3 */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">3. Qual seu principal objetivo financeiro hoje?</label>
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setObjective("emergency")}
                      className={`text-left p-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                        objective === "emergency"
                          ? "border-[#0F172A] bg-slate-50 text-slate-900 ring-1 ring-[#0F172A]/10"
                          : "border-slate-200 hover:border-slate-350 bg-slate-50/20 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      Criar reserva de emergência física <span className="block text-[10px] text-slate-400 font-normal mt-0.5">Preciso de segurança extrema e resgatar a qualquer hora.</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setObjective("property")}
                      className={`text-left p-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                        objective === "property"
                          ? "border-[#0F172A] bg-slate-50 text-slate-900 ring-1 ring-[#0F172A]/10"
                          : "border-slate-200 hover:border-slate-350 bg-slate-50/20 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      Adquirir um patrimônio/bem a médio prazo <span className="block text-[10px] text-slate-400 font-normal mt-0.5">Ex: carro, viagem, intercâmbio, estudo pós-graduação.</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setObjective("retirement")}
                      className={`text-left p-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                        objective === "retirement"
                          ? "border-[#0F172A] bg-slate-50 text-slate-900 ring-1 ring-[#0F172A]/10"
                          : "border-slate-200 hover:border-slate-350 bg-slate-50/20 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      Independência financeira / Aposentadoria <span className="block text-[10px] text-slate-400 font-normal mt-0.5">Acumular renda passiva para o longo prazo (+10 anos).</span>
                    </button>
                  </div>
                </div>

                {/* Question 4 */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">4. Quais tipos de investimentos mais atraem você?</label>
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreferences("seguro")}
                      className={`text-left p-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                        preferences === "seguro"
                          ? "border-[#0F172A] bg-slate-50 text-slate-900 ring-1 ring-[#0F172A]/10"
                          : "border-slate-200 hover:border-slate-350 bg-slate-50/20 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      Títulos públicos e rendimentos estáveis <span className="block text-[10px] text-slate-400 font-normal mt-0.5">Prefiro previsibilidade e estabilidade, mesmo com retornos menores.</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreferences("dividendos")}
                      className={`text-left p-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                        preferences === "dividendos"
                          ? "border-[#0F172A] bg-slate-50 text-slate-900 ring-1 ring-[#0F172A]/10"
                          : "border-slate-200 hover:border-slate-350 bg-slate-50/20 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      Bons pagadores de dividendos (Ações/FIIs) <span className="block text-[10px] text-slate-400 font-normal mt-0.5">Foco na geração de renda passiva constante.</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreferences("crescimento")}
                      className={`text-left p-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                        preferences === "crescimento"
                          ? "border-[#0F172A] bg-slate-50 text-slate-900 ring-1 ring-[#0F172A]/10"
                          : "border-slate-200 hover:border-slate-350 bg-slate-50/20 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      Ativos de alto crescimento tecnológico/cripto <span className="block text-[10px] text-slate-400 font-normal mt-0.5">Busco escalonamento e altíssima valorização.</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep("auth")}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl text-xs transition cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={handleQuestionnaireSubmit}
                  className="flex-1 bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                >
                  Concluir Perfil
                  <Sparkles className="h-4 w-4 text-indigo-400 animate-pulse" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer disclaimer */}
      <footer className="p-6 text-center text-[10px] text-slate-400 max-w-lg mx-auto leading-relaxed">
        <p className="flex items-center justify-center gap-1.5 font-medium text-slate-500 mb-1">
          <Shield className="h-3 w-3" />
          Aviso Importante CVM
        </p>
        A Fiancia é uma ferramenta puramente acadêmica voltada à educação financeira. As simulações, taxas e insights automáticos gerados por IA possuem funções estritamente educacionais e teóricas, não devendo ser confundidos com conselho oficial de investimentos e nem constituindo recomendação de valores mobiliários regulados.
      </footer>
    </div>
  );
}