
export interface OllamaResponse {
    model: string;
    created_at: string;
    response: string;
    done: boolean;
    context?: number[];
    total_duration?: number;
    load_duration?: number;
    prompt_eval_count?: number;
    prompt_eval_duration?: number;
    eval_count?: number;
    eval_duration?: number;
}

export interface CropRecommendation {
    crop: string;
    reason: string;
    score: number;
}

export interface GrowingTip {
    title: string;
    tip: string;
    category: string;
}

export interface InvestmentAdvice {
    crop: string;
    estimatedCost: number;
    estimatedRevenue: number;
    roi: number;
    riskFactor: string;
    reason: string;
}

// --- Agentic Architecture Interfaces ---

export interface AgronomistAnalysis {
  crop: string;
  matchReason: string;
  biologicalScore: number;
}

export interface MarketAnalysis {
  crop: string;
  marketTrend: "Up" | "Down" | "Stable";
  estimatedPrice: number;
  demandLevel: "High" | "Medium" | "Low";
  profitabilityScore: number;
}

const OLLAMA_API_URL = 'http://localhost:11434/api/generate';
const MODEL_NAME = 'mistral';

// Helper function to call Ollama
const generate = async (prompt: string): Promise<string> => {
    try {
        const response = await fetch(OLLAMA_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: MODEL_NAME,
                system: "You are a helpful agricultural AI. You must output ONLY valid JSON. Do not include any conversational text.",
                prompt: prompt,
                stream: false,
                options: { temperature: 0.1, top_p: 0.9 }
            }),
        });

        if (!response.ok) throw new Error(`Ollama API error: ${response.statusText}`);
        const data: OllamaResponse = await response.json();
        
        let cleanResponse = data.response.trim();
        if (cleanResponse.startsWith('```json')) {
            cleanResponse = cleanResponse.replace(/^```json\n/, '').replace(/\n```$/, '');
        } else if (cleanResponse.startsWith('```')) {
            cleanResponse = cleanResponse.replace(/^```\n/, '').replace(/\n```$/, '');
        }
        return cleanResponse;
    } catch (error) {
        console.error('Ollama generation error:', error);
        throw error;
    }
};

// Helper to safely parse JSON from Ollama response
const parseOllamaJSON = <T>(response: string): T[] => {
    let results: T[] = [];
    const arrayMatch = response.match(/\[[\s\S]*\]/);
    if (arrayMatch) {
        try {
            results = JSON.parse(arrayMatch[0]);
        } catch (e) {
            console.warn("Failed to parse extracted array:", e);
        }
    }
    return results;
};

export const consultAgronomist = async (
  soilType: string,
  temperature: number,
  rainfall: number,
  season: string,
  waterSource: string,
  previousCrops: string,
  location: string
): Promise<AgronomistAnalysis[]> => {
  const prompt = `
    Act as a Senior Agronomist with deep local knowledge of Indian agriculture. 
    
    Context:
    - Location: ${location}
    - Soil: ${soilType}
    - Climate: ${temperature}°C, ${rainfall}mm rain
    - Season: ${season}
    - Water: ${waterSource}
    - Rotation Context: Previous crops were ${previousCrops}

    Task:
    1. **SOIL REALITY CHECK**: Check if **${soilType}** is naturally found in **${location}**. 
       - If it is a mismatch (e.g., "Desert Sand" in "Bangalore", or "Black Cotton Soil" in a coastal region), explicitly mention this in the \`matchReason\` and lower the \`biologicalScore\` significantly.
       - If the soil is highly unlikely for the region, warn the user in the reason.
    2. Identify 5 crops that are biologically suitable for these conditions.
    3. **CRITICAL REALITY CHECK**: Filter this list to include ONLY crops that are traditionally and widely grown in **${location}**. 
       - Do NOT suggest exotic or non-native crops (e.g., Kale, Quinoa, Dragon Fruit) unless explicitly suited for high-tech farming in this specific region.
       - Prioritize staples like Rice, Ragi, Maize, Pulses, Groundnut, Sugarcane, etc., if they match the conditions and are common in ${location}.
    
    Return JSON array:
    [
      { "crop": "Name", "matchReason": "Why it grows well here (and note on soil relevance)", "biologicalScore": 85 }
    ]
  `;

  const response = await generate(prompt);
  return parseOllamaJSON<AgronomistAnalysis>(response);
};

export const consultMarketAnalyst = async (
  crops: AgronomistAnalysis[],
  location: string
): Promise<MarketAnalysis[]> => {
  if (crops.length === 0) return [];

  const cropNames = crops.map(c => c.crop).join(", ");
  const prompt = `
    Act as an Agricultural Market Analyst for ${location}. Evaluate the economic potential for these crops:
    Crops: ${cropNames}

    Task:
    1. Verify if there is an active local market (mandi) for these crops in ${location}.
    2. If a crop is not typically traded in ${location}, mark it as "Low" demand.
    3. Analyze current market trends and estimated prices.
    
    Return JSON array matching the input crops:
    [
      { 
        "crop": "Name", 
        "marketTrend": "Up" | "Down" | "Stable", 
        "estimatedPrice": 2500, 
        "demandLevel": "High" | "Medium" | "Low",
        "profitabilityScore": 90 
      }
    ]
  `;

  const response = await generate(prompt);
  return parseOllamaJSON<MarketAnalysis>(response);
};

