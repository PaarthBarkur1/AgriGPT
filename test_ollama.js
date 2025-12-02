
const OLLAMA_API_URL = 'http://localhost:11434/api/generate';
const MODEL_NAME = 'llama3';

async function testOllama() {
    console.log(`Testing connection to ${OLLAMA_API_URL}...`);

    try {
        // 1. Test if Ollama is running (simple GET to root or tags)
        try {
            const tagsResponse = await fetch('http://localhost:11434/api/tags');
            if (tagsResponse.ok) {
                const tagsData = await tagsResponse.json();
                console.log('✅ Ollama is running.');
                console.log('Available models:', tagsData.models.map(m => m.name).join(', '));

                const hasModel = tagsData.models.some(m => m.name.includes(MODEL_NAME));
                if (!hasModel) {
                    console.error(`❌ Model '${MODEL_NAME}' not found in available models.`);
                    console.log(`Please run: ollama pull ${MODEL_NAME}`);
                    return;
                } else {
                    console.log(`✅ Model '${MODEL_NAME}' is available.`);
                }
            } else {
                console.error(`❌ Failed to fetch tags. Status: ${tagsResponse.status}`);
            }
        } catch (e) {
            console.error('❌ Could not connect to Ollama server. Is it running?');
            console.error('Error:', e.message);
            return;
        }

        // 2. Test Generation
        console.log('\nTesting generation...');
        const prompt = 'Say "Hello, World!" and nothing else.';

        const response = await fetch(OLLAMA_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: MODEL_NAME,
                prompt: prompt,
                stream: false
            }),
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        console.log('✅ Generation successful!');
        console.log('Response:', data.response);

    } catch (error) {
        console.error('❌ Test failed:', error.message);
    }
}

testOllama();
