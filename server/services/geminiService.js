const { GoogleGenerativeAI } = require('@google/generative-ai');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

let jsonrepair;
try {
  jsonrepair = require('jsonrepair').jsonrepair;
} catch (e) {
  jsonrepair = null;
}

const CACHE_DIR = path.join(__dirname, '..', 'cache');
if (!fs.existsSync(CACHE_DIR)) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
}

function computeHash(parts) {
  const hash = crypto.createHash('sha256');
  for (const p of parts) {
    if (p === null || p === undefined) continue;
    if (Buffer.isBuffer(p)) {
      hash.update(p);
    } else if (typeof p === 'string') {
      hash.update(p);
    } else {
      hash.update(JSON.stringify(p));
    }
  }
  return hash.digest('hex');
}

function getCached(namespace, key) {
  try {
    const file = path.join(CACHE_DIR, `${namespace}_${key}.json`);
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    }
  } catch (e) {}
  return null;
}

function setCached(namespace, key, data) {
  try {
    const file = path.join(CACHE_DIR, `${namespace}_${key}.json`);
    fs.writeFileSync(file, JSON.stringify(data));
  } catch (e) {}
}

/**
 * List of high-speed multimodal models for automatic failover / fallback
 */
const FALLBACK_MODELS = [
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite-preview',
  'gemini-2.5-flash',
];

/**
 * Get pool of API keys (supports comma-separated GEMINI_API_KEYS or single GEMINI_API_KEY)
 */
function getKeyPool(providedKey) {
  const keys = [];
  if (providedKey && providedKey.trim() && providedKey !== 'your_gemini_api_key_here') {
    keys.push(...providedKey.split(',').map((k) => k.trim()).filter(Boolean));
  }
  if (process.env.GEMINI_API_KEYS) {
    keys.push(...process.env.GEMINI_API_KEYS.split(',').map((k) => k.trim()).filter(Boolean));
  }
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here') {
    keys.push(process.env.GEMINI_API_KEY.trim());
  }
  return [...new Set(keys)].filter((k) => k.length > 10);
}

/**
 * Clean, repair, and parse JSON response from Gemini
 */
function cleanAndParseJSON(rawText) {
  if (!rawText) return null;
  let text = rawText.trim();

  // Strip markdown code fences if present
  if (text.startsWith('```json')) {
    text = text.substring(7);
  } else if (text.startsWith('```')) {
    text = text.substring(3);
  }
  if (text.endsWith('```')) {
    text = text.substring(0, text.length - 3);
  }
  text = text.trim();

  // 1. Try direct standard parse
  try {
    return JSON.parse(text);
  } catch (err) {
    // Continue to regex cleaning and repair
  }

  // 2. Fix dangling quotes immediately after numbers (e.g. "marks": 6" -> "marks": 6)
  text = text.replace(/:\s*(\d+(?:\.\d+)?)"(?=\s*[,}\]])/g, ': $1');

  // 3. Fix trailing commas before } or ]
  text = text.replace(/,\s*([}\]])/g, '$1');

  try {
    return JSON.parse(text);
  } catch (err) {
    // Continue
  }

  // 4. Try jsonrepair on the whole text
  if (jsonrepair) {
    try {
      const repaired = jsonrepair(text);
      return JSON.parse(repaired);
    } catch (e) {
      // Continue
    }
  }

  // 5. Extract substring between first { and last }
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    const sub = text.substring(firstBrace, lastBrace + 1);
    try {
      return JSON.parse(sub);
    } catch (e) {
      if (jsonrepair) {
        try {
          return JSON.parse(jsonrepair(sub));
        } catch (e2) {}
      }
    }
  }

  // 6. Extract substring between first [ and last ]
  const firstSquare = text.indexOf('[');
  const lastSquare = text.lastIndexOf(']');
  if (firstSquare !== -1 && lastSquare !== -1 && lastSquare > firstSquare) {
    const sub = text.substring(firstSquare, lastSquare + 1);
    try {
      return JSON.parse(sub);
    } catch (e) {
      if (jsonrepair) {
        try {
          return JSON.parse(jsonrepair(sub));
        } catch (e2) {}
      }
    }
  }

  console.error('Failed to parse JSON from Gemini response. Raw output:', text);
  throw new Error('AI returned an invalid JSON structure: Expected valid JSON object');
}

