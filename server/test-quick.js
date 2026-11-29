require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function testModel() {
  const model = genAI.getGenerativeModel({
    model: 'gemini-3.1-flash-lite-preview',
    generationConfig: { responseMimeType: 'application/json' },
  });
  const res = await model.generateContent('Respond with JSON: {"status": "ok", "message": "alive"}');
  console.log('Result:', res.response.text());
}

testModel().catch(console.error);
