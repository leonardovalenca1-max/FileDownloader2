import { GoogleGenAI } from "@google/genai";
import { ExtractedData } from "../types";

export const analyzeDataWithGemini = async (data: ExtractedData[]): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("Gemini API Key is missing. Please check your environment configuration.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Group data by state for the prompt
  const groupedData = data.reduce((acc, curr) => {
    if (!acc[curr.state]) acc[curr.state] = [];
    acc[curr.state].push(`${curr.brand}: ${curr.volume.toLocaleString()} units (${curr.change > 0 ? '+' : ''}${curr.change}%)`);
    return acc;
  }, {} as Record<string, string[]>);

  const dataSummary = Object.entries(groupedData)
    .map(([state, brands]) => `State: ${state}\nTop Brands:\n${brands.join('\n')}`)
    .join('\n\n');

  const prompt = `
    You are a Senior Market Analyst for the Cannabis industry. 
    Below is the raw data extracted from the Hoodie Analytics "Trended Brand Unit Volume Leaderboard" for the latest month.
    
    Data:
    ${dataSummary}

    Please provide a concise but insightful executive summary (max 300 words).
    1. Identify the dominant market leader across states if any.
    2. Highlight any significant positive or negative trends.
    3. Provide a brief strategic recommendation for a competing brand trying to enter these markets.
    
    Format the output with Markdown headers.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    
    return response.text || "No analysis generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to generate market analysis.");
  }
};
