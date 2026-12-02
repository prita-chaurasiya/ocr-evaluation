const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const {
  extractQuestions,
  extractHandwrittenAnswers,
  evaluateSingleAnswer,
  evaluateAllAnswers,
  verifyApiKey,
} = require('./services/geminiService');

const {
  startParseJob,
  getJobStatus,
  getJobResults,
  parseDocumentWaitUntilComplete,
} = require('./services/sarvamService');

const {
  extractQuestionsFromSarvamPages,
  extractAnswersFromSarvamPages,
  evaluateSarvamAnswers,
} = require('./services/sarvamBenchmarkService');

const app = express();
const PORT = process.env.PORT || 5000;


const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware
app.use(cors({
  origin: '*', // Allow all origins for dev / Render / Vercel
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-gemini-api-key', 'x-sarvam-api-key'],
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve uploaded files statically for previews
app.use('/uploads', express.static(uploadsDir));

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedMimes = [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/jpg',
  ];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}. Please upload a PDF or Image (JPEG, PNG, WebP).`), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter,
});

/**
 * Helper to get API key from request header or body or env
 */
function getApiKey(req) {
  return req.headers['x-gemini-api-key'] || req.body?.apiKey || process.env.GEMINI_API_KEY;
}

/**
 * Helper to get Sarvam API key from header, body, or env
 */
function getSarvamApiKey(req) {
  return req.headers['x-sarvam-api-key'] || req.body?.sarvamApiKey || process.env.SARVAM_API_KEY;
}

// Health Check
app.get('/api/health', (req, res) => {
  const hasEnvKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here');
  const hasSarvamKey = Boolean(process.env.SARVAM_API_KEY && process.env.SARVAM_API_KEY !== 'your_sarvam_api_key_here' && process.env.SARVAM_API_KEY.trim() !== '');
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    geminiConfigured: hasEnvKey,
    sarvamConfigured: hasSarvamKey,
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  });
});

// Verify Gemini API Key
app.post('/api/verify-api-key', async (req, res) => {
  const apiKey = getApiKey(req);
  if (!apiKey) {
    return res.status(400).json({ success: false, message: 'No Gemini API key provided' });
  }

  const result = await verifyApiKey(apiKey);
  if (result.valid) {
    return res.json({ success: true, message: 'Gemini API key is valid!' });
  } else {
    return res.status(400).json({ success: false, message: 'Invalid API key: ' + result.error });
  }
});

// Extract Questions from Question Paper (with optional Teacher's Answer Key)
const qpUpload = upload.fields([
  { name: 'questionPaper', maxCount: 1 },
  { name: 'answerKey', maxCount: 1 },
]);

app.post('/api/extract-questions', (req, res, next) => {
  qpUpload(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
}, async (req, res) => {
  try {
    const apiKey = getApiKey(req);
    const textInput = req.body.textInput;
    const qpFile = req.files?.['questionPaper']?.[0] || req.file;
    const akFile = req.files?.['answerKey']?.[0];

    if (!qpFile && !textInput) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a Question Paper PDF/image or provide question text.',
      });
    }

    let fileBuffer = null;
    let mimeType = null;
    let fileInfo = null;

    if (qpFile) {
      fileBuffer = fs.readFileSync(qpFile.path);
      mimeType = qpFile.mimetype;
      fileInfo = {
        filename: qpFile.filename,
        originalName: qpFile.originalname,
        size: qpFile.size,
        mimeType: qpFile.mimetype,
        url: `/uploads/${qpFile.filename}`,
      };
    }

    let answerKeyBuffer = null;
    let answerKeyMimeType = null;
    let answerKeyInfo = null;

    if (akFile) {
      answerKeyBuffer = fs.readFileSync(akFile.path);
      answerKeyMimeType = akFile.mimetype;
      answerKeyInfo = {
        filename: akFile.filename,
        originalName: akFile.originalname,
        size: akFile.size,
        mimeType: akFile.mimetype,
        url: `/uploads/${akFile.filename}`,
      };
      console.log(`📑 Teacher's Answer Key provided: "${akFile.originalname}" (${akFile.size} bytes)`);
    }

    const extractionResult = await extractQuestions({
      fileBuffer,
      mimeType,
      answerKeyBuffer,
      answerKeyMimeType,
      textInput,
      apiKey,
      modelName: req.body.modelName,
    });

    res.json({
      success: true,
      data: extractionResult,
      fileInfo,
      answerKeyInfo,
    });
  } catch (err) {
    console.error('Error extracting questions:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to extract questions from question paper',
    });
  }
});

