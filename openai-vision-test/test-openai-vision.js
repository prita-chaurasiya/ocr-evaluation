/**
 * Isolated OpenAI Vision OCR Test (Responses API)
 * Zero dependency on existing Gemini/Sarvam files or frontend.
 *
 * Usage:
 *   node test-openai-vision.js [questionPaperPdfPath] [answerSheetPdfPath]
 */

const fs = require('fs');
const path = require('path');

// Load .env from this folder (or parent server/.env if present) without external packages
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(__dirname, '.env'));
loadEnvFile(path.join(__dirname, '..', 'server', '.env'));

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.OPENAI_MODEL || 'gpt-4.1-mini';

// Pricing per 1M tokens (USD) for cost estimation
const MODEL_PRICING = {
  'gpt-4.1-mini': { input: 0.40, output: 1.60 },
  'gpt-4.1': { input: 2.00, output: 8.00 },
  'gpt-4o-mini': { input: 0.15, output: 0.60 },
  'gpt-4o': { input: 2.50, output: 10.00 },
};

function fileToBase64DataUrl(filePath, mimeType = 'application/pdf') {
  const buf = fs.readFileSync(filePath);
  return `data:${mimeType};base64,${buf.toString('base64')}`;
}

function estimateCost(model, usage) {
  if (!usage) return null;
  const pricing = MODEL_PRICING[model] || MODEL_PRICING['gpt-4.1-mini'];
  const inputTokens = usage.input_tokens || 0;
  const outputTokens = usage.output_tokens || 0;
  const cost = (inputTokens / 1_000_000) * pricing.input + (outputTokens / 1_000_000) * pricing.output;
  return {
    inputTokens,
    outputTokens,
    totalTokens: usage.total_tokens || inputTokens + outputTokens,
    estimatedUsd: `$${cost.toFixed(6)}`,
  };
}

async function runOpenAiVisionTest() {
  if (!OPENAI_API_KEY || OPENAI_API_KEY === 'your_openai_api_key_here') {
    console.error('❌ Error: OPENAI_API_KEY is not configured.');
    console.error('   Set it in openai-vision-test/.env or as an environment variable.');
    process.exit(1);
  }

  const qpPath = process.argv[2] || path.join(__dirname, '..', 'sample_test_pdfs', 'Sample_Science_Question_Paper.pdf');
  const asPath = process.argv[3] || path.join(__dirname, '..', 'sample_test_pdfs', 'Sample_Science_Student_Answer_Sheet.pdf');

  if (!fs.existsSync(qpPath)) {
    console.error(`❌ Question paper not found: ${qpPath}`);
    process.exit(1);
  }
  if (!fs.existsSync(asPath)) {
    console.error(`❌ Answer sheet not found: ${asPath}`);
    process.exit(1);
  }

  console.log('===============================================');
  console.log('🔍 OpenAI Vision OCR Test (Responses API)');
  console.log(`📄 Question Paper : ${path.basename(qpPath)}`);
  console.log(`📝 Answer Sheet   : ${path.basename(asPath)}`);
  console.log(`🤖 Model          : ${MODEL}`);
  console.log('===============================================\n');

  const prompt = `
You are an academic handwriting OCR engine.
You are given:
1. The Question Paper PDF (for question numbers and context only).
2. The Student's Handwritten Answer Sheet PDF.

STRICT RULES:
- Extract ONLY the handwritten student answers; ignore printed questions, headers, and instructions.
- Match each extracted answer with its corresponding question number from the Question Paper.
- If any handwriting is smudged or unclear, flag it with [unclear: ...] instead of guessing.
- Do NOT assign or calculate any marks. This is an OCR-only extraction test.

Return ONLY valid JSON with this exact structure:
{
  "answers": [
    {
      "questionNumber": "string",
      "extractedAnswer": "string",
      "matchingStatus": "matched" | "partial_match" | "unmatched",
      "confidence": "high" | "medium" | "low",
      "uncertaintyNotes": "string | null"
    }
  ]
}
`;

  const payload = {
    model: MODEL,
    temperature: 0,
    input: [
      {
        role: 'user',
        content: [
          { type: 'input_text', text: prompt },
          {
            type: 'input_file',
            filename: path.basename(qpPath),
            file_data: fileToBase64DataUrl(qpPath, 'application/pdf'),
          },
          {
            type: 'input_file',
            filename: path.basename(asPath),
            file_data: fileToBase64DataUrl(asPath, 'application/pdf'),
          },
        ],
      },
    ],
    text: {
      format: { type: 'json_object' },
    },
  };

  const startTime = Date.now();

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify(payload),
    });

    const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(2);
    const data = await response.json();

    if (!response.ok) {
      const errCode = data?.error?.code || '';
      const errMsg = data?.error?.message || `HTTP ${response.status}`;

      if (response.status === 401) {
        throw new Error(`Invalid OpenAI API Key (401): ${errMsg}`);
      } else if (response.status === 402 || errCode === 'insufficient_quota') {
        throw new Error(`Insufficient OpenAI Credits / Quota (${response.status}): ${errMsg}`);
      } else if (response.status === 404 || errCode === 'model_not_found') {
        throw new Error(`Unsupported or unavailable model "${MODEL}" (${response.status}): ${errMsg}`);
      } else if (response.status === 429) {
        throw new Error(`OpenAI API Rate Limit exceeded (429): ${errMsg}`);
      }
      throw new Error(`OpenAI API Error (${response.status}): ${errMsg}`);
    }

    const rawText =
      data.output_text ||
      data.output?.flatMap((o) => o.content || []).find((c) => c.type === 'output_text')?.text ||
      '';

    const parsed = JSON.parse(rawText);
    const costInfo = estimateCost(MODEL, data.usage);

    console.log('✅ Extraction Completed!');
    console.log(`⏱️  Processing Time : ${elapsedSec}s`);
    if (costInfo) {
      console.log(`📊 Token Usage     : ${costInfo.inputTokens} input + ${costInfo.outputTokens} output = ${costInfo.totalTokens} total`);
      console.log(`💰 Estimated Cost  : ${costInfo.estimatedUsd}`);
    }
    console.log('\n📋 Structured JSON Output:');
    console.log(JSON.stringify(parsed, null, 2));
  } catch (err) {
    console.error(`\n❌ Test Failed: ${err.message}`);
    process.exit(1);
  }
}

runOpenAiVisionTest();
