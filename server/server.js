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
  allowedHeaders: ['Content-Type', 'Authorization', 'x-gemini-api-key'],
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

// Health Check
app.get('/api/health', (req, res) => {
  const hasEnvKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here');
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    geminiConfigured: hasEnvKey,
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

// Extract Questions from Question Paper
app.post('/api/extract-questions', upload.single('questionPaper'), async (req, res) => {
  try {
    const apiKey = getApiKey(req);
    const textInput = req.body.textInput;
    const file = req.file;

    if (!file && !textInput) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a Question Paper PDF/image or provide question text.',
      });
    }

    let fileBuffer = null;
    let mimeType = null;
    let fileInfo = null;

    if (file) {
      fileBuffer = fs.readFileSync(file.path);
      mimeType = file.mimetype;
      fileInfo = {
        filename: file.filename,
        originalName: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
        url: `/uploads/${file.filename}`,
      };
    }

    const extractionResult = await extractQuestions({
      fileBuffer,
      mimeType,
      textInput,
      apiKey,
      modelName: req.body.modelName,
    });

    res.json({
      success: true,
      data: extractionResult,
      fileInfo,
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

// Start Express Server
app.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`🚀 Exam Evaluation Backend running on port ${PORT}`);
  console.log(`📡 Local API: http://localhost:${PORT}/api/health`);
  console.log(`📂 Uploads directory: ${uploadsDir}`);
  console.log(`===============================================`);
});