// Extract Handwritten Answers from Student Answer Sheet
app.post('/api/extract-answers', upload.single('answerSheet'), async (req, res) => {
  try {
    const apiKey = getApiKey(req);
    const file = req.file;
    let questions = [];

    if (req.body.questions) {
      try {
        questions = typeof req.body.questions === 'string'
          ? JSON.parse(req.body.questions)
          : req.body.questions;
      } catch (e) {
        console.warn('Could not parse questions JSON:', e);
      }
    }

    if (!file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload the student handwritten answer sheet PDF or image.',
      });
    }

    const fileBuffer = fs.readFileSync(file.path);
    const fileInfo = {
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
      url: `/uploads/${file.filename}`,
    };

    const extractionResult = await extractHandwrittenAnswers({
      fileBuffer,
      mimeType: file.mimetype,
      questions,
      apiKey,
      modelName: req.body.modelName,
    });

    res.json({
      success: true,
      data: extractionResult,
      fileInfo,
    });
  } catch (err) {
    console.error('Error extracting handwritten answers:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to extract handwritten answers via OCR',
    });
  }
});

// Evaluate Single Answer
app.post('/api/evaluate-single', async (req, res) => {
  try {
    const apiKey = getApiKey(req);
    const { question, studentAnswer, maxMarks, markingCriteria, referenceAnswer, modelName } = req.body;

    if (!question) {
      return res.status(400).json({ success: false, message: 'Question object is required' });
    }

    const result = await evaluateSingleAnswer({
      question,
      studentAnswer,
      maxMarks: Number(maxMarks) || Number(question.maxMarks) || 5,
      markingCriteria: markingCriteria || question.markingCriteria,
      referenceAnswer: referenceAnswer || question.referenceAnswer,
      apiKey,
      modelName,
    });

    res.json({ success: true, data: result });
  } catch (err) {
    console.error('Error in evaluate-single:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to evaluate answer',
    });
  }
});

// Evaluate All Answers in Bulk
app.post('/api/evaluate-all', async (req, res) => {
  try {
    const apiKey = getApiKey(req);
    const { questions, answers, studentDetails, modelName } = req.body;

    if (!questions || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Questions array is required and must not be empty.',
      });
    }

    const evaluations = await evaluateAllAnswers({
      questions,
      answers: answers || [],
      apiKey,
      modelName,
    });

    // Compute summary metrics
    const totalMaxMarks = evaluations.reduce((sum, item) => sum + (Number(item.maxMarks) || 0), 0);
    const totalSuggestedMarks = evaluations.reduce((sum, item) => sum + (Number(item.suggestedMarks) || 0), 0);
    const totalAwardedMarks = evaluations.reduce((sum, item) => sum + (Number(item.teacherAwardedMarks) || 0), 0);
    const totalWords = evaluations.reduce((sum, item) => sum + (Number(item.wordCount) || 0), 0);
    const percentage = totalMaxMarks > 0 ? ((totalAwardedMarks / totalMaxMarks) * 100).toFixed(1) : 0;

    const summary = {
      totalQuestions: evaluations.length,
      totalMaxMarks,
      totalSuggestedMarks: Math.round(totalSuggestedMarks * 10) / 10,
      totalAwardedMarks: Math.round(totalAwardedMarks * 10) / 10,
      percentage: Number(percentage),
      totalWords,
      studentDetails: studentDetails || {},
      evaluatedAt: new Date().toISOString(),
    };

    res.json({
      success: true,
      evaluations,
      summary,
    });
  } catch (err) {
    console.error('Error evaluating answers:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to evaluate answers',
    });
  }
});

