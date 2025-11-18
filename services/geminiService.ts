import { GoogleGenAI } from "@google/genai";

// Note: In a real production app, API calls should happen server-side to protect the key.
// Since this is a frontend-only demo, we assume the key is available.
const API_KEY = process.env.API_KEY || ''; 

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const GeminiService = {
  /**
   * Analyzes a task description to check for policy violations or scam indicators.
   */
  analyzeTaskSafety: async (title: string, instructions: string): Promise<{ isSafe: boolean; reason: string }> => {
    if (!API_KEY) return { isSafe: true, reason: 'API Key missing, skipping check.' };

    try {
      const prompt = `
        Analyze the following micro-task for safety and scam potential.
        Task Title: ${title}
        Instructions: ${instructions}
        
        Is this task safe for a general audience? It should not ask for passwords, credit cards, or illegal acts.
        Respond with JSON only: { "isSafe": boolean, "reason": "short explanation" }
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      const text = response.text;
      // Basic cleanup to ensure we parse JSON if the model adds markdown blocks
      const jsonString = text?.replace(/```json/g, '').replace(/```/g, '').trim();
      
      if (jsonString) {
        return JSON.parse(jsonString);
      }
      return { isSafe: true, reason: 'AI analysis inconclusive.' };
    } catch (error) {
      console.error("Gemini Analysis Error:", error);
      return { isSafe: true, reason: 'Analysis failed gracefully.' };
    }
  },

  /**
   * Summarizes a proof text or helps verify if it matches requirements.
   */
  verifyProofRelevance: async (instructions: string, proof: string): Promise<string> => {
    if (!API_KEY) return "AI Verification unavailable.";

    try {
      const prompt = `
        Task Instructions: ${instructions}
        User Proof: ${proof}
        
        Does this proof look relevant to the instructions? (Yes/No/Unsure) and why. Max 20 words.
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      return response.text || "No response";
    } catch (error) {
      return "Verification failed.";
    }
  }
};