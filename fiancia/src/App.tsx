import React, { useState, useEffect } from "react";
import { UserProfile, Asset, MarketIndicators } from "./types";
import Onboarding from "./components/Onboarding";
import Dashboard from "./components/Dashboard";
import Investments from "./components/Investments";
import HubIA from "./components/HubIA";
import Settings from "./components/Settings";
import { 
  Compass, LayoutDashboard, Layers, Sparkles, Settings as SettingsIcon, 
  User, ShieldAlert, CheckCircle, Flame, AlertCircle, RefreshCw, Volume2, VolumeX 
} from "lucide-react";

const LOCAL_STORAGE_PROFILE_KEY = "bussola_profile";
const LOCAL_STORAGE_ASSETS_KEY = "bussola_assets";

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [indicators, setIndicators] = useState<MarketIndicators | null>(null);
  const [activeTab, setActiveTab] = useState<"dashboard" | "investimentos" | "hub-ia" | "configuracoes">("dashboard");
  const [indicatorsLoading, setIndicatorsLoading] = useState(false);
  const [isRetakingTest, setIsRetakingTest] = useState(false);
  const [isReadingScreen, setIsReadingScreen] = useState(false);

  const toggleScreenReader = () => {
    if (!('speechSynthesis' in window)) {
      alert('Seu navegador não suporta leitura em voz alta.');
      return;
    }

    if (isReadingScreen) {
      window.speechSynthesis.cancel();
      setIsReadingScreen(false);
    } else {
      const texts: string[] = [];
      const nodes = document.querySelectorAll('h1, h2, h3, p, span, button, th, td, label');
      nodes.forEach(n => {
        const text = n.textContent?.trim();
        // A very basic extraction for screen reader
        if (text && text.length > 2 && text.length < 500) {
          texts.push(text);
        }
      });
      // De-duplicate close elements roughly
      const uniqueTexts = Array.from(new Set(texts)).join('. ');
      
      const msg = new SpeechSynthesisUtterance(uniqueTexts);
      msg.lang = 'pt-BR';
      msg.onend = () => setIsReadingScreen(false);
      window.speechSynthesis.speak(msg);
      setIsReadingScreen(true);
    }
  };

  // Load state from local storage on mount
  useEffect(() => {
    const rawProfile = localStorage.getItem(LOCAL_STORAGE_PROFILE_KEY);
    const rawAssets = localStorage.getItem(LOCAL_STORAGE_ASSETS_KEY);

    if (rawProfile) {
      try {
        const parsed = JSON.parse(rawProfile);
        setProfile(parsed);
      } catch (e) {
        console.warn("Erro ao carregar perfil do localStorage:", e);
      }
    }

    if (rawAssets) {
      try {
        setAssets(JSON.parse(rawAssets));
      } catch (e) {
        console.warn("Erro ao carregar ativos do localStorage:", e);
      }
    } else {
      setAssets([]); // Zeroed by default per user request
    }

    // Load market indicators
    fetchIndicators();
  }, []);

  const fetchIndicators = async (force = false) => {
    setIndicatorsLoading(true);
    try {
      const response = await fetch(`/api/market-indicators${force ? "?force=true" : ""}`);
      if (response.ok) {
        const data = await response.json();
        setIndicators(data);
      }
    } catch (e) {
      console.warn("Falha ao recuperar indicadores:", e);
    } finally {
      setIndicatorsLoading(false);
    }
  };

  const handleOnboardingComplete = (newProfile: UserProfile, isNewUser: boolean, demoAssets?: Asset[]) => {
    setProfile(newProfile);
    localStorage.setItem(LOCAL_STORAGE_PROFILE_KEY, JSON.stringify(newProfile));
    
    if (demoAssets) {
      setAssets(demoAssets);
      localStorage.setItem(LOCAL_STORAGE_ASSETS_KEY, JSON.stringify(demoAssets));
      setActiveTab("dashboard");
    } else if (isNewUser) {
      setAssets([]);
      localStorage.setItem(LOCAL_STORAGE_ASSETS_KEY, JSON.stringify([]));
      // Route them to investments so they are prompted to add them, or keep them on dashboard with empty view
      setActiveTab("dashboard");
    } else {
      setActiveTab("dashboard");
    }
  };

  const handleAddAsset = (newAsset: Omit<Asset, "id">) => {
    const assetWithId: Asset = {
      ...newAsset,
      id: `ast-${Date.now()}`
    };
    const updated = [...assets, assetWithId];
    setAssets(updated);
    localStorage.setItem(LOCAL_STORAGE_ASSETS_KEY, JSON.stringify(updated));
  };

  const handleRemoveAsset = (id: string) => {
    const updated = assets.filter((a) => a.id !== id);
    setAssets(updated);
    localStorage.setItem(LOCAL_STORAGE_ASSETS_KEY, JSON.stringify(updated));
  };

  const handleUpdateName = (newName: string) => {
    if (!profile) return;
    const updated = { ...profile, name: newName };
    setProfile(updated);
    localStorage.setItem(LOCAL_STORAGE_PROFILE_KEY, JSON.stringify(updated));
  };

  const handleUpdateProfile = (newRisk: "conservador" | "moderado" | "arrojado") => {
    if (!profile) return;
    const updated = { ...profile, riskProfile: newRisk };
    setProfile(updated);
    localStorage.setItem(LOCAL_STORAGE_PROFILE_KEY, JSON.stringify(updated));
  };

  const handleResetSession = () => {
    if (confirm("Deseja apagar sua sessão? Seus ativos e respostas voltarão ao padrão.")) {
      setProfile(null);
      localStorage.removeItem(LOCAL_STORAGE_PROFILE_KEY);
      localStorage.removeItem(LOCAL_STORAGE_ASSETS_KEY);
      // Let mount handle default assets again
    }
  };

  // Switch pages based on active tab state
  const renderTabContent = () => {
    if (!profile) return null;

    switch (activeTab) {
      case "dashboard":
        return <Dashboard profile={profile} indicators={indicators} assets={assets} onNavigate={setActiveTab} />;
      case "investimentos":
        return (
          <Investments
            profile={profile}
            assets={assets}
            onAddAsset={handleAddAsset}
            onRemoveAsset={handleRemoveAsset}
          />
        );
      case "hub-ia":
        return (
          <HubIA
            profile={profile}
            indicators={indicators}
            onRefreshIndicators={() => fetchIndicators(true)}
            isLoadingIndicators={indicatorsLoading}
          />
        );
      case "configuracoes":
        return (
          <Settings 
            profile={profile} 
            assets={assets} 
            onReset={handleResetSession}
            onUpdateName={handleUpdateName}
            onUpdateProfile={handleUpdateProfile}
            onRetakeTest={() => setIsRetakingTest(true)}
          />
        );
      default:
        return <Dashboard profile={profile} indicators={indicators} assets={assets} onNavigate={setActiveTab} />;
    }
  };

  // If user is not logged in / didn't fill risk data, force onboarding screens
  if (!profile || isRetakingTest) {
    return (
      <Onboarding 
        onComplete={(newProfile, isNew, demoAssets) => {
          handleOnboardingComplete(newProfile, isNew, demoAssets);
          setIsRetakingTest(false);
          if (isRetakingTest) {
            setActiveTab("configuracoes");
          }
        }} 
        skipAuth={isRetakingTest}
        defaultName={profile?.name}
        defaultEmail={profile?.email}
      />
    );
  }

  // Choose style variables based on profile
  const riskLabel = profile.riskProfile || "moderado";
  const riskThemes = {
    conservador: { badge: "bg-emerald-100 text-emerald-800 border-emerald-200" },
    moderado: { badge: "bg-amber-100 text-amber-800 border-amber-200" },
    arrojado: { badge: "bg-indigo-100 text-indigo-800 border-indigo-200" }
  };
  const activeRiskTheme = riskThemes[riskLabel] || riskThemes.moderado;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col md:flex-row font-sans text-slate-800" id="applet-container">
      {/* Sidebar - Desktop Only */}
      <aside className="hidden md:flex w-20 bg-[#0F172A] flex-col items-center py-6 justify-between shrink-0">
        <div className="flex flex-col items-center gap-8 w-full">
          {/* Logo brand icon */}
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center cursor-pointer shadow-md shadow-indigo-600/30 transition hover:bg-indigo-500" onClick={() => setActiveTab("dashboard")}>
            <Compass className="h-5.5 w-5.5 text-white" />
          </div>
          
          {/* Nav Items */}
          <nav className="flex flex-col gap-4">
            <button
              onClick={() => setActiveTab("dashboard")}
              title="Painel de Controle"
              aria-label="Painel de Controle"
              className={`p-3 rounded-xl transition duration-200 relative group cursor-pointer flex items-center justify-center ${
                activeTab === "dashboard"
                  ? "bg-slate-800 text-white shadow-sm ring-1 ring-slate-700"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/80"
              }`}
            >
              <LayoutDashboard aria-hidden="true" className="h-5 w-5" />
              <span aria-hidden="true" className="absolute left-16 top-3 bg-slate-900 text-white text-[10px] uppercase font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none z-50 shadow-md">
                Painel
              </span>
            </button>
            
            <button
              onClick={() => setActiveTab("investimentos")}
              title="Carteira Teórica"
              aria-label="Carteira Teórica"
              className={`p-3 rounded-xl transition duration-200 relative group cursor-pointer flex items-center justify-center ${
                activeTab === "investimentos"
                  ? "bg-slate-800 text-white shadow-sm ring-1 ring-slate-700"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/80"
              }`}
            >
              <Layers aria-hidden="true" className="h-5 w-5" />
              <span aria-hidden="true" className="absolute left-16 top-3 bg-slate-900 text-white text-[10px] uppercase font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none z-50 shadow-md">
                Carteira
              </span>
            </button>
            
            <button
              onClick={() => setActiveTab("hub-ia")}
              title="Co-piloto IA Estrela"
              aria-label="Co-piloto IA Estrela"
              className={`p-3 rounded-xl transition duration-200 relative group cursor-pointer flex items-center justify-center ${
                activeTab === "hub-ia"
                  ? "bg-indigo-900/50 text-indigo-300 ring-1 ring-indigo-700/50"
                  : "text-slate-400 hover:text-indigo-200 hover:bg-indigo-900/30"
              }`}
            >
              <Sparkles aria-hidden="true" className="h-5 w-5 text-indigo-400 animate-pulse" />
              <span aria-hidden="true" className="absolute left-16 top-3 bg-slate-900 text-white text-[10px] uppercase font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none z-50 shadow-md">
                Hub IA Co-Piloto
              </span>
            </button>
            
            <button
              onClick={() => setActiveTab("configuracoes")}
              title="Compliance & Preferências"
              aria-label="Compliance & Preferências"
              className={`p-3 rounded-xl transition duration-200 relative group cursor-pointer flex items-center justify-center ${
                activeTab === "configuracoes"
                  ? "bg-slate-800 text-white shadow-sm ring-1 ring-slate-700"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/80"
              }`}
            >
              <SettingsIcon aria-hidden="true" className="h-5 w-5" />
              <span aria-hidden="true" className="absolute left-16 top-3 bg-slate-900 text-white text-[10px] uppercase font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none z-50 shadow-md">
                Ajustes & Compliance
              </span>
            </button>
          </nav>
        </div>

        {/* Bottom Profile initial avatar */}
        <div 
          onClick={() => setActiveTab("configuracoes")} 
          className="w-10 h-10 rounded-full bg-slate-800 text-slate-200 flex items-center justify-center font-bold text-xs border border-slate-700/60 cursor-pointer hover:bg-slate-755 hover:text-white transition shadow-inner"
          title="Ver Ajustes de Usuário"
        >
          {profile.name.substring(0, 1).toUpperCase()}
        </div>
      </aside>

      {/* Main Content Pane */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Main Header / Screen Info in compact h-16 format */}
        <header className="h-16 border-b border-slate-200 bg-white flex items-center px-4 md:px-8 justify-between sticky top-0 z-40">
          <div className="flex items-center justify-between min-w-0 flex-1">
            <h1 className="text-base font-bold text-[#0F172A] flex items-center gap-2 select-none shrink-0 mr-6">
              Fiancia <span className="text-[10px] font-mono font-normal text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">beta v1.0</span>
            </h1>

            {/* Quick Market Indicators Ticker */}
            {indicators && (
              <div className="hidden lg:flex flex-1 items-center gap-4 text-[10px] font-mono tracking-tighter text-slate-500 overflow-hidden min-w-0 mr-4 whitespace-nowrap">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-400">IBOVESPA</span>
                  <span className="text-[#0F172A]">{indicators.ibovespa}</span>
                </div>
                <div className="w-1 h-1 rounded-full bg-slate-200" />
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-400">SELIC</span>
                  <span className="text-[#0F172A]">{indicators.selic}</span>
                </div>
                <div className="w-1 h-1 rounded-full bg-slate-200" />
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-400">CDI</span>
                  <span className="text-[#0F172A]">{indicators.cdi}</span>
                </div>
                <div className="w-1 h-1 rounded-full bg-slate-200" />
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-400">IPCA</span>
                  <span className="text-[#0F172A]">{indicators.ipca}</span>
                </div>
                <div className="w-1 h-1 rounded-full bg-slate-200" />
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-400">DÓLAR</span>
                  <span className="text-[#0F172A]">{indicators.dolar}</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions & Profile Pills on right side */}
          <div className="flex items-center gap-4 shrink-0 border-l border-slate-100 pl-4">
            <div className="hidden sm:flex flex-col items-end mr-1">
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Patrimônio</span>
              <span className="text-sm font-bold text-slate-800 tracking-tight">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                  assets.reduce((acc, curr) => acc + (curr.amount * curr.currentPrice), 0)
                )}
              </span>
            </div>
            
            <div className={`hidden sm:inline-flex items-center gap-1 px-3 py-1.5 text-[9px] font-bold uppercase rounded-md border shadow-sm ${activeRiskTheme.badge}`}>
              perfil {riskLabel}
            </div>
            
            <button
              onClick={() => setActiveTab("investimentos")}
              className="px-3.5 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold rounded-md shadow-sm transition whitespace-nowrap"
            >
              Novo Aporte
            </button>
          </div>
        </header>

        {/* Mobile top navigation header since desktop sidebar is hidden */}
        <div className="md:hidden bg-white border-b border-slate-250 sticky top-16 z-30">
          <div className="flex justify-around items-center h-12 px-2">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`p-2 flex flex-col items-center gap-0.5 font-bold text-[9px] ${
                activeTab === "dashboard" ? "text-indigo-600" : "text-slate-400"
              }`}
            >
              <LayoutDashboard className="h-4.5 w-4.5" />
              Painel
            </button>
            <button
              onClick={() => setActiveTab("investimentos")}
              className={`p-2 flex flex-col items-center gap-0.5 font-bold text-[9px] ${
                activeTab === "investimentos" ? "text-indigo-600" : "text-slate-400"
              }`}
            >
              <Layers className="h-4.5 w-4.5" />
              Carteira
            </button>
            <button
              onClick={() => setActiveTab("hub-ia")}
              className={`p-2 flex flex-col items-center gap-0.5 font-bold text-[9px] ${
                activeTab === "hub-ia" ? "text-indigo-600" : "text-slate-400"
              }`}
            >
              <Sparkles className="h-4.5 w-4.5 text-indigo-500 animate-pulse" />
              Hub IA
            </button>
            <button
              onClick={() => setActiveTab("configuracoes")}
              className={`p-2 flex flex-col items-center gap-0.5 font-bold text-[9px] ${
                activeTab === "configuracoes" ? "text-indigo-600" : "text-slate-400"
              }`}
            >
              <SettingsIcon className="h-4.5 w-4.5" />
              Ajustes
            </button>
          </div>
        </div>

        {/* Dense Content Render Stage */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6">
          {renderTabContent()}
        </main>

        {/* High Density compliance footer */}
        <footer className="h-10 bg-slate-100 border-t border-slate-200 flex flex-col sm:flex-row items-center px-4 md:px-8 justify-between text-[9px] text-slate-400 font-medium shrink-0 py-2 sm:py-0 text-center sm:text-left gap-1">
          <p>Fiancia - Projeto Educacional SI | Uniube 2026</p>
          <span className="uppercase tracking-tight text-slate-500 font-bold select-none text-[8.5px]">
            ⚠️ Conteúdo educacional estritamente pedagógico e não recomendatório (CVM).
          </span>
        </footer>
      </div>

      {/* Floating Action Button for TTS (Read Aloud Narrator) */}
      <button
        onClick={toggleScreenReader}
        title={isReadingScreen ? "Parar Leitura em Voz Alta" : "Ouvir Tela (Narração em Voz Alta)"}
        aria-label={isReadingScreen ? "Parar Leitura em Voz Alta" : "Ouvir Conteúdo da Tela"}
        className={`fixed bottom-20 md:bottom-8 right-6 z-50 p-3.5 rounded-full shadow-2xl transition-all outline-none ${
          isReadingScreen 
            ? "bg-rose-600 text-white animate-pulse ring-4 ring-rose-200" 
            : "bg-indigo-600 hover:bg-indigo-700 text-white hover:scale-105"
        }`}
      >
        {isReadingScreen ? <VolumeX className="h-6 w-6" aria-hidden="true" /> : <Volume2 className="h-6 w-6" aria-hidden="true" />}
      </button>

    </div>
  );
}
