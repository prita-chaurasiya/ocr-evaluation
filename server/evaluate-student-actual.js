const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function evaluateActualStudentWork() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
    },
  });

  const asPath = 'c:\\Users\\Priya\\Downloads\\English_Language_Lit.pdf';
  const asBuffer = fs.readFileSync(asPath);

  const prompt = `
You are the Head Examiner for CBSE Class X English Language and Literature (Code 184).
The uploaded PDF 'English_Language_Lit.pdf' contains a student's authentic handwritten answer sheet from the CBSE Class 10 Board / Sample Examination (Topic: Cultural Diversity, NEP 2020, Cooking Course Letter, Gym Bar Graph, Anne Frank, The Ball Poem, etc.).

Conduct a comprehensive evaluation of this student's handwritten answer sheet based on standard CBSE Class 10 English Language & Literature Rubrics.

For each section and question attempted:
1. Identify the question number and what question is being answered.
2. Transcribe the student's handwritten answer.
3. Determine:
   - Maximum Marks for that question (CBSE pattern: Reading 1 mark each; Letter 5 marks; Analytical Paragraph 5 marks; Literature extracts 5 marks each; Short answer 3 marks each; Long answer 6 marks each).
   - Points actually written by the student.
   - Conceptual accuracy & adherence to CBSE rubrics (Format, Content, Organization, Accuracy for writing skills; Content, Expression, Accuracy for literature).
   - Correct points, partially correct, missing points.
   - Suggested marks awarded and pedagogical reason.
4. Calculate total marks obtained out of 80 and letter grade.

Return strictly valid JSON:
{
  "studentMetadata": {
    "subject": "English Language & Literature (Code 184)",
    "class": "Class 10",
    "paperYear": "CBSE 2022-23 / 2023-24 Examination",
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
    "generalImpression": string,
    "keyStrengths": string[],
    "areasForImprovement": string[]
  },
  "detailedQuestions": [
    {
      "section": string,
      "questionNumber": string,
      "topic": string,
      "maxMarks": number,
      "awardedMarks": number,
      "studentAnswerSnippet": string,
      "pointsIdentified": string[],
      "correctPoints": string[],
      "missingOrImperfectPoints": string[],
      "examinerReason": string
    }
  ]
}
`;

  console.log('Evaluating student answer sheet against standard CBSE marking rubric...');
  const result = await model.generateContent([
    {
      inlineData: {
        data: asBuffer.toString('base64'),
        mimeType: 'application/pdf',
      },
    },
    { text: prompt },
  ]);

  const resp = result.response.text();
  fs.writeFileSync(path.join(__dirname, 'actual_evaluation_result.json'), resp, 'utf8');
  console.log('Saved to server/actual_evaluation_result.json');
}

evaluateActualStudentWork().catch(console.error);
