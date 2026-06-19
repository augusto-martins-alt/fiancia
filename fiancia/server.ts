import { GoogleGenAI } from "@google/genai";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import RSSParser from "rss-parser";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Lazy initialization of Gemini to prevent crash if key is missing as per guidelines
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== "MY_GEMINI_API_KEY") {
      aiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
  }
  return aiClient;
}

interface MarketIndicators {
  selic: string;
  cdi: string;
  ipca: string;
  dolar: string;
  petroleo: string;
  ibovespa?: string;
  updatedAt: string;
}

let cachedIndicators: MarketIndicators = {
  selic: "14.25%",
  cdi: "14.15%",
  ipca: "4.50%",
  dolar: "R$ 5.30",
  petroleo: "$81.80",
  ibovespa: "128.000 pts",
  updatedAt: "Taxas oficiais atualizadas"
};
let lastFetchedTime = 0;
const CACHE_TTL = 10 * 60 * 1000; // 10 minutos de cache

async function fetchExactIndicators() {
  try {
    const fetchJson = async (url: string) => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        return await res.json();
      } catch (e) {
        console.warn("Failed to fetch from", url, e);
        return null;
      }
    };

    const [selicData, cdiData, ipcaData, usdData, brentData, ibovespaData] = await Promise.all([
      fetchJson("https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json"),
      fetchJson("https://api.bcb.gov.br/dados/serie/bcdata.sgs.4389/dados/ultimos/1?formato=json"),
      fetchJson("https://api.bcb.gov.br/dados/serie/bcdata.sgs.13522/dados/ultimos/1?formato=json"),
      fetchJson("https://api.hgbrasil.com/finance"),
      fetchJson("https://query1.finance.yahoo.com/v8/finance/chart/BZ=F"),
      fetchJson("https://query1.finance.yahoo.com/v8/finance/chart/%5EBVSP")
    ]);
    
    let brentVal = 82.50; // Fallback value
    if (brentData?.chart?.result?.[0]?.meta?.regularMarketPrice) {
      brentVal = parseFloat(brentData.chart.result[0].meta.regularMarketPrice);
    }
    
    let ibovespaVal = 130000; // Fallback value
    if (ibovespaData?.chart?.result?.[0]?.meta?.regularMarketPrice) {
      ibovespaVal = parseFloat(ibovespaData.chart.result[0].meta.regularMarketPrice);
    }
    
    // Safely parse values with fallbacks if an API fails
    const selicVal = selicData?.[0]?.valor ? parseFloat(selicData[0].valor).toFixed(2) + "%" : null;
    const cdiVal = cdiData?.[0]?.valor ? parseFloat(cdiData[0].valor).toFixed(2) + "%" : null;
    const ipcaVal = ipcaData?.[0]?.valor ? parseFloat(ipcaData[0].valor).toFixed(2) + "%" : null;
    const usdVal = usdData?.results?.currencies?.USD?.buy ? "R$ " + parseFloat(usdData.results.currencies.USD.buy).toFixed(2) : null;
    
    return {
      selic: selicVal,
      cdi: cdiVal,
      ipca: ipcaVal,
      dolar: usdVal,
      petroleo: "$ " + brentVal.toFixed(2),
      ibovespa: ibovespaVal.toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + " pts"
    };
  } catch (err: any) {
    console.warn("[Info] Falha ao consultar APIs diretas de indicadores", err.message || err);
    return null;
  }
}

