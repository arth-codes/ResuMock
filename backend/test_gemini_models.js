const { GoogleGenerativeAI } = require('@google/generative-ai');
const dotenv = require('dotenv');
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
console.log('Testing with API key:', apiKey);

const genAI = new GoogleGenerativeAI(apiKey);

async function run() {
  const modelsToTry = [
    'gemini-3.5-flash',
    'gemini-3.5-pro',
    'gemini-3.0-flash',
    'gemini-2.5-flash'
  ];

  for (const modelName of modelsToTry) {
    try {
      console.log(`Trying model: ${modelName}...`);
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent('Explain hello world in one sentence.');
      console.log(`Success with ${modelName}! Response:`, result.response.text());
      break;
    } catch (err) {
      console.error(`Error running ${modelName}:`, err.message);
    }
  }
}

run();
