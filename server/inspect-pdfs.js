const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function inspectPDFs() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const qpPath = 'c:\\Users\\Priya\\Downloads\\EnglishL-SQP.pdf';
  const asPath = 'c:\\Users\\Priya\\Downloads\\English_Language_Lit.pdf';

  console.log('Inspecting Question Paper:', qpPath);
  const qpBuffer = fs.readFileSync(qpPath);
  console.log('QP Buffer size:', (qpBuffer.length / 1024).toFixed(1), 'KB');

  const qpInspect = await model.generateContent([
    {
      inlineData: {
        data: qpBuffer.toString('base64'),
        mimeType: 'application/pdf',
      },
    },
    {
      text: 'Provide a brief summary of this document: What is the subject, class, total marks, number of sections, and how many questions are there?',
    },
  ]);
  console.log('\n--- QUESTION PAPER SUMMARY ---');
  console.log(qpInspect.response.text());

  console.log('\nInspecting Answer Sheet:', asPath);
  const asBuffer = fs.readFileSync(asPath);
  console.log('AS Buffer size:', (asBuffer.length / (1024 * 1024)).toFixed(1), 'MB');

  const asInspect = await model.generateContent([
    {
      inlineData: {
        data: asBuffer.toString('base64'),
        mimeType: 'application/pdf',
      },
    },
    {
      text: 'Provide a brief summary of this document: Is this a student handwritten answer sheet or a sample booklet? What questions has the student attempted / written? List the question numbers answered and the student info if visible on the cover page.',
    },
  ]);
  console.log('\n--- ANSWER SHEET SUMMARY ---');
  console.log(asInspect.response.text());
}

inspectPDFs().catch(console.error);
