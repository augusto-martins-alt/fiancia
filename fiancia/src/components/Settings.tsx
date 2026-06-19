import React from "react";
import { UserProfile, Asset } from "../types";
import { 
  User, ShieldAlert, FileText, Download, LogOut, 
  RefreshCw, CheckCircle, ExternalLink, HelpCircle 
} from "lucide-react";

interface SettingsProps {
  profile: UserProfile;
  assets: Asset[];
  onReset: () => void;
  onUpdateName: (newName: string) => void;
  onUpdateProfile: (newProfile: "conservador" | "moderado" | "arrojado") => void;
  onRetakeTest?: () => void;
}

export default function Settings({ profile, assets, onReset, onUpdateName, onUpdateProfile, onRetakeTest }: SettingsProps) {
  const [editNameIndicator, setEditNameIndicator] = React.useState(false);
  const [tempName, setTempName] = React.useState(profile.name);
  
  const [darkMode, setDarkMode] = React.useState(() => document.documentElement.classList.contains('a11y-dark-mode'));
  const [highContrast, setHighContrast] = React.useState(() => document.documentElement.classList.contains('a11y-high-contrast'));
  const [largeFont, setLargeFont] = React.useState(() => document.documentElement.classList.contains('a11y-large-font'));
  const [reduceMotion, setReduceMotion] = React.useState(() => document.documentElement.classList.contains('reduce-motion'));
  const [screenReader, setScreenReader] = React.useState(() => document.documentElement.classList.contains('a11y-screen-reader'));

  React.useEffect(() => {
    document.documentElement.classList.toggle('a11y-dark-mode', darkMode);
  }, [darkMode]);

  React.useEffect(() => {
    document.documentElement.classList.toggle('a11y-high-contrast', highContrast);
  }, [highContrast]);

  React.useEffect(() => {
    document.documentElement.classList.toggle('a11y-large-font', largeFont);
  }, [largeFont]);

  React.useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduceMotion);
  }, [reduceMotion]);

  React.useEffect(() => {
    document.documentElement.classList.toggle('a11y-screen-reader', screenReader);
    if (screenReader) {
      if ('speechSynthesis' in window) {
        const msg = new SpeechSynthesisUtterance("Opção de acessibilidade para pessoas cegas ativada. Leitura em áudio ativada.");
        msg.lang = 'pt-BR';
        window.speechSynthesis.speak(msg);
      }
    } else {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }, [screenReader]);

  const handleExportData = () => {
    // Generate text/csv data in browser for download
    const title = "BÚSSOLA - CONFIGURAÇÃO E DESEMPENHO ACADÊMICO\n";
    const userLine = `Estudante: ${profile.name} (${profile.email})\nPerfil Financeiro Traçado: ${profile.riskProfile?.toUpperCase()}\n`;
    
    let assetLines = "Ativos em Carteira Teórica:\nTicker;Nome;Categoria;Qtd;Preço Médio\n";
    assets.forEach(a => {
      assetLines += `${a.ticker};${a.name};${a.category};${a.amount};R$ ${a.avgPrice}\n`;
    });

    const disclaimer = "\nIsenção de responsabilidade: Este material é estritamente pedagógico e não recomendatório. Gerado em conformidade com as boas práticas da CVM.";
    
    const element = document.createElement("a");
    const file = new Blob([title + userLine + assetLines + disclaimer], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `relatorio-bussola-${profile.name.replace(/\s+/g, '-').toLowerCase()}.csv`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="space-y-6 animate-fade-in" id="settings-view">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Preferências & Compliance</h1>
        <p className="text-xs text-slate-500 font-medium font-sans">Ajuste seu perfil, gerencie credenciais e confira obrigações para a feira acadêmica.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* User Card & Profile Tuning (7 cols on Desktop) */}
        <div className="lg:col-span-7 bg-white p-5 md:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center gap-4 py-3">
            <div className="bg-slate-100 h-10 w-10 rounded-full flex items-center justify-center text-slate-700 font-bold">
              <User className="h-5 w-5" />
            </div>
            <div className="flex-1">
              {editNameIndicator ? (
                <div className="flex items-center gap-2">
                  <input 
                    type="text" 
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    className="text-sm font-bold text-slate-900 border border-slate-300 rounded px-2 py-1 outline-none ring-1 ring-transparent focus:ring-indigo-500 w-full max-w-[200px]"
                    autoFocus
                  />
                  <button 
                    onClick={() => {
                      onUpdateName(tempName);
                      setEditNameIndicator(false);
                    }}
                    className="text-xs bg-indigo-600 text-white px-3 py-1 rounded cursor-pointer"
                  >
                    Salvar
                  </button>
                </div>
              ) : (
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 cursor-pointer group" onClick={() => setEditNameIndicator(true)}>
                  {profile.name} <span className="text-[10px] text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity">Editar</span>
                </h3>
              )}
              <p className="text-[10px] text-slate-400 font-mono">{profile.email}</p>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="flex justify-between items-center mb-1">
              <h4 className="text-xs font-bold text-slate-800">Alterar Perfil de Risco Manualmente</h4>
              {onRetakeTest && (
                <button 
                  onClick={onRetakeTest}
                  className="text-[10px] text-indigo-600 font-bold flex items-center gap-1 hover:text-indigo-500 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  Refazer Teste
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {(["conservador", "moderado", "arrojado"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => onUpdateProfile(r)}
                  className={`p-2.5 rounded-xl border text-xs font-bold capitalize text-center transition cursor-pointer ${
                    profile.riskProfile === r
                      ? "bg-[#0F172A] border-[#0F172A] text-white shadow-sm"
                      : "border-slate-200 hover:bg-slate-50 text-slate-600 animate-none"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Acessibilidade */}
          <div className="space-y-4 pt-5 border-t border-slate-100">
            <h4 className="text-xs font-bold text-slate-800">Opções de Acessibilidade</h4>
            
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-3 border border-slate-200 rounded-xl bg-slate-50">
                <div>
                  <div className="text-xs font-bold text-slate-900">Modo Escuro</div>
                  <div className="text-[10px] text-slate-500">Tema noturno para leitura</div>
                </div>
                <button 
                  onClick={() => setDarkMode(!darkMode)}
                  className={`w-10 h-6 rounded-full relative cursor-pointer px-1 transition-colors ${darkMode ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${darkMode ? 'translate-x-4' : 'translate-x-0'}`}></div>
                </button>
              </div>

              <div className="flex items-center justify-between p-3 border border-slate-200 rounded-xl bg-slate-50">
                <div>
                  <div className="text-xs font-bold text-slate-900">Alto Contraste</div>
                  <div className="text-[10px] text-slate-500">Melhorar a legibilidade</div>
                </div>
                <button 
                  onClick={() => setHighContrast(!highContrast)}
                  className={`w-10 h-6 rounded-full relative cursor-pointer px-1 transition-colors ${highContrast ? 'bg-[#0F172A]' : 'bg-slate-300'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${highContrast ? 'translate-x-4' : 'translate-x-0'}`}></div>
                </button>
              </div>

              <div className="flex items-center justify-between p-3 border border-slate-200 rounded-xl bg-slate-50">
                <div>
                  <div className="text-xs font-bold text-slate-900">Fonte Maior</div>
                  <div className="text-[10px] text-slate-500">Aumentar textos do sistema</div>
                </div>
                <button 
                  onClick={() => setLargeFont(!largeFont)}
                  className={`w-10 h-6 rounded-full relative cursor-pointer px-1 transition-colors ${largeFont ? 'bg-amber-500' : 'bg-slate-300'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${largeFont ? 'translate-x-4' : 'translate-x-0'}`}></div>
                </button>
              </div>

              <div className="flex items-center justify-between p-3 border border-slate-200 rounded-xl bg-slate-50">
                <div>
                  <div className="text-xs font-bold text-slate-900">Reduzir Animações</div>
                  <div className="text-[10px] text-slate-500">Desativar transições suaves</div>
                </div>
                <button 
                  onClick={() => setReduceMotion(!reduceMotion)}
                  className={`w-10 h-6 rounded-full relative cursor-pointer px-1 transition-colors ${reduceMotion ? 'bg-emerald-500' : 'bg-slate-300'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${reduceMotion ? 'translate-x-4' : 'translate-x-0'}`}></div>
                </button>
              </div>

              <div className="flex items-center justify-between p-3 border border-slate-200 rounded-xl bg-slate-50">
                <div>
                  <div className="text-xs font-bold text-slate-900">Leitor de Tela Nativo</div>
                  <div className="text-[10px] text-slate-500">Acessibilidade de áudio TTS</div>
                </div>
                <button 
                  onClick={() => setScreenReader(!screenReader)}
                  className={`w-10 h-6 rounded-full relative cursor-pointer px-1 transition-colors ${screenReader ? 'bg-blue-600' : 'bg-slate-300'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${screenReader ? 'translate-x-4' : 'translate-x-0'}`}></div>
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-5 border-t border-slate-100 flex flex-col md:flex-row gap-3 justify-between items-center bg-slate-50/50 p-4 rounded-xl border border-slate-150">
            <div>
              <h4 className="text-xs font-bold text-slate-805">Exportar Desempenho</h4>
              <p className="text-[10px] text-slate-520">Gere um arquivo CSV formatado com seus ativos simulados desta sessão.</p>
            </div>
            <button
              onClick={handleExportData}
              className="bg-[#0F172A] hover:bg-[#1E293B] whitespace-nowrap text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar CSV
            </button>
          </div>
        </div>

        {/* Info & Compliance Links sidebar (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Status sandbox card */}
          <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-3">
            <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-450">Status do Motor de IA</h3>
            <div className="flex items-center gap-2 text-xs text-emerald-805 bg-emerald-50 border border-emerald-100 p-2 rounded-xl font-semibold">
              <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Chave de API Vinculada Automática</span>
            </div>
            <p className="text-slate-500 text-[11px] leading-relaxed font-medium">
              Diferente de modelos locais, a Fiancia utiliza processamento em **Nuvem no Cloud Run** e proxy seguro de rotas. A chave do Gemini está protegida de exposição direta no browser.
            </p>
          </div>

          {/* Institutional Compliance Links */}
          <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-3 shadow-sm">
            <h3 className="font-bold text-slate-905 text-xs flex items-center gap-2 uppercase tracking-wider text-slate-450">
              <ShieldAlert className="h-4 w-4 text-slate-400" />
              Institucional & Educação
            </h3>
            
            <p className="text-slate-500 text-[11px] leading-relaxed">
              Acesso fácil a portais oficiais para conformidade e estudos regulamentares de investidores no Brasil:
            </p>

            <div className="space-y-2">
              <a 
                href="https://www.gov.br/cvm/pt-br" 
                target="_blank" 
                rel="noreferrer"
                className="text-[11px] text-slate-700 hover:text-indigo-600 font-semibold flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-slate-100/30 transition border border-slate-202"
              >
                <span>Comissão de Valores Mobiliários (CVM)</span>
                <ExternalLink className="h-3 w-3 text-slate-450" />
              </a>

              <a 
                href="https://www.bcb.gov.br/" 
                target="_blank" 
                rel="noreferrer"
                className="text-[11px] text-slate-700 hover:text-indigo-600 font-semibold flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-slate-100/30 transition border border-slate-202"
              >
                <span>Banco Central do Brasil (BCB)</span>
                <ExternalLink className="h-3 w-3 text-slate-450" />
              </a>

              <a 
                href="https://www.tesourodireto.com.br/" 
                target="_blank" 
                rel="noreferrer"
                className="text-[11px] text-slate-700 hover:text-indigo-600 font-semibold flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-slate-100/30 transition border border-slate-202"
              >
                <span>Tesouro Direto Educação</span>
                <ExternalLink className="h-3 w-3 text-slate-450" />
              </a>
            </div>
          </div>

          {/* Logout button cardboard */}
          <div className="border border-red-200 p-5 rounded-2xl bg-red-50/20 space-y-2.5">
            <h4 className="text-xs font-bold text-red-800 uppercase tracking-wider">Conta e Dados</h4>
            <p className="text-[10px] text-slate-500 font-medium">
              Caso deseje entrar com outra conta ou zerar seus dados locais armazenados, você pode sair da conta.
            </p>
            <button
              onClick={onReset}
              className="text-xs font-bold flex items-center gap-2 text-red-600 hover:text-red-700 hover:bg-red-50 border border-red-200 bg-white px-3.5 py-2 rounded-xl transition cursor-pointer shadow-sm"
            >
              <LogOut className="h-4 w-4" />
              Sair da Conta (Apagar Dados)
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