// ==========================================
// SARVAM AI DOCUMENT AI PARSE ENDPOINTS
// ==========================================

// Verify Sarvam API Key
app.post('/api/sarvam/verify-key', async (req, res) => {
  try {
    const key = getSarvamApiKey(req);
    if (!key || key === 'your_sarvam_api_key_here') {
      return res.status(400).json({ success: false, message: 'No Sarvam API key provided' });
    }
    // Check key by making a lightweight request or checking format
    const checkRes = await fetch('https://api.sarvam.ai/doc-ai/v1/job/dummy-check-id/status', {
      headers: { 'api-subscription-key': key.trim() },
    });
    // 401 or 403 means bad key; 404 means key is authenticated but job doesn't exist (which confirms key is valid!)
    if (checkRes.status === 401 || checkRes.status === 403) {
      return res.status(401).json({ success: false, message: 'Invalid Sarvam API key (Unauthorized / Forbidden).' });
    }
    return res.json({ success: true, message: 'Sarvam API key authenticated successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to verify Sarvam key: ' + err.message });
  }
});

// Single-call End-to-End Sarvam Document Parse
// Uploads PDF, waits for async processing, and returns page-wise extracted text
app.post('/api/sarvam/parse', upload.single('answerSheet'), async (req, res) => {
  try {
    const apiKey = getSarvamApiKey(req);
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a handwritten answer sheet PDF for Sarvam Document AI parsing.',
      });
    }

    const fileBuffer = fs.readFileSync(file.path);
    const language = req.body.language || 'en-IN'; // 'en-IN' for English, 'hi-IN' for Hindi
    const contentType = req.body.contentType || 'handwritten'; // 'handwritten' or 'mixed'

    console.log(`📥 [Sarvam Parse Route] Received file "${file.originalname}" (${file.size} bytes). Language: ${language}`);

    const parseResults = await parseDocumentWaitUntilComplete({
      fileBuffer,
      filename: file.originalname,
      language,
      contentType,
      apiKey,
      pollIntervalMs: 2000,
      maxWaitMs: 240000, // 4 mins
    });

    res.json({
      success: true,
      data: parseResults,
      fileInfo: {
        filename: file.filename,
        originalName: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
        url: `/uploads/${file.filename}`,
      },
    });
  } catch (err) {
    console.error('❌ Error in Sarvam Document Parse route:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to parse document with Sarvam Document AI',
    });
  }
});

// Step 1: Submit Sarvam Parse Job asynchronously
app.post('/api/sarvam/job/start', upload.single('answerSheet'), async (req, res) => {
  try {
    const apiKey = getSarvamApiKey(req);
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a PDF document for Sarvam parsing.',
      });
    }

    const fileBuffer = fs.readFileSync(file.path);
    const language = req.body.language || 'en-IN';
    const contentType = req.body.contentType || 'handwritten';

    const job = await startParseJob({
      fileBuffer,
      filename: file.originalname,
      language,
      contentType,
      outputFormat: 'json',
      apiKey,
    });

    res.json({
      success: true,
      jobId: job.jobId,
      status: job.status,
      fileInfo: {
        filename: file.filename,
        originalName: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
        url: `/uploads/${file.filename}`,
      },
    });
  } catch (err) {
    console.error('❌ Error starting Sarvam parse job:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to start Sarvam parse job',
    });
  }
});

// Step 2: Poll Sarvam Parse Job Status
app.get('/api/sarvam/job/:jobId/status', async (req, res) => {
  try {
    const apiKey = getSarvamApiKey(req);
    const { jobId } = req.params;

    const statusObj = await getJobStatus(jobId, apiKey);
    res.json({
      success: true,
      ...statusObj,
    });
  } catch (err) {
    console.error(`❌ Error fetching Sarvam job status for ${req.params.jobId}:`, err);
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to fetch Sarvam job status',
    });
  }
});

