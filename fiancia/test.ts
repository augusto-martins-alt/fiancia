import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();

async function run() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: "O que acha da bolsa hoje?",
      config: {
      }
    });
    console.log("Success:", response.text);
  } catch (e: any) {
    console.error("ERRO COMPLETO:", e.message);
  }
}
run();