export const consultRiskManager = async (
  agronomistData: AgronomistAnalysis[],
  marketData: MarketAnalysis[],
  riskTolerance: string,
  budget: number,
  landSize: number
): Promise<CropRecommendation[]> => {
  if (agronomistData.length === 0) return [];

  const combinedData = agronomistData.map(agro => {
    const market = marketData.find(m => m.crop === agro.crop) || {};
    return { ...agro, ...market };
  });

  const prompt = `
    Act as a Farm Risk Manager. Finalize crop recommendations for a farmer with:
    - Risk Tolerance: ${riskTolerance}
    - Budget: ₹${budget}
    - Land: ${landSize} acres

    Candidate Crops Data:
    ${JSON.stringify(combinedData, null, 2)}

    Task:
    1. Filter out crops that are too risky for the user's tolerance or exceed budget.
    2. Select the top 3 best options.
    3. Provide a final recommendation reason combining biology, market, and risk.

    Return JSON array:
    [
      {
        "crop": "Name",
        "reason": "Final recommendation reasoning",
        "score": 92
      }
    ]
  `;

  const response = await generate(prompt);
  return parseOllamaJSON<CropRecommendation>(response);
};

// Wrapper for backward compatibility
export const generateCropRecommendations = async (
    soilType: string,
    temperature: number,
    rainfall: number,
    season: string,
    waterSource: string,
    previousCrops: string,
    location: string = "India"
): Promise<CropRecommendation[]> => {
    try {
        const agroResults = await consultAgronomist(soilType, temperature, rainfall, season, waterSource, previousCrops, location);
        const marketResults = await consultMarketAnalyst(agroResults, location);
        return await consultRiskManager(agroResults, marketResults, "Medium", 50000, 5);
    } catch (error) {
        console.error("Agent orchestration failed:", error);
        return [];
    }
};

export const generateGrowingTips = async (
    crop: string,
    soilType: string,
    season: string,
    temperature: number,
    rainfall: number
): Promise<GrowingTip[]> => {
    const prompt = `
    Act as an agricultural expert. Provide 4 specific growing tips for ${crop} under these conditions:
    Soil: ${soilType}, Season: ${season}, Temp: ${temperature}°C, Rain: ${rainfall}mm.

    Return ONLY a JSON array with this structure, and no other text:
    [
      {
        "title": "Tip Title",
        "tip": "Detailed tip content",
        "category": "One of: temperature, water, crop, soil, season, pest"
      }
    ]
  `;

    try {
        const response = await generate(prompt);
        return JSON.parse(response);
    } catch (error) {
        console.error('Error fetching growing tips from Ollama:', error);
        return [];
    }
};

export const generateInvestmentAdvice = async (
    budget: number,
    landSize: number,
    riskTolerance: string,
    location: string,
    soilType: string,
    waterSource: string,
    previousCrops: string
): Promise<InvestmentAdvice[]> => {
    const prompt = `
    Act as an agricultural investment advisor for Indian farmers.
    I have a budget of ₹${budget} (INR) and ${landSize} acres of land in ${location}.
    My risk tolerance is ${riskTolerance}.
    
    Local Conditions:
    - Soil Type: ${soilType}
    - Water Source: ${waterSource}
    - Previous Crops (for rotation): ${previousCrops}
    
    Recommend 3 crops that maximize profit while respecting my risk tolerance and local conditions.
    Consider local market prices in India.
    Ensure the crops are feasible for the given soil and water source.
    Consider crop rotation principles based on the previous crops.

    For each crop, estimate the cost of cultivation (in INR), expected revenue (in INR), and ROI (Return on Investment) percentage.
    
    Return ONLY a JSON array with this structure, and no other text.
    Example Output:
    [
      {
        "crop": "Wheat",
        "estimatedCost": 12000,
        "estimatedRevenue": 25000,
        "roi": 108,
        "riskFactor": "Low",
        "reason": "Stable market demand and suitable climate. Good rotation after Rice."
      }
    ]
  `;

    try {
        const response = await generate(prompt);
        
        let advice: InvestmentAdvice[] = [];
        // Try to find the first JSON array [...]
        const arrayMatch = response.match(/\[[\s\S]*\]/);
        if (arrayMatch) {
            try {
                const parsed = JSON.parse(arrayMatch[0]);
                if (Array.isArray(parsed)) {
                    advice = parsed;
                }
            } catch (e) {
                console.warn("Failed to parse extracted array:", e);
            }
        }
        return advice;
    } catch (error) {
        console.error('Error fetching investment advice:', error);
        return [];
    }
};