/**
 * Robust execution with Key Rotation AND Model Failover
 * (Automatically switches key/model if 429 quota or 503 is encountered)
 */
async function generateWithFallback({ apiKey, requestedModel, contents, responseMimeType = 'application/json' }) {
  const keys = getKeyPool(apiKey);
  if (keys.length === 0) {
    throw new Error('Gemini API key is not configured. Please provide a valid API key in settings or .env');
  }

  const preferred = requestedModel || process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite-preview';
  const modelsToTry = [
    preferred,
    ...FALLBACK_MODELS.filter((m) => m !== preferred),
  ];

  let lastError = null;

  // Try across available keys in pool
  for (let kIdx = 0; kIdx < keys.length; kIdx++) {
    const currentKey = keys[kIdx];
    const genAI = new GoogleGenerativeAI(currentKey);

    // Try across models
    for (const m of modelsToTry) {
      try {
        console.log(`🤖 Invoking Gemini model: ${m} (Key #${kIdx + 1}/${keys.length})...`);
        const model = genAI.getGenerativeModel({
          model: m,
          generationConfig: {
            temperature: 0,
            responseMimeType,
          },
        });

        const result = await model.generateContent(contents);
        console.log(`✅ Success with Gemini model: ${m}`);
        return result;
      } catch (err) {
        console.warn(`⚠️ Model ${m} with Key #${kIdx + 1} error: ${err.message}. Switching to next model...`);
        lastError = err;
        // Automatically try next fallback model for quota (429), busy (503), deprecated (404), or transient fetch errors
        continue;
      }
    }
  }

  if (lastError && lastError.message.includes('429')) {
    throw new Error(
      'Daily Free Tier Gemini quota (20 requests/day per key) reached. To make it UNLIMITED: attach billing in Google AI Studio / Google Cloud (Pay-as-you-go), OR add another free key in server/.env (e.g. GEMINI_API_KEYS=key1,key2).'
    );
  }

  throw lastError;
}

/**
 * Convert file buffer to Gemini inlineData Part
 */
function bufferToGenerativePart(buffer, mimeType) {
  return {
    inlineData: {
      data: buffer.toString('base64'),
      mimeType: mimeType || 'application/pdf',
    },
  };
}

/**
 * Step 1: UNIVERSAL QUESTION PAPER EXTRACTION
 * Works for ANY subject, ANY total marks, ANY question structure (School, College, Competitive)
 * Supports optional Teacher's Answer Key / Model Answers / Marking Scheme PDF/Image
 */
