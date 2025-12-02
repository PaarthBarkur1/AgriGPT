
const OLLAMA_API_URL = 'http://localhost:11434/api/generate';
const MODEL_NAME = 'mistral';

async function testMistral() {
    const prompt = `
    Act as an agricultural investment advisor for Indian farmers.
    I have a budget of ₹50000 (INR) and 5 acres of land in Punjab, India.
    My risk tolerance is Medium.
    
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

    console.log("Sending request to Ollama...");
    try {
        const response = await fetch(OLLAMA_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                system: "You are a helpful agricultural AI. You must output ONLY valid JSON. Do not include any conversational text.",
                model: MODEL_NAME,
                prompt: prompt,
                stream: false,
                // format: 'json', 
                options: {
                    temperature: 0.1, // Lower temperature for strictness
                    top_p: 0.9,
                }
            }),
        });

        if (!response.ok) {
            throw new Error(`Ollama API error: ${response.statusText}`);
        }

        const data = await response.json();
        console.log("--- RAW RESPONSE START ---");
        console.log(data.response);
        console.log("--- RAW RESPONSE END ---");

    } catch (error) {
        console.error("Error:", error);
    }
}

testMistral();