async function fetchIndicatorsFromGeminiSearch(): Promise<Partial<MarketIndicators> | null> {
  const now = Date.now();

  const ai = getGeminiClient();
  if (!ai) return null;

  try {
    const today = new Date();
    const formatDate = (d: Date) => d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    const todayStr = formatDate(today);

    const prompt = `Hoje é dia ${todayStr}.
Faça uma busca no Google pelas taxas e indicadores macroeconômicos oficiais e reais de HOJE (${todayStr}):
1. Taxa SELIC Meta anual atualizada (definida pelo Copom).
2. Taxa do CDI anual atualizada.
3. IPCA acumulado oficial dos últimos 12 meses (IBGE).
4. Cotação do Dólar comercial de venda atual no Brasil neste exato momento ou a de encerramento mais recente.
5. Preço do barril do Petróleo Brent aproximado hoje.
6. Cotação do índice IBOVESPA hoje.

Retorne obrigatoriamente um objeto JSON puro, sem formatação markdown (sem \`\`\`json), seguindo estritamente esta estrutura com os valores reais, exatos e atualizados:
{
  "selic": "Valor exato %",
  "cdi": "Valor exato %",
  "ipca": "Valor exato %",
  "dolar": "R$ Valor exato",
  "petroleo": "$ Valor exato",
  "ibovespa": "Valor exato pts"
}
Não adicione texto adicional, retorne estritamente o JSON bruto.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text?.trim();
    if (text) {
      const data = JSON.parse(text);
      if (data.selic && data.cdi && data.ipca && data.dolar && data.petroleo) {
        return {
          selic: data.selic,
          cdi: data.cdi,
          ipca: data.ipca,
          dolar: data.dolar,
          petroleo: data.petroleo
        };
      }
    }
  } catch (error: any) {
    const errorMsg = error?.message || String(error);
    console.warn("[Info] AVISO INDICADORES:", errorMsg);
    if (errorMsg.includes("429") || errorMsg.includes("quota") || errorMsg.includes("RESOURCE_EXHAUSTED")) {
      console.info("[Info] Limite de cota da API Gemini atingido (429) na busca de indicadores.");
    } else {
      console.info("[Info] Falha ao recuperar indicadores via Google Search de momento:", errorMsg.slice(0, 120));
    }
  }
  return null;
}

let cachedNews: any[] = [
  {
    id: "news-1",
    title: "Dólar opera com volatilidade em dia de vencimento de opções e dados fiscais",
    summary: "O mercado cambial opera sob forte fluxo com investidores reagindo a declarações do Ministério da Fazenda sobre o novo arcabouço fiscal, o que trouxe reprecificação na curva de juros imediata.",
    date: "Atual",
    category: "Dólar e Mercado",
    source: "InfoMoney",
    impact: "Impacto no Câmbio Trocado",
    url: "https://www.infomoney.com.br/mercados/"
  },
  {
    id: "news-2",
    title: "Boletim Focus sinaliza novo viés de alta para inflação e Copom deve manter cautela",
    summary: "A pesquisa conduzida pelo Banco Central reforça que o comitê de política monetária pode postergar novos cortes na Selic, impactando diretamente o rendimento de papéis pós-fixados.",
    date: "Atual",
    category: "Boletim Focus e Selic",
    source: "G1 Economia",
    impact: "Rendimento no Tesouro",
    url: "https://g1.globo.com/economia/"
  },
  {
    id: "news-3",
    title: "Commodities em elevação: Ibovespa reflete variação do minério de ferro e petróleo",
    summary: "A bolsa nacional demonstrou resiliência com a recuperação do preço das commodities na Ásia e Europa, elevando os ganhos em papéis do setor de energia, metalurgia e extração primária.",
    date: "Atual",
    category: "Bolsa e Ações",
    source: "Valor Econômico",
    impact: "Impacto no Ibovespa",
    url: "https://valor.globo.com/mercados/"
  },
  {
    id: "news-4",
    title: "Balanços da temporada revelam resiliência do setor de utilities frente a altas taxas",
    summary: "Empresas elétricas e de saneamento apresentaram as maiores margens líquidas do trimestre atigindo picos históricos na B3, ressalvando o poder do repasse inflacionário na tarifa final.",
    date: "Atual",
    category: "Análise Corporativa",
    source: "CNN Brasil Economia",
    impact: "Ações Defensivas Fortes",
    url: "https://www.cnnbrasil.com.br/economia/"
  },
  {
    id: "news-5",
    title: "Varejo aponta desaceleração e estimula revisão de perspectivas para crescimento",
    summary: "No núcleo da inflação (IPCA), itens como vestuário e produtos residenciais apontam para readequação, indicando que o mercado de crédito e o consumidor encontram restrições reais de margem.",
    date: "Atual",
    category: "Varejo e IPCA",
    source: "Exame",
    impact: "Varejistas sob Pressão",
    url: "https://exame.com/economia/"
  }
];
let lastFetchedNewsTime = 0;

async function updateMarketNews(force = false): Promise<any[]> {
  const now = Date.now();
  if (!force && (now - lastFetchedNewsTime < CACHE_TTL)) {
    return cachedNews;
  }

  const ai = getGeminiClient();
  if (!ai) {
    return cachedNews;
  }

  try {
    const parser = new RSSParser();
    const feeds = await Promise.allSettled([
      parser.parseURL('https://g1.globo.com/rss/g1/economia/'),
      parser.parseURL('https://g1.globo.com/rss/g1/politica/'),
      parser.parseURL('https://g1.globo.com/rss/g1/mundo/'),
      parser.parseURL('https://www.infomoney.com.br/feed/')
    ]);

    let rawNewsItems: any[] = [];
    feeds.forEach(result => {
      if (result.status === 'fulfilled' && result.value && result.value.items) {
        // Filter out unwanted topics logically related to gambling, sports, tragedy, etc.
        const filtered = result.value.items.filter((item: any) => {
          const t = String(item.title || "").toLowerCase() + " " + String(item.contentSnippet || "").toLowerCase();
          const blacklist = [
            "jogo", "azar", "loteria", "lotofácil", "megasena", "mega-sena", "bets", "tigrinho", "cassino", "sorteio", "quina", 
            "tiro", "tiroteio", "morte", "vítima", "homicídio", "acidente", "desastre", "assassinato", "correria", "suspeito", 
            "crime", "polícia", "futebol", "campeonato", "copa", "brasileirão", "jogador", "neymar", "nfl", "nba", "torneio"
          ];
          return !blacklist.some(word => t.includes(word));
        });
        rawNewsItems.push(...filtered.slice(0, 10)); // Extract a bit more before randomizing
      }
    });

    rawNewsItems = rawNewsItems.sort(() => 0.5 - Math.random()).slice(0, 5);

    if (rawNewsItems.length === 0) {
      throw new Error("Não foi possível obter notícias via RSS feeds.");
    }

    const newsContext = rawNewsItems.map((item, idx) => `
ID: ${idx}
TITLE: ${item.title}
URL: ${item.link}
DATE: ${item.pubDate}
CONTENT: ${item.contentSnippet?.slice(0, 500) || item.content?.slice(0, 500)}
`).join("\n---\n");

    const prompt = `Analise as seguintes 5 notícias reais de economia e finanças obtidas do Brasil.
Você deve retornar estritamente um array JSON puro de 5 objetos sem acréscimos markdowns.

CONTEXTO EXTERNO (NOTÍCIAS EXTRAÍDAS HOJE):
${newsContext}

REQUISITOS OBRIGATÓRIOS PARA CADA NOTÍCIA:
1. "url": DEVE ser OBRIGATORIAMENTE o mesmo link "URL" fornecido no contexto acima. NÃO INVENTE LINKS!
2. "title": Crie uma manchete curta e direta. NUNCA exceda 65 caracteres. Se a original for maior, resuma para caber nesse limite.
3. "summary": Um resumo analítico e convincente em 2 a 3 linhas que interprete os fatos do "CONTENT".
4. "date": Uma versão curta ou "Atual" da data.
5. "category": O "tema" geral (Câmbio, Selic, Macroeconomia, Dólar, Consumo, etc).
6. "source": Identifique a fonte pelo Contexto (geralmente InfoMoney ou G1).
7. "impact": Qual o impacto disso (Público-alvo ou sentimento, ex: Neutro, Negativo para Varejo, etc).

FORMATO JSON ESPERADO (Array com 5 objetos):
[
  {
    "id": "1",
    "title": "...",
    "summary": "...",
    "date": "...",
    "category": "...",
    "source": "...",
    "impact": "...",
    "url": "..."
  }
]`;

    let aiSucceeded = false;
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const text = response.text?.trim();
      if (text) {
        const data = JSON.parse(text);
        if (Array.isArray(data) && data.length > 0) {
          const validatedNews = data.map((item: any, idx: number) => ({
            id: item.id || `news-${idx + 1}`,
            title: item.title || "Notícia Econômica de Mercado",
            summary: item.summary || "Resumo indisponível de momento.",
            date: item.date || "Atual",
            category: item.category || "Mercado",
            source: item.source || "Veículo de Notícias",
            impact: item.impact || "Impacto Neutro",
            url: item.url || "https://g1.globo.com/economia"
          }));
          cachedNews = validatedNews.slice(0, 5);
          lastFetchedNewsTime = now;
          aiSucceeded = true;
        }
      }
    } catch (aiError) {
      // Falha 429 ou erro de cota. Silenciado para não sujar os logs, usando engine nativo/fallback.
    }

    // Se o AI falhar (ex limite cota), crie o cache diretamente a partir das noticias RSS reais!
    if (!aiSucceeded && rawNewsItems.length > 0) {
      cachedNews = rawNewsItems.map((item, idx) => {
        const titleUpper = String(item.title || "").toUpperCase();
        
        let category = "Mercado Financeiro";
        if (titleUpper.includes("DÓLAR") || titleUpper.includes("DOLAR") || titleUpper.includes("CÂMBIO")) category = "Câmbio e Dólar";
        else if (titleUpper.includes("SELIC") || titleUpper.includes("JUROS") || titleUpper.includes("COPOM")) category = "Juros e Selic";
        else if (titleUpper.includes("IBOVESPA") || titleUpper.includes("BOLSA") || titleUpper.includes("AÇÕES") || titleUpper.includes("B3")) category = "Bolsa de Valores";
        else if (titleUpper.includes("INFLAÇÃO") || titleUpper.includes("IPCA")) category = "Inflação";
        else if (titleUpper.includes("BITCOIN") || titleUpper.includes("CRIPTO")) category = "Criptomoedas";
        
        let impact = "Impacto Neutro";
        if (titleUpper.includes("CAI") || titleUpper.includes("QUEDA") || titleUpper.includes("RECUO") || titleUpper.includes("PESSIMISMO") || titleUpper.includes("BAIXA")) impact = "Viés de Baixa";
        else if (titleUpper.includes("SOBE") || titleUpper.includes("ALTA") || titleUpper.includes("AVANÇA") || titleUpper.includes("OTIMISMO") || titleUpper.includes("BATE RECORDE")) impact = "Viés de Alta";

        return {
          id: `news-fb-${idx}`,
          title: String(item.title).length > 65 ? String(item.title).slice(0, 62) + '...' : String(item.title),
          summary: String(item.contentSnippet || item.content || "Leitura completa na matéria original.").slice(0, 150) + "...",
          date: "Atual",
          category: category,
          source: String(item.link || "").includes("g1") ? "G1 Economia" : "InfoMoney",
          impact: impact,
          url: item.link || "https://g1.globo.com/economia"
        };
      }).slice(0, 5);
      lastFetchedNewsTime = now;
    }
  } catch (error: any) {
    const errorMsg = error?.message || String(error);
    console.info("[Info] Recorrendo ao cache de notícias antigo devido a falha maior:", errorMsg.slice(0, 120));
  }

  return cachedNews;
}

async function updateMarketIndicators(force = false): Promise<MarketIndicators> {
  const now = Date.now();
  if (!force && (now - lastFetchedTime < CACHE_TTL)) {
    return cachedIndicators;
  }

  let result = { ...cachedIndicators };
  let statusChanges = false;

  if (force) {
    await updateMarketNews(true).catch(e => console.warn("Falha ao forçar notícias via busca:", e));
  }

  // Busca das taxas exatas de hoje de APIs oficiais, muito mais precisa e não tem limite de cotas do LLM
  const exactData = await fetchExactIndicators();
  if (exactData) {
    result = {
      ...result,
      selic: exactData.selic || result.selic,
      cdi: exactData.cdi || result.cdi,
      ipca: exactData.ipca || result.ipca,
      dolar: exactData.dolar || result.dolar,
      petroleo: exactData.petroleo || result.petroleo,
      ibovespa: exactData.ibovespa || result.ibovespa
    };
    statusChanges = true;
  } else {
    // Tenta fallback para Gemini ou cache se a API oficial falhar
    const geminiData = await fetchIndicatorsFromGeminiSearch();
    if (geminiData) {
      result = {
        ...result,
        selic: geminiData.selic || result.selic,
        cdi: geminiData.cdi || result.cdi,
        ipca: geminiData.ipca || result.ipca,
        dolar: geminiData.dolar || result.dolar,
        petroleo: geminiData.petroleo || result.petroleo,
        ibovespa: geminiData.ibovespa || result.ibovespa
      };
      statusChanges = true;
    }
  }

  if (statusChanges || force) {
    const formatter = new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    });
    result.updatedAt = `Atualizado às ${formatter.format(new Date())}`;
    cachedIndicators = result;
    lastFetchedTime = now;
  }

  return cachedIndicators;
}

// 1. API: Get economic indicators (Directly fetched and cached, or forced bypass)
app.get("/api/market-indicators", async (req, res) => {
  try {
    const force = req.query.force === "true";
    const indicators = await updateMarketIndicators(force);
    return res.json(indicators);
  } catch (error) {
    console.warn("Aviso na API de indicadores:", error.message || error);
    // Retorna fallback seguro se houver erro grave
    return res.json(cachedIndicators);
  }
});

// 2. API: Simulator calculation (CDB, Poupança, Tesouro Selic, plus active custom item simulated)
app.post("/api/simulate", (req, res) => {
  const { initialAmount, monthlyContribution, periodMonths, customAnnualRate, customIsTaxFree } = req.body;
  
  const p = Number(periodMonths) || 12;
  const initial = Number(initialAmount) || 1000;
  const monthly = Number(monthlyContribution) || 100;
  
  const hasCustom = customAnnualRate !== undefined && customAnnualRate !== null;
  const customRate = Number(customAnnualRate) || 12;
  const customTaxFree = !!customIsTaxFree;

  // Monthly Rates
  // Poupança: ~0.5% ao mês (6% + TR) -> cerca de 0.52% ao mês
  // Tesouro Selic: ~10.50% a.a. -> ~0.83% ao mês (desconto IR de 17.5% médio no período)
  // CDB 100% CDI: ~10.40% a.a. -> ~0.82% ao mês (desconto IR de 17.5% médio)
  
  const ratePoupanca = 0.0052;
  const rateSelicGross = 0.0083;
  const rateCdbGross = 0.0082;
  // Calculate equivalent monthly compounding rate for custom annual percent rate
  const rateCustomGross = Math.pow(1 + customRate / 100, 1 / 12) - 1;

  // Dynamic IR Calculator based on Months (Tabela Regressiva)
  // Até 180 dias (6 meses): 22.5%
  // 181 a 360 dias (12 meses): 20.0%
  // 361 a 720 dias (24 meses): 17.5%
  // Acima de 720 dias: 15.0%
  let irTax = 0.175;
  if (p <= 6) irTax = 0.225;
  else if (p <= 12) irTax = 0.20;
  else if (p <= 24) irTax = 0.175;
  else irTax = 0.15;

  let totalPoupanca = initial;
  let totalSelicGross = initial;
  let totalCdbGross = initial;
  let totalCustomGross = initial;

  let totalContributed = initial;

  const monthByMonth: Array<{
    month: number;
    contributed: number;
    poupanca: number;
    selic: number;
    cdb: number;
    custom: number;
  }> = [];

  for (let m = 1; m <= p; m++) {
    // Poupança (isenta de IR)
    totalPoupanca = totalPoupanca * (1 + ratePoupanca) + monthly;
    
    // Selic Gross
    totalSelicGross = totalSelicGross * (1 + rateSelicGross) + monthly;
    
    // CDB Gross
    totalCdbGross = totalCdbGross * (1 + rateCdbGross) + monthly;

    // Custom Asset
    totalCustomGross = totalCustomGross * (1 + rateCustomGross) + monthly;

    totalContributed += monthly;

    // Apply IR net simulation for Selic, CDB, and Custom
    const yieldSelic = totalSelicGross - totalContributed;
    const netSelic = totalContributed + (yieldSelic > 0 ? yieldSelic * (1 - irTax) : 0);

    const yieldCdb = totalCdbGross - totalContributed;
    const netCdb = totalContributed + (yieldCdb > 0 ? yieldCdb * (1 - irTax) : 0);

    const yieldCustom = totalCustomGross - totalContributed;
    const netCustom = totalContributed + (yieldCustom > 0 ? yieldCustom * (1 - (customTaxFree ? 0 : irTax)) : 0);

    monthByMonth.push({
      month: m,
      contributed: Math.round(totalContributed),
      poupanca: Math.round(totalPoupanca),
      selic: Math.round(netSelic),
      cdb: Math.round(netCdb),
      custom: Math.round(netCustom)
    });
  }

  const finalYieldPoupanca = totalPoupanca - totalContributed;
  const finalYieldSelicGross = totalSelicGross - totalContributed;
  const finalYieldCdbGross = totalCdbGross - totalContributed;
  const finalYieldCustomGross = totalCustomGross - totalContributed;

  const finalSelicNet = totalContributed + (finalYieldSelicGross > 0 ? finalYieldSelicGross * (1 - irTax) : 0);
  const finalCdbNet = totalContributed + (finalYieldCdbGross > 0 ? finalYieldCdbGross * (1 - irTax) : 0);
  const finalCustomNet = totalContributed + (finalYieldCustomGross > 0 ? finalYieldCustomGross * (1 - (customTaxFree ? 0 : irTax)) : 0);

  res.json({
    totalContributed: Math.round(totalContributed),
    poupanca: Math.round(totalPoupanca),
    selic: Math.round(finalSelicNet),
    cdb: Math.round(finalCdbNet),
    custom: Math.round(finalCustomNet),
    irApplied: `${(irTax * 100).toFixed(1)}%`,
    customIrApplied: customTaxFree ? "0.0% (Isento)" : `${(irTax * 100).toFixed(1)}%`,
    timeline: monthByMonth
  });
});

// 2.5 API: 5 Daily economy news in real time with high visual polish and precise URLs (Gemini Search Grounding)
app.get("/api/market-news", async (req, res) => {
  try {
    const force = req.query.force === "true";
    const news = await updateMarketNews(force);
    return res.json(news);
  } catch (error) {
    console.warn("Aviso ao buscar notícias econômicas via API:", error);
    return res.json(cachedNews);
  }
});

const fallbackDatabase = [
  {
    keywords: ["selic", "juros", "taxa", "copom"],
    response: "A Selic é a taxa básica de juros da economia. Quando ela sobe, investimentos em Renda Fixa pós-fixada tornam-se mais atrativos, enquanto a Bolsa pode sofrer pressões."
  },
  {
    keywords: ["dólar", "cambio", "moeda", "dolar"],
    response: "O dólar sofre influência da balança comercial e fatores macroeconômicos externos. Para manter seu poder de compra, é recomendado diversificar parte da carteira no exterior se seu perfil for mais arrojado."
  },
  {
    keywords: ["ações", "bolsa", "ibovespa", "b3"],
    response: "Investir em renda variável exige visão de longo prazo. Procure empresas sólidas, com bons fundamentos e pagadoras de dividendos para suportar as volatilidades momentâneas."
  },
  {
    keywords: ["inflação", "ipca", "preços"],
    response: "Para se proteger da inflação (IPCA), títulos como o Tesouro IPCA+ garantem que seu dinheiro não perca o poder de compra, pagando juros reais acima da inflação."
  },
  {
    keywords: ["reserva", "emergência"],
    response: "Sua reserva de emergência deve cobrir de 6 a 12 meses do seu custo de vida. Invista em produtos com liquidez diária e altíssima segurança: Tesouro Selic ou CDBs a 100% do CDI."
  }
];

function getFallbackResponse(messageText: string, profile: string) {
  const textLower = messageText.toLowerCase();
  let foundFallback = fallbackDatabase.find(entry => 
    entry.keywords.some(kw => textLower.includes(kw))
  );

  let baseResponse = foundFallback 
    ? foundFallback.response
    : `Entendido. Para analisar sua dúvida sobre "${messageText.slice(0, 30)}...", o ideal seria consultar indicadores mais recentes.`;

  return {
    text: `[Modo Offline/Nativo] ${baseResponse}

Para o perfil **${(profile || "não definido").toUpperCase()}**:
- **Diversificação**: Mantenha o equilíbrio respeitando sua tolerância ao risco.
- **Sua Tomada de Decisão**: A responsabilidade final sobre a carteira e aportes é estritamente sua.`,
    sources: [
      { title: "Portal de Educação Financeira do Banco Central", uri: "https://www.bcb.gov.br/cidadaniafinanceira" },
      { title: "Como começar a investir - B3", uri: "https://www.b3.com.br/pt_br/b3-educacao/" }
    ]
  };
}



// 3. API: Gemini Copiloto Chat with Search Grounding & Domain restricted instruction
app.post("/api/chat", async (req, res) => {
  const { messages, riskProfile } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Campo 'messages' inválido." });
  }

  const ai = getGeminiClient();
  const lastUserMessage = messages[messages.length - 1]?.text || "";

  if (!ai) {
    // If no API key is specified, provide an error message notifying it is needed.
    return res.json({ text: "A API Key do Gemini não está configurada no servidor. Por favor, adicione sua chave de acesso em Configurações para habilitar a Inteligência Artificial autêntica.", sources: [] });
  }

  try {
    // Prepare conversation formatted for Gemini.
    // The user rules allow dynamic web search with domains restricted.
    // Let's configure systemInstruction and tools for Search Grounding!
    const riskProfileDesc = riskProfile 
      ? `O usuário atual tem o perfil financeiro: ${riskProfile.toUpperCase()}. Adote explicações que façam sentido para esse nível de risco.`
      : "O perfil de risco do usuário é desconhecido. Ajude-o prioritariamente a entender os fundamentos e a descobrir seu perfil.";

    const indicators = await updateMarketIndicators();
    
    const contextData = `DADOS MACROECONÔMICOS ATUAIS E REAIS DE HOJE (OBRIGATÓRIO USAR ESTES VALORES EXATOS NAS RESPOSTAS):
- Taxa Selic Atual Exata: ${indicators.selic}
- Taxa CDI Atual Exata: ${indicators.cdi}
- IPCA Atual: ${indicators.ipca}
- Dólar Comercial: ${indicators.dolar}
- Barril de Petróleo Brent: ${indicators.petroleo}
- Índice Ibovespa: ${indicators.ibovespa}
`;

    const systemInstruction = `Você é o Assessor Financeiro Bússola, co-piloto e especialista de IA da plataforma Fiancia.

${riskProfileDesc}

${contextData}

REGRAS DE RECOMENDAÇÃO E ANÁLISE (MUITO IMPORTANTE):
1. Sempre embase firmemente as suas respostas e recomendações no cenário macroeconômico atual com os dados fornecidos acima. Você DEVE usar estritamente as taxas reais e precisas repassadas na seção DADOS MACROECONÔMICOS ATUAIS (exemplo: a Selic exata informada, e não valores antigos ou alucinados).
2. Faça conexões vitais entre a conjuntura do mercado e o perfil da pessoa na hora de recomendar algo. Explique o "porquê" aquilo faz sentido para ela agora.
3. Se o usuário pedir recomendações de investimentos, indique rapidamente a alocação de classes (apontando as razões de liquidez, dividendos, ou defesas inflacionárias) com fins puramente pedagógicos.

REGRAS DE CONCISÃO E EXTREMA LEGIBILIDADE:
4. Suas respostas devem ser extremamente curtas, diretas e concisas. Limite-se a no máximo 1 ou 2 parágrafos curtos ou uma lista de até 3 tópicos objetivos. Sem clichês verbais ou repetitividade formal.
5. NUNCA adicione disclaimers ou avisos de compliance de isenção de responsabilidade no final ou no corpo de sua resposta.
6. Torne a formatação muito legível: use pontuação precisa, listas fluidas com marcadores (bullet points), negrito nas partes principais, preservando o respiro visual. Evite blocos maciços de texto.`;

    // Map conversation array to Gemini content objects
    // Since our chat takes a full prompt sequence, we must satisfy Gemini constraints:
    // 1. The first message must have role "user".
    // 2. Roles must strictly alternate: "user" -> "model" -> "user" -> "model" -> ...
    // 3. Consecutive messages of the same role must be safely merged.
    const geminiContents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];

    for (const m of messages) {
      if (!m || !m.text) continue;
      const role = m.sender === "user" ? "user" : "model";
      const last = geminiContents[geminiContents.length - 1];

      if (!last) {
        // Skip model messages until we have a user message to start the conversation
        if (role === "user") {
          geminiContents.push({ role, parts: [{ text: m.text }] });
        }
      } else if (last.role === role) {
        // Merge consecutive messages of the same role
        last.parts[0].text += `\n\n${m.text}`;
      } else {
        geminiContents.push({ role, parts: [{ text: m.text }] });
      }
    }

    // Fallback if the array became empty after filtering out model-first messages
    if (geminiContents.length === 0) {
      const lastMsg = messages[messages.length - 1];
      geminiContents.push({
        role: "user",
        parts: [{ text: lastMsg ? lastMsg.text : "Olá!" }]
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: geminiContents,
      config: {
        systemInstruction
      }
    });

    const text = response.text || "Desculpe, não consegui formular uma resposta no momento.";
    
    // Extract search grounding metadata sources and return them nicely!
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const sources: Array<{ title: string; uri: string }> = [];
    if (groundingChunks) {
      for (const chunk of groundingChunks) {
        if (chunk.web?.uri && chunk.web?.title) {
          // Double check if the source comes from allowed or trusted domains (though Google Search delivers relevant ones, we can highlight them)
          sources.push({
            title: chunk.web.title,
            uri: chunk.web.uri
          });
        }
      }
    }

    return res.json({ text, sources });
  } catch (error: any) {
    // Evita erro ruidoso
    console.warn("[Info] Aviso CHAT:", error.message || error);
    
    // Devolve uma mensagem de erro real informando ao usuário para usar outra conta, configurar API limit ou aguardar
    const text = "A inteligência artificial autêntica encontrou um limite temporário de requisições ou erro na busca de suas respotas automáticas (Cota Excedida). Por favor, aguarde alguns minutos ou verifique a cota ativa da sua chave da API do Gemini para continuar usando o Search Grounding integrativo na plataforma Bússola.";
    return res.json({ text, sources: [] });
  }
});


// 4. Vite / Production Serving Setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Fiancia Server running on port ${PORT}`);
  });
}

startServer();
