export interface UserProfile {
  name: string;
  email: string;
  riskProfile: "conservador" | "moderado" | "arrojado" | null;
  onboardingAnswers: {
    experience: string;
    reaction: string;
    objective: string;
    preferences: string; // new field for investment preferences
  };
}

export interface Asset {
  id: string;
  name: string;
  ticker: string;
  category: "Renda Fixa" | "Renda Variável" | "Imóveis" | "Moedas" | string;
  amount: number;
  avgPrice: number;
  currentPrice: number;
  variation: number;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: string;
  sources?: Array<{
    title: string;
    uri: string;
  }>;
}

export interface MarketIndicators {
  selic: string;
  cdi: string;
  ipca: string;
  dolar: string;
  petroleo: string;
  ibovespa?: string;
  updatedAt: string;
}