async function extractQuestions({
  fileBuffer,
  mimeType,
  answerKeyBuffer,
  answerKeyMimeType,
  textInput,
  apiKey,
  modelName,
}) {
  const prompt = `
You are a Universal Academic Examination Paper Analyzer.
Analyze the provided Question Paper document (and optional Teacher's Answer Key / Marking Scheme) or raw text and extract ALL examination questions, regardless of subject, academic level, or marks scheme.

UNIVERSAL EXTRACTION RULES:
1. ANY SUBJECT: Handles all subjects (Languages like English, Hindi; Sciences like Physics, Chemistry, Biology; Mathematics; Social Sciences; Engineering; Medical; Commerce; Law; etc.).
2. ANY TOTAL MARKS & SCALE: Read maximum marks accurately for each question (e.g., 0.5, 1, 2, 3, 4, 5, 6, 8, 10, 15, 20 marks). The sum of all questions must strictly equal the actual total paper marks printed on the paper (e.g. 80 marks, 100 marks, etc.).
3. PRESERVE QUESTION NUMBERS & STRUCTURE: Extract questions exactly as labeled on the paper (e.g., "1", "Q1", "1(a)", "Section B - 3", "Part A - Question 4(i)").
4. INTERNAL CHOICES ("OR" QUESTIONS): When a question contains an internal choice (e.g. "Attempt ANY ONE of the following: (A) or (B) [6 marks]"), DO NOT extract A and B as separate questions with separate marks. Keep it as ONE question with maxMarks set to the single choice weight (e.g. 6 marks), and place options inside subQuestions. Do NOT inflate the total paper marks with optional alternatives!
5. PASSAGE-BASED / SECTIONAL QUESTIONS: For reading comprehension passages or case studies (e.g. Q1 with 10 subquestions of 1 mark each), set question maxMarks to the overall question marks (e.g. 10) and capture the individual items in subQuestions.
6. TEACHER'S ANSWER KEY & MODEL ANSWERS:
   - If an official Answer Key / Marking Scheme document is attached alongside the question paper, extract the EXACT official model answers into "referenceAnswer" and the official grading criteria/rubric into "markingCriteria" for each corresponding question!
   - When populated from the teacher's answer key, set "missingCriteriaFlag": false.
   - If no answer key is attached, extract rubrics if printed or provide curriculum-standard model answers.
7. PAGE NUMBERS: Record which page each question appears on.

Return ONLY a JSON object with this exact schema:
{
  "examMetadata": {
    "examTitle": string | null,
    "subject": string | null,
    "grade": string | null,
    "totalMarks": number | null,
    "instructions": string | null
  },
  "questions": [
    {
      "id": string,
      "questionNumber": string,
      "questionText": string,
      "maxMarks": number,
      "subQuestions": [
        {
          "subNumber": string,
          "text": string,
          "marks": number | null
        }
      ],
      "markingCriteria": string | null,
      "referenceAnswer": string | null,
      "pageNumber": number | string,
      "missingMarksFlag": boolean,
      "missingCriteriaFlag": boolean,
      "notes": string | null
    }
  ]
}
`;

  const cacheKey = computeHash(['v1', fileBuffer, answerKeyBuffer, textInput]);
  const cached = getCached('qp', cacheKey);
  if (cached) {
    console.log('⚡ Returning cached Question Paper extraction');
    return cached;
  }

  const contents = [];
  if (fileBuffer) {
    contents.push({ text: "DOCUMENT 1: Official Examination Question Paper (PDF/Image):" });
    contents.push(bufferToGenerativePart(fileBuffer, mimeType));
  }
  if (answerKeyBuffer) {
    contents.push({ text: "DOCUMENT 2: Teacher's Official Answer Key / Model Answers / Marking Scheme:" });
    contents.push(bufferToGenerativePart(answerKeyBuffer, answerKeyMimeType));
  }
  if (textInput) {
    contents.push({ text: `Additional / Raw text from Question Paper or Answer Key:\n${textInput}` });
  }
  contents.push({ text: prompt });

  try {
    const result = await generateWithFallback({
      apiKey,
      requestedModel: modelName,
      contents,
    });
    const responseText = result.response.text();
    const parsed = cleanAndParseJSON(responseText);

    if (!parsed.questions || !Array.isArray(parsed.questions)) {
      parsed.questions = [];
    }

    function stringifyValue(val) {
      if (!val) return null;
      if (typeof val === 'string') return val;
      if (Array.isArray(val)) {
        return val.map((item) => (typeof item === 'object' ? JSON.stringify(item) : String(item))).join('\n');
      }
      if (typeof val === 'object') {
        return Object.entries(val)
          .map(([k, v]) => `[${k}]: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
          .join('\n\n');
      }
      return String(val);
    }

    parsed.questions = parsed.questions.map((q, idx) => ({
      id: q.id || `q_${idx + 1}`,
      questionNumber: q.questionNumber || `Q${idx + 1}`,
      questionText: typeof q.questionText === 'object' ? JSON.stringify(q.questionText) : (q.questionText || ''),
      maxMarks: typeof q.maxMarks === 'number' && !isNaN(q.maxMarks) ? q.maxMarks : (q.missingMarksFlag ? 5 : 5),
      subQuestions: Array.isArray(q.subQuestions) ? q.subQuestions : [],
      markingCriteria: stringifyValue(q.markingCriteria),
      referenceAnswer: stringifyValue(q.referenceAnswer),
      pageNumber: q.pageNumber || 1,
      missingMarksFlag: Boolean(q.missingMarksFlag),
      missingCriteriaFlag: Boolean(q.missingCriteriaFlag || (!q.markingCriteria && !q.referenceAnswer)),
      fromAnswerKey: Boolean(answerKeyBuffer && (q.referenceAnswer || q.markingCriteria)),
      notes: q.notes || null,
    }));

    // Deterministically merge split internal-choice ("OR") questions (e.g. 4A & 4B -> 4)
    // so total marks are never inflated beyond the paper's actual total.
    const mergedQuestions = [];
    const seenBase = new Map();

    for (const q of parsed.questions) {
      const numStr = String(q.questionNumber || '').trim();
      const baseMatch = numStr.match(/^(?:Q\.?\s*)?(\d+)\s*[A-Za-z]?$/i);
      const baseKey = baseMatch ? baseMatch[1] : null;

      if (baseKey && seenBase.has(baseKey)) {
        const existing = seenBase.get(baseKey);
        existing.questionNumber = baseKey;
        existing.questionText = `${existing.questionText}\n\nOR\n\n${q.questionText}`.trim();
        if (q.referenceAnswer) {
          existing.referenceAnswer = existing.referenceAnswer
            ? `${existing.referenceAnswer}\n\nOR\n\n${q.referenceAnswer}`
            : q.referenceAnswer;
        }
        if (q.markingCriteria && !existing.markingCriteria) {
          existing.markingCriteria = q.markingCriteria;
        }
        if (Array.isArray(q.subQuestions) && q.subQuestions.length > 0) {
          existing.subQuestions = [...existing.subQuestions, ...q.subQuestions];
        }
      } else {
        if (baseKey) seenBase.set(baseKey, q);
        mergedQuestions.push(q);
      }
    }
    parsed.questions = mergedQuestions;

    parsed.hasAnswerKey = Boolean(answerKeyBuffer);
    setCached('qp', cacheKey, parsed);

    return parsed;
  } catch (err) {
    console.error('Error in extractQuestions:', err);
    throw err;
  }
}

/**
 * Step 2: UNIVERSAL HANDWRITING OCR
 * Reads student handwriting in any subject, style, or academic level
 */
async function extractHandwrittenAnswers({ fileBuffer, mimeType, questions = [], apiKey, modelName }) {
  const questionsContext = questions.map((q) => ({
    questionNumber: q.questionNumber,
    questionText: q.questionText,
    maxMarks: q.maxMarks,
  }));

  const prompt = `
You are a Universal Academic Handwriting OCR Engine.
Transcribe the student's handwritten responses from the provided examination answer sheet (PDF or image).

UNIVERSAL OCR GUIDELINES:
1. TARGET ONLY STUDENT HANDWRITING: Transcribe student handwritten answers. Ignore printed test instructions, sheet borders, school headers, or examiner stamps.
2. PRESERVE AUTHENTIC STUDENT WORDING: Keep the student's exact vocabulary, spelling, grammatical phrasing, scientific equations, formulas, numerical steps, and explanations. Do not alter or summarize.
3. MULTI-SUBJECT READINESS: Supports all subjects (Language essays, Science explanations & formulas, Maths workings, Social Studies, Law arguments, etc.).
4. STRICT QUESTION MATCHING & SUBQUESTION AGGREGATION:
   - Match and assign the transcribed answers directly to the EXACT "questionNumber" values in the "Provided question list for reference".
   - If the student answered sub-parts (e.g. 1(i), 1(ii), 1(iii)... or 1a, 1b...), transcribe ALL of those parts under that single question number (e.g. "1"), labeling each part clearly inside the studentAnswer text (e.g. "[1(i)] ...\n\n[1(ii)] ...").
   - If a question had internal choices (e.g. Question 5 or Question 10/11 A or B), map whichever option the student attempted to that exact questionNumber from the provided list.
5. UNCLEAR HANDWRITING: If any word, equation, or phrase is smudged or ambiguous, transcribe the closest interpretation enclosed in [unclear: ...], e.g. "The law states that [unclear: pressure] is constant". Also add to the "unclearSegments" array so the examiner can review.
6. PAGE NUMBERS & WORD COUNT: Record sheet page numbers and count words per answer.

Provided question list for reference:
${JSON.stringify(questionsContext, null, 2)}

Return ONLY a JSON object with this exact schema:
{
  "answers": [
    {
      "questionNumber": string,
      "studentAnswer": string,
      "pageNumbers": number[],
      "legibility": "clear" | "partially_clear" | "unclear",
      "unclearSegments": string[],
      "isNumberInferred": boolean,
      "wordCount": number,
      "confidenceScore": number
    }
  ],
  "unassignedAnswers": [
    {
      "transcribedText": string,
      "pageNumber": number,
      "note": string
    }
  ],
  "generalObservation": string
}
`;

  const cacheKey = computeHash(['v1', fileBuffer, questionsContext]);
  const cached = getCached('ocr', cacheKey);
  if (cached) {
    console.log('⚡ Returning cached Handwritten OCR extraction');
    return cached;
  }

  const contents = [
    bufferToGenerativePart(fileBuffer, mimeType),
    { text: prompt },
  ];

  try {
    const result = await generateWithFallback({
      apiKey,
      requestedModel: modelName,
      contents,
    });
    const responseText = result.response.text();
    const parsed = cleanAndParseJSON(responseText);

    if (!parsed.answers || !Array.isArray(parsed.answers)) {
      parsed.answers = [];
    }

    parsed.answers = parsed.answers.map((ans) => {
      const words = (ans.studentAnswer || '').trim().split(/\s+/).filter(Boolean).length;
      return {
        ...ans,
        wordCount: ans.wordCount || words,
        unclearSegments: Array.isArray(ans.unclearSegments) ? ans.unclearSegments : [],
        pageNumbers: Array.isArray(ans.pageNumbers) ? ans.pageNumbers : [1],
        legibility: ans.legibility || 'clear',
      };
    });

    // Helper to extract base digit or identifier
    const getBaseNum = (val) => {
      if (!val) return '';
      const m = String(val).match(/\d+/);
      return m ? m[0] : String(val).trim().toLowerCase();
    };

    // If a reference question list is available, group/match sub-answers so they align 1:1 with questions
    if (questions && questions.length > 0 && parsed.answers.length > 0) {
      const groupedAnswers = [];

      for (const q of questions) {
        const qClean = String(q.questionNumber).trim().toLowerCase();
        const qBase = getBaseNum(q.questionNumber);

        // Find all answers matching this question number or sharing the same question base (e.g. 1(i), 1(ii) for Q1)
        const matched = parsed.answers.filter((a) => {
          const aClean = String(a.questionNumber).trim().toLowerCase();
          const aBase = getBaseNum(a.questionNumber);
          return aClean === qClean || (aBase && qBase && aBase === qBase);
        });

        if (matched.length > 0) {
          const combinedText = matched.length === 1
            ? matched[0].studentAnswer
            : matched
                .map((m) => {
                  const tag = m.questionNumber && m.questionNumber !== q.questionNumber ? `[${m.questionNumber}] ` : '';
                  return `${tag}${m.studentAnswer}`.trim();
                })
                .join('\n\n');

          const allPages = [...new Set(matched.flatMap((m) => m.pageNumbers || []))];
          const allUnclear = [...new Set(matched.flatMap((m) => m.unclearSegments || []))];
          const words = combinedText.trim().split(/\s+/).filter(Boolean).length;

          groupedAnswers.push({
            questionNumber: q.questionNumber,
            studentAnswer: combinedText,
            pageNumbers: allPages.length ? allPages : [1],
            legibility: matched.some((m) => m.legibility === 'unclear')
              ? 'unclear'
              : matched.some((m) => m.legibility === 'partially_clear')
              ? 'partially_clear'
              : 'clear',
            unclearSegments: allUnclear,
            isNumberInferred: matched.some((m) => m.isNumberInferred),
            wordCount: words,
            confidenceScore: matched[0].confidenceScore || 0.9,
          });
        }
      }

      // If grouping successfully matched questions, replace answers with groupedAnswers and keep any unmapped orphans
      if (groupedAnswers.length > 0) {
        const matchedBases = new Set(questions.map((q) => getBaseNum(q.questionNumber)));
        const orphans = parsed.answers.filter((a) => !matchedBases.has(getBaseNum(a.questionNumber)));
        parsed.answers = [...groupedAnswers, ...orphans];
      }
    }

    setCached('ocr', cacheKey, parsed);
    return parsed;
  } catch (err) {
    console.error('Error in extractHandwrittenAnswers:', err);
    throw err;
  }
}

/**
 * Step 3: UNIVERSAL ACADEMIC ANSWER EVALUATION
 * Proportional grading for ANY question weight (0.5 to 20+ marks) across all subjects
 */
async function evaluateSingleAnswer({ question, studentAnswer, markingCriteria, referenceAnswer, maxMarks, apiKey, modelName }) {
  const evalCacheKey = computeHash([
    'v1',
    question.questionNumber,
    question.questionText,
    studentAnswer || '',
    markingCriteria || '',
    referenceAnswer || '',
    maxMarks,
  ]);
  const cachedEval = getCached('eval', evalCacheKey);
  if (cachedEval) {
    console.log(`⚡ Returning cached evaluation for Q${question.questionNumber}`);
    return cachedEval;
  }

  const prompt = `
You are a Universal Senior Academic Examiner.
Evaluate the student's answer for the following question strictly based on conceptual accuracy, subject matter depth, and fair academic standards.

QUESTION DETAILS:
- Question Number: ${question.questionNumber}
- Question Text: ${question.questionText}
- Maximum Marks: ${maxMarks}
- Teacher's Marking Criteria / Rubric: ${markingCriteria || 'Standard curriculum conceptual criteria.'}
- Reference / Model Answer: ${referenceAnswer || 'Standard model answer for this subject and level.'}

STUDENT'S EXTRACTED ANSWER:
"""${studentAnswer || '(No answer provided by student)'}"""

UNIVERSAL EVALUATION GUIDELINES:
1. CONCEPTUAL ACCURACY OVER BULK: Do not award marks purely for length or verbosity. Grade on whether core concepts, formulas, reasons, or steps are accurate.
2. DETAILED BREAKDOWN:
   - "expectedConcepts": 3 to 6 key concepts required.
   - "pointsWritten": valid points identified in student answer.
   - "correctPoints": fully accurate points written by student.
   - "partiallyCorrectPoints": points with minor inaccuracies or incomplete explanation.
   - "incorrectPoints": factually or logically wrong claims.
   - "missingPoints": expected concepts the student failed to mention.
3. PROPORTIONAL MARKS:
   - Must be between 0.0 and ${maxMarks}. NEVER exceed ${maxMarks}.
   - Award partial marks where appropriate (e.g. 1.5/2, 3.5/5, 7/10).
4. JUSTIFICATION & FEEDBACK: Provide clear reason for marks awarded and constructive advice.

Return ONLY a JSON object with this exact schema:
{
  "questionNumber": "${question.questionNumber}",
  "maxMarks": ${maxMarks},
  "suggestedMarks": number,
  "wordCount": number,
  "pointCount": number,
  "conceptualAccuracy": "High" | "Moderate" | "Low" | "Inaccurate" | "Unanswered",
  "expectedConcepts": string[],
  "pointsWritten": string[],
  "correctPoints": string[],
  "partiallyCorrectPoints": string[],
  "incorrectPoints": string[],
  "missingPoints": string[],
  "relevantExamples": string | null,
  "reasonForMarks": string,
  "aiFeedback": string,
  "isCriteriaMissingFlag": boolean
}
`;

  try {
    const result = await generateWithFallback({
      apiKey,
      requestedModel: modelName,
      contents: [{ text: prompt }],
    });
    const responseText = result.response.text();
    const parsed = cleanAndParseJSON(responseText);

    let marks = Number(parsed.suggestedMarks);
    if (isNaN(marks) || marks < 0) marks = 0;
    if (marks > maxMarks) marks = maxMarks;
    parsed.suggestedMarks = Math.round(marks * 10) / 10;

    const words = (studentAnswer || '').trim().split(/\s+/).filter(Boolean).length;
    parsed.wordCount = parsed.wordCount || words;
    parsed.maxMarks = maxMarks;

    setCached('eval', evalCacheKey, parsed);
    return parsed;
  } catch (err) {
    console.error(`Error in evaluateSingleAnswer for Q${question.questionNumber}:`, err);
    throw err;
  }
}

/**
 * Step 3 (Bulk): Evaluate all questions and answers
 */
async function evaluateAllAnswers({ questions = [], answers = [], apiKey, modelName }) {
  const getBaseNum = (val) => {
    if (!val) return '';
    const m = String(val).match(/\d+/);
    return m ? m[0] : String(val).trim().toLowerCase();
  };

  // Evaluate in parallel batches of 3 questions to speed up processing and prevent gateway timeouts
  const BATCH_SIZE = 3;
  const evaluations = [];

  for (let i = 0; i < questions.length; i += BATCH_SIZE) {
    const batch = questions.slice(i, i + BATCH_SIZE);
    const batchResults = await Promise.all(
      batch.map(async (q) => {
        const qClean = String(q.questionNumber).trim().toLowerCase();
        const qBase = getBaseNum(q.questionNumber);

        // 1. Direct exact or alphanumeric clean match
        let matched = answers.filter((a) => {
          const aClean = String(a.questionNumber).trim().toLowerCase();
          return aClean === qClean || aClean.replace(/[^a-z0-9]/g, '') === qClean.replace(/[^a-z0-9]/g, '');
        });

        // 2. Base digit match (e.g. Q1 matches 1(i), 1(ii)...; Q5 matches 5(B)...; Q10 matches 10(A)...)
        if (matched.length === 0 && qBase) {
          matched = answers.filter((a) => {
            const aBase = getBaseNum(a.questionNumber);
            return aBase && aBase === qBase;
          });
        }

        // 3. Aggregate student answer text if multiple subparts exist
        let studentAnswerText = '';
        let unclearSegments = [];
        if (matched.length === 1) {
          studentAnswerText = matched[0].studentAnswer || '';
          unclearSegments = matched[0].unclearSegments || [];
        } else if (matched.length > 1) {
          studentAnswerText = matched
            .map((m) => {
              const tag = m.questionNumber && m.questionNumber !== q.questionNumber ? `[${m.questionNumber}] ` : '';
              return `${tag}${m.studentAnswer}`.trim();
            })
            .join('\n\n');
          unclearSegments = [...new Set(matched.flatMap((m) => m.unclearSegments || []))];
        }

        const maxMarks = Number(q.maxMarks) || 5;

        try {
          const evaluation = await evaluateSingleAnswer({
            question: q,
            studentAnswer: studentAnswerText,
            markingCriteria: q.markingCriteria,
            referenceAnswer: q.referenceAnswer,
            maxMarks: maxMarks,
            apiKey,
            modelName,
          });

          return {
            ...evaluation,
            questionId: q.id,
            questionText: q.questionText,
            referenceAnswer: q.referenceAnswer,
            markingCriteria: q.markingCriteria,
            studentAnswer: studentAnswerText,
            ocrUnclearSegments: unclearSegments,
            teacherAwardedMarks: evaluation.suggestedMarks,
            teacherNotes: '',
          };
        } catch (err) {
          console.error(`Failed to evaluate question ${q.questionNumber}:`, err);
          return {
            questionNumber: q.questionNumber,
            questionId: q.id,
            questionText: q.questionText,
            referenceAnswer: q.referenceAnswer,
            markingCriteria: q.markingCriteria,
            studentAnswer: studentAnswerText,
            ocrUnclearSegments: unclearSegments,
            maxMarks: maxMarks,
            suggestedMarks: 0,
            teacherAwardedMarks: 0,
            teacherNotes: 'Evaluation error: ' + err.message,
            wordCount: 0,
            pointCount: 0,
            conceptualAccuracy: 'Evaluation Error',
            expectedConcepts: [],
            pointsWritten: [],
            correctPoints: [],
            partiallyCorrectPoints: [],
            incorrectPoints: [],
            missingPoints: [],
            relevantExamples: null,
            reasonForMarks: 'Error occurred during processing.',
            aiFeedback: 'Please check your API key or re-run evaluation.',
            isCriteriaMissingFlag: true,
          };
        }
      })
    );
    evaluations.push(...batchResults);
  }

  return evaluations;
}

/**
 * Verify Gemini API key
 */
async function verifyApiKey(apiKey) {
  try {
    const result = await generateWithFallback({
      apiKey,
      contents: [{ role: 'user', parts: [{ text: 'Respond with: {"status": "ok"}' }] }],
    });
    const parsed = cleanAndParseJSON(result.response.text());
    return { valid: true, status: parsed?.status || 'ok' };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

module.exports = {
  extractQuestions,
  extractHandwrittenAnswers,
  evaluateSingleAnswer,
  evaluateAllAnswers,
  verifyApiKey,
};
