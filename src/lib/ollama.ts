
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

const OLLAMA_API_URL = 'http://localhost:11434/api/generate';
const MODEL_NAME = 'mistral';

export const generateCropRecommendations = async (
    soilType: string,
    temperature: number,
    rainfall: number,
    season: string
): Promise<CropRecommendation[]> => {
    const prompt = `
    Act as an agricultural expert. Based on the following conditions, recommend 5 suitable crops.
    Soil Type: ${soilType}
    Temperature: ${temperature}°C
    Rainfall: ${rainfall}mm
    Season: ${season}

    Return ONLY a JSON array with the following structure for each crop, and no other text:
    [
      {
        "crop": "Crop Name",
        "reason": "Brief reason why it fits",
        "score": 85 (suitability score 0-100)
      }
    ]
  `;

    try {
        const response = await fetch(OLLAMA_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: MODEL_NAME,
                system: "You are a helpful agricultural AI. You must output ONLY valid JSON. Do not include any conversational text.",
                prompt: prompt,
                stream: false,
                options: {
                    temperature: 0.1,
                    top_p: 0.9,
                }
            }),
        });

        if (!response.ok) {
            throw new Error(`Ollama API error: ${response.statusText}`);
        }

        const data: OllamaResponse = await response.json();

        // Clean response if needed (Mistral usually behaves well with system prompt)
        let cleanResponse = data.response.trim();
        if (cleanResponse.startsWith('```json')) {
            cleanResponse = cleanResponse.replace(/^```json\n/, '').replace(/\n```$/, '');
        } else if (cleanResponse.startsWith('```')) {
            cleanResponse = cleanResponse.replace(/^```\n/, '').replace(/\n```$/, '');
        }

        const recommendations: CropRecommendation[] = JSON.parse(cleanResponse);
        return recommendations;
    } catch (error) {
        console.error('Error fetching crop recommendations from Ollama:', error);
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
        const response = await fetch(OLLAMA_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: MODEL_NAME,
                system: "You are a helpful agricultural AI. You must output ONLY valid JSON. Do not include any conversational text.",
                prompt: prompt,
                stream: false,
                options: {
                    temperature: 0.1,
                    top_p: 0.9,
                }
            }),
        });

        if (!response.ok) {
            throw new Error(`Ollama API error: ${response.statusText}`);
        }

        const data: OllamaResponse = await response.json();

        let cleanResponse = data.response.trim();
        if (cleanResponse.startsWith('```json')) {
            cleanResponse = cleanResponse.replace(/^```json\n/, '').replace(/\n```$/, '');
        } else if (cleanResponse.startsWith('```')) {
            cleanResponse = cleanResponse.replace(/^```\n/, '').replace(/\n```$/, '');
        }

        const tips: GrowingTip[] = JSON.parse(cleanResponse);
        return tips;
    } catch (error) {
        console.error('Error fetching growing tips from Ollama:', error);
        return [];
    }
};

export const generateInvestmentAdvice = async (
    budget: number,
    landSize: number,
    riskTolerance: string,
    location: string
): Promise<InvestmentAdvice[]> => {
    const prompt = `
    Act as an agricultural investment advisor for Indian farmers.
    I have a budget of ₹${budget} (INR) and ${landSize} acres of land in ${location}.
    My risk tolerance is ${riskTolerance}.
    
    Recommend 3 crops that maximize profit while respecting my risk tolerance.
    Consider local market prices in India.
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
        "reason": "Stable market demand and suitable climate."
      }
    ]
  `;

    const MAX_RETRIES = 3;
    let lastError;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            console.log(`Attempt ${attempt}/${MAX_RETRIES} to fetch investment advice...`);

            const response = await fetch(OLLAMA_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: MODEL_NAME,
                    system: "You are a helpful agricultural AI. You must output ONLY valid JSON. Do not include any conversational text.",
                    prompt: prompt,
                    stream: false,
                    options: {
                        temperature: 0.1, // Low temperature for strictness
                        top_p: 0.9,
                    }
                }),
            });

            if (!response.ok) {
                throw new Error(`Ollama API error: ${response.statusText}`);
            }

            const data: OllamaResponse = await response.json();
            console.log("Raw Ollama Response:", data.response);

            let cleanResponse = data.response.trim();
            if (cleanResponse.startsWith('```json')) {
                cleanResponse = cleanResponse.replace(/^```json\n/, '').replace(/\n```$/, '');
            } else if (cleanResponse.startsWith('```')) {
                cleanResponse = cleanResponse.replace(/^```\n/, '').replace(/\n```$/, '');
            }

            let advice: InvestmentAdvice[] = [];

            // 1. Try to find the first JSON array [...]
            const arrayMatch = cleanResponse.match(/\[[\s\S]*\]/);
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

            // 2. If no array found or empty, try to find the first JSON object {...}
            if (advice.length === 0) {
                const objectMatch = cleanResponse.match(/\{[\s\S]*\}/);
                if (objectMatch) {
                    try {
                        const parsed = JSON.parse(objectMatch[0]);
                        if (parsed.crops && Array.isArray(parsed.crops)) {
                            advice = parsed.crops;
                        } else if (parsed.recommendations && Array.isArray(parsed.recommendations)) {
                            advice = parsed.recommendations;
                        } else if (parsed.crop && parsed.estimatedCost) {
                            advice = [parsed as InvestmentAdvice];
                        }
                    } catch (e) {
                        console.warn("Failed to parse extracted object:", e);
                    }
                }
            }

            if (advice.length > 0) {
                console.log("Parsed Advice:", advice);
                return advice;
            }

            console.warn(`Attempt ${attempt} failed to produce valid JSON. Retrying...`);
            lastError = new Error("AI returned valid text but no parseable JSON array or object found.");

        } catch (error) {
            console.error(`Error on attempt ${attempt}:`, error);
            lastError = error;
        }
    }

    throw lastError || new Error("Failed to generate advice after multiple attempts.");
};