// Step 3: Fetch Sarvam Parse Job Results
app.get('/api/sarvam/job/:jobId/results', async (req, res) => {
  try {
    const apiKey = getSarvamApiKey(req);
    const { jobId } = req.params;

    const results = await getJobResults(jobId, apiKey);
    res.json({
      success: true,
      data: results,
    });
  } catch (err) {
    console.error(`❌ Error fetching Sarvam job results for ${req.params.jobId}:`, err);
    const statusCode = err.message && err.message.includes('still running') ? 409 : 500;
    res.status(statusCode).json({
      success: false,
      message: err.message || 'Failed to fetch Sarvam job results',
    });
  }
});

// Isolated Sarvam Vision OCR Benchmark: Question Paper + Handwritten Answer Sheet
const sarvamBenchmarkUpload = upload.fields([
  { name: 'questionPaper', maxCount: 1 },
  { name: 'answerSheet', maxCount: 1 },
]);

app.post('/api/sarvam/benchmark', (req, res, next) => {
  sarvamBenchmarkUpload(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
}, async (req, res) => {
  try {
    const apiKey = getSarvamApiKey(req);
    const qpFile = req.files?.['questionPaper']?.[0];
    const asFile = req.files?.['answerSheet']?.[0];

    if (!qpFile || !asFile) {
      return res.status(400).json({
        success: false,
        message: 'Please upload both Question Paper PDF and Student Answer Sheet PDF.',
      });
    }

    const language = req.body.language || 'en-IN';
    let referenceMap = {};
    if (req.body.referenceAnswers) {
      try {
        referenceMap = typeof req.body.referenceAnswers === 'string'
          ? JSON.parse(req.body.referenceAnswers)
          : req.body.referenceAnswers;
      } catch (e) {
        referenceMap = {};
      }
    }

    const qpBuffer = fs.readFileSync(qpFile.path);
    const asBuffer = fs.readFileSync(asFile.path);

    // Run Sarvam Document Parse on both PDFs independently
    const [qpParse, asParse] = await Promise.all([
      parseDocumentWaitUntilComplete({
        fileBuffer: qpBuffer,
        filename: qpFile.originalname,
        language,
        contentType: 'mixed',
        apiKey,
        pollIntervalMs: 2000,
        maxWaitMs: 240000,
      }),
      parseDocumentWaitUntilComplete({
        fileBuffer: asBuffer,
        filename: asFile.originalname,
        language,
        contentType: 'handwritten',
        apiKey,
        pollIntervalMs: 2000,
        maxWaitMs: 240000,
      }),
    ]);

    const questions = extractQuestionsFromSarvamPages(qpParse.pages || []);
    const answers = extractAnswersFromSarvamPages(asParse.pages || [], questions);
    const evaluations = evaluateSarvamAnswers(questions, answers, referenceMap);

    res.json({
      success: true,
      data: {
        questionPaperJobId: qpParse.jobId,
        answerSheetJobId: asParse.jobId,
        questionPaperRawPages: qpParse.pages || [],
        answerSheetRawPages: asParse.pages || [],
        questions,
        answers,
        evaluations,
      },
    });
  } catch (err) {
    console.error('❌ Error in /api/sarvam/benchmark:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to run Sarvam Vision OCR Benchmark',
    });
  }
});

