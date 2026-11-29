const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function evaluateExam() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
    },
  });

  const qpPath = 'c:\\Users\\Priya\\Downloads\\EnglishL-SQP.pdf';
  const asPath = 'c:\\Users\\Priya\\Downloads\\English_Language_Lit.pdf';

  console.log('Reading files...');
  const qpBuffer = fs.readFileSync(qpPath);
  const asBuffer = fs.readFileSync(asPath);

  const prompt = `
You are the Chief Head Examiner for CBSE Class X English Language and Literature (Code 184).
You have been provided:
1. The official Question Paper (EnglishL-SQP.pdf).
2. The student's authentic handwritten answer sheet (English_Language_Lit.pdf).

Your task is to conduct a complete, rigorous, question-wise evaluation of the student's handwritten answer sheet.

EVALUATION RULES:
1. Examine every question and sub-part attempted by the student (including Section A Reading, Section B Grammar & Creative Writing (Letter & Analytical Paragraph), and Section C Literature Extracts, Short Answers, and Long Answers).
2. For each attempted question/sub-question:
   - Transcribe the student's handwritten answer accurately.
   - Note the question number as labeled by the student (e.g., "Q1(i)", "Q4(A)", "Q6(i)", "Q10(i)", etc.).
   - State the Maximum Marks.
   - List expected points / model answer concepts according to CBSE marking scheme standards.
   - List the points actually written by the student.
   - Specify:
     * "correctPoints": exact correct points identified.
     * "partiallyCorrectPoints": incomplete or partially correct points.
     * "incorrectPoints": factually or grammatically flawed points.
     * "missingPoints": expected points that the student omitted.
   - Word count of the student's answer.
   - Suggested marks awarded (e.g. 1/1, 0.5/1, 4/5, 5/6) and the exact examiner justification.
3. Compute total marks obtained out of 80 and the overall percentage.
4. Highlight major strengths and areas of improvement for the student.

Output your response strictly as valid JSON following this schema:
{
  "studentInfo": {
    "subject": "English Language and Literature (Code 184)",
    "grade": "Class X",
    "examTitle": "CBSE Board Examination / Pre-Board Sample Paper",
    "totalMaxMarks": 80
  },
  "overallSummary": {
    "totalMarksAwarded": number,
    "totalMaxMarks": 80,
    "percentage": number,
    "grade": string,
    "sectionScores": {
      "sectionA_Reading": { "awarded": number, "max": 20 },
      "sectionB_Writing_Grammar": { "awarded": number, "max": 20 },
      "sectionC_Literature": { "awarded": number, "max": 40 }
    },
    "examinerRemarks": string,
    "strengths": string[],
    "areasForImprovement": string[]
  },
  "questionEvaluations": [
    {
      "section": string,
      "questionNumber": string,
      "questionText": string,
      "maxMarks": number,
      "suggestedMarks": number,
      "wordCount": number,
      "studentHandwrittenAnswer": string,
      "expectedPoints": string[],
      "pointsWritten": string[],
      "correctPoints": string[],
      "partiallyCorrectPoints": string[],
      "incorrectPoints": string[],
      "missingPoints": string[],
      "reasonForMarks": string,
      "feedback": string
    }
  ]
}
`;

  console.log('Sending both Question Paper and Answer Sheet to Gemini 2.5 Flash for complete evaluation...');
  const result = await model.generateContent([
    {
      inlineData: {
        data: qpBuffer.toString('base64'),
        mimeType: 'application/pdf',
      },
    },
    {
      inlineData: {
        data: asBuffer.toString('base64'),
        mimeType: 'application/pdf',
      },
    },
    {
      text: prompt,
    },
  ]);

  console.log('Evaluation received! Parsing results...');
  const responseText = result.response.text();
  fs.writeFileSync(path.join(__dirname, 'evaluation_result.json'), responseText, 'utf8');
  console.log('Saved to server/evaluation_result.json');
}

evaluateExam().catch(console.error);
