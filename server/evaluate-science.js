const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function evaluateScience() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({
    model: 'gemini-3-flash-preview',
    generationConfig: {
      temperature: 0.1,
      responseMimeType: 'application/json',
    },
  });

  const qpPath = 'c:\\Users\\Priya\\Downloads\\Science_Class10_Question_Paper.pdf';
  const asPath = 'c:\\Users\\Priya\\Downloads\\Science_Class10_Student_Answer_Sheet.pdf';

  console.log('Evaluating Science Examination Pair...');
  const qpBuffer = fs.readFileSync(qpPath);
  const asBuffer = fs.readFileSync(asPath);

  const prompt = `
You are the Senior Academic Examiner for Class X Science.
You are given:
1. Question Paper: 'Science_Class10_Question_Paper.pdf'
2. Student Answer Sheet: 'Science_Class10_Student_Answer_Sheet.pdf'

Task:
Perform a comprehensive, question-by-question academic evaluation:
1. For every question (Q1 to Q5):
   - Transcribe student handwritten answer.
   - Max marks.
   - Expected conceptual points according to marking criteria.
   - Points actually written by the student.
   - Correct points, partially correct, incorrect, missing points.
   - Suggested marks awarded (<= max marks) and justification.
   - Word count and conceptual accuracy.
2. Calculate total marks awarded out of 20, percentage, and grade.

Return strictly valid JSON:
{
  "studentDetails": {
    "name": "Rohan Sharma",
    "rollNumber": "10142",
    "class": "X - B",
    "subject": "Science (Theory)",
    "examName": "Mid-Term Examination 2026",
    "totalMaxMarks": 20
  },
  "overallSummary": {
    "totalMarksAwarded": number,
    "totalMaxMarks": 20,
    "percentage": number,
    "grade": string,
    "examinerRemarks": string
  },
  "questionEvaluations": [
    {
      "questionNumber": string,
      "questionText": string,
      "maxMarks": number,
      "suggestedMarks": number,
      "studentAnswer": string,
      "wordCount": number,
      "conceptualAccuracy": "High" | "Moderate" | "Low",
      "expectedPoints": string[],
      "pointsWritten": string[],
      "correctPoints": string[],
      "partiallyCorrectPoints": string[],
      "incorrectPoints": string[],
      "missingPoints": string[],
      "reasonForMarks": string,
      "aiFeedback": string
    }
  ]
}
`;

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
    { text: prompt },
  ]);

  const resp = result.response.text();
  fs.writeFileSync(path.join(__dirname, 'science_evaluation_result.json'), resp, 'utf8');
  console.log('✅ Science evaluation complete! Saved to server/science_evaluation_result.json');
}

evaluateScience().catch(console.error);