// Re-evaluate Sarvam answers when teacher edits text or adds reference answers
app.post('/api/sarvam/re-evaluate', (req, res) => {
  try {
    const { questions = [], answers = [], referenceMap = {} } = req.body;
    const evaluations = evaluateSarvamAnswers(questions, answers, referenceMap);
    res.json({ success: true, evaluations });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Isolated OpenAI Vision OCR Test (Responses API)
const openAiTestUpload = upload.fields([
  { name: 'questionPaper', maxCount: 1 },
  { name: 'answerSheet', maxCount: 1 },
]);

app.post('/api/openai/vision-test', (req, res, next) => {
  openAiTestUpload(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
}, async (req, res) => {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey === 'your_openai_api_key_here') {
      return res.status(400).json({
        success: false,
        message: 'OPENAI_API_KEY is not configured in server/.env.',
      });
    }

    const qpFile = req.files?.['questionPaper']?.[0];
    const asFile = req.files?.['answerSheet']?.[0];
    if (!qpFile || !asFile) {
      return res.status(400).json({
        success: false,
        message: 'Please upload both Question Paper PDF and Student Answer Sheet PDF.',
      });
    }

    const model = req.body.model || process.env.OPENAI_MODEL || 'gpt-4.1-mini';
    const qpBase64 = fs.readFileSync(qpFile.path).toString('base64');
    const asBase64 = fs.readFileSync(asFile.path).toString('base64');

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

    const startTime = Date.now();
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        input: [
          {
            role: 'user',
            content: [
              { type: 'input_text', text: prompt },
              {
                type: 'input_file',
                filename: qpFile.originalname,
                file_data: `data:${qpFile.mimetype || 'application/pdf'};base64,${qpBase64}`,
              },
              {
                type: 'input_file',
                filename: asFile.originalname,
                file_data: `data:${asFile.mimetype || 'application/pdf'};base64,${asBase64}`,
              },
            ],
          },
        ],
        text: { format: { type: 'json_object' } },
      }),
    });

    const elapsedSec = Number(((Date.now() - startTime) / 1000).toFixed(2));
    const data = await response.json();

    if (!response.ok) {
      const errMsg = data?.error?.message || `OpenAI API Error (${response.status})`;
      return res.status(response.status).json({ success: false, message: errMsg });
    }

    const rawText =
      data.output_text ||
      data.output?.flatMap((o) => o.content || []).find((c) => c.type === 'output_text')?.text ||
      '{}';
    const parsed = JSON.parse(rawText);

    const pricing = {
      'gpt-4.1-mini': { input: 0.40, output: 1.60 },
      'gpt-4.1': { input: 2.00, output: 8.00 },
      'gpt-4o-mini': { input: 0.15, output: 0.60 },
      'gpt-4o': { input: 2.50, output: 10.00 },
    }[model] || { input: 0.40, output: 1.60 };

    const inputTokens = data.usage?.input_tokens || 0;
    const outputTokens = data.usage?.output_tokens || 0;
    const estimatedUsd = `$${((inputTokens / 1_000_000) * pricing.input + (outputTokens / 1_000_000) * pricing.output).toFixed(6)}`;

    res.json({
      success: true,
      data: {
        model,
        elapsedSec,
        usage: {
          inputTokens,
          outputTokens,
          totalTokens: data.usage?.total_tokens || inputTokens + outputTokens,
          estimatedUsd,
        },
        answers: parsed.answers || [],
      },
    });
  } catch (err) {
    console.error('❌ Error in /api/openai/vision-test:', err);
    res.status(500).json({ success: false, message: err.message || 'OpenAI Vision test failed' });
  }
});

// Delete uploaded file
app.post('/api/delete-upload', (req, res) => {
  const { filename } = req.body;
  if (!filename) return res.status(400).json({ success: false, message: 'Filename required' });

  // Safe file removal within uploadsDir
  const safeFilename = path.basename(filename);
  const targetPath = path.join(uploadsDir, safeFilename);

  if (fs.existsSync(targetPath)) {
    try {
      fs.unlinkSync(targetPath);
      res.json({ success: true, message: 'File deleted' });
    } catch (e) {
      res.status(500).json({ success: false, message: 'Error deleting file: ' + e.message });
    }
  } else {
    res.json({ success: true, message: 'File already removed' });
  }
});

// Global JSON Error Handler (Prevents Express from ever returning HTML <!DOCTYPE>)
app.use((err, req, res, next) => {
  console.error('Express Server Error:', err);
  const statusCode = err.status || err.statusCode || (err.name === 'MulterError' ? 400 : 500);
  res.status(statusCode).json({
    success: false,
    message: err.message || 'An unexpected server error occurred',
    code: err.code || null,
  });
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`🚀 Exam Evaluation Backend running on port ${PORT}`);
  console.log(`📡 Local API: http://localhost:${PORT}/api/health`);
  console.log(`📂 Uploads directory: ${uploadsDir}`);
  console.log(`===============================================`);
});
