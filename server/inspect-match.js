const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function inspectStudentPaperMatch() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const qpPath = 'c:\\Users\\Priya\\Downloads\\EnglishL-SQP.pdf';
  const asPath = 'c:\\Users\\Priya\\Downloads\\English_Language_Lit.pdf';

  console.log('Reading files...');
  const qpBuffer = fs.readFileSync(qpPath);
  const asBuffer = fs.readFileSync(asPath);

  const prompt = `
Analyze both documents carefully:
Document 1 (Question Paper): What exact year/session and passage topic is in EnglishL-SQP.pdf? (e.g., 2024-25, 2025-26, or 2023-24? What is Passage 1, Passage 2, Q4 letter, Q5 graph, Q6 extract?)
Document 2 (Student Answer Sheet): What paper/session was this student actually answering? Look at the student's answers:
- What was Passage 1 about that the student wrote answers for? (e.g. World Day for Cultural Diversity, Intercultural Dialogue?)
- What was the Letter (Q4) about?
- What was the analytical paragraph (Q5) about?
- What was Q6, Q7, Q8, Q9, Q10, Q11 about?
Is English_Language_Lit.pdf answering the exact same question paper as EnglishL-SQP.pdf, or is it from a different CBSE Sample Question Paper year/set? Explain with proof.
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
    {
      text: prompt,
    },
  ]);

  console.log('\n--- MATCH ANALYSIS ---');
  console.log(result.response.text());
}

inspectStudentPaperMatch().catch(console.error);
