/**
 * Isolated Sarvam Vision OCR Benchmark Service
 * Purely deterministic Q&A extraction, matching, and provisional evaluation
 * on top of Sarvam Document AI Parse output. Zero dependency on Gemini.
 */

/**
 * Extract questions, question numbers, and max marks from Sarvam parsed pages.
 */
function extractQuestionsFromSarvamPages(pages = []) {
  const fullText = pages
    .map((p) => (p.pageText || p.text || '').trim())
    .filter(Boolean)
    .join('\n');

  if (!fullText) return [];

  const lines = fullText.split(/\r?\n/);
  const questions = [];
  let current = null;

  // Matches patterns like: Q1., Q.1, 1., 1), Question 1:, Q1(a), etc.
  const qStartRegex = /^(?:Q\.?\s*|Question\s+)?(\d+(?:\s*\([a-zA-Z0-9]+\))?)\s*[\.\)\:\-]\s*(.+)$/i;
  const marksRegex = /\((\d+(?:\.\d+)?)\s*(?:marks?|m)\)|\[(\d+(?:\.\d+)?)\s*(?:marks?|m)\]/i;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Skip common header/instruction lines before Q1
    if (
      !current &&
      /^(?:class|subject|maximum marks|max marks|time|general instructions|sample question paper)/i.test(line)
    ) {
      continue;
    }

    const match = line.match(qStartRegex);
    if (match) {
      if (current) {
        questions.push(finalizeQuestion(current));
      }
      const qNum = match[1].replace(/\s+/g, '');
      const text = match[2].trim();
      current = {
        id: `sarvam_q_${qNum}_${questions.length + 1}`,
        questionNumber: qNum,
        questionText: text,
        maxMarks: 5, // default if not found
        marksFound: false,
      };
    } else if (current) {
      current.questionText += ' ' + line;
    }
  }

  if (current) {
    questions.push(finalizeQuestion(current));
  }

  function finalizeQuestion(q) {
    const mMatch = q.questionText.match(marksRegex);
    if (mMatch) {
      const val = parseFloat(mMatch[1] || mMatch[2]);
      if (!isNaN(val) && val > 0) {
        q.maxMarks = val;
        q.marksFound = true;
      }
    }
    q.questionText = q.questionText.trim();
    return q;
  }

  return questions;
}

/**
 * Extract handwritten answers question-wise from Sarvam parsed pages.
 */
function extractAnswersFromSarvamPages(pages = [], questions = []) {
  const answersMap = new Map();
  let currentQNum = null;

  // Matches: Ans 1:, Ans. 1, Answer 1:, A1., Q1:, 1., 1)
  const ansStartRegex = /^(?:Ans(?:wer)?\.?\s*|A\.?\s*|Q\.?\s*)(\d+(?:\s*\([a-zA-Z0-9]+\))?)\s*[\.\)\:\-]\s*(.*)$/i;

  for (const page of pages) {
    const pageNum = page.pageNumber || 1;
    const lines = (page.pageText || page.text || '').split(/\r?\n/);

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      if (!currentQNum && /^(?:student|name|class|roll|subject|sample)/i.test(line)) {
        continue;
      }

      const match = line.match(ansStartRegex);
      if (match) {
        currentQNum = match[1].replace(/\s+/g, '');
        const rest = (match[2] || '').trim();
        if (!answersMap.has(currentQNum)) {
          answersMap.set(currentQNum, {
            questionNumber: currentQNum,
            studentAnswer: rest,
            pageNumbers: [pageNum],
            confidence: page.confidence ?? null,
          });
        } else {
          const existing = answersMap.get(currentQNum);
          if (rest) existing.studentAnswer += (existing.studentAnswer ? ' ' : '') + rest;
          if (!existing.pageNumbers.includes(pageNum)) existing.pageNumbers.push(pageNum);
        }
      } else if (currentQNum && answersMap.has(currentQNum)) {
        const existing = answersMap.get(currentQNum);
        existing.studentAnswer += (existing.studentAnswer ? ' ' : '') + line;
        if (!existing.pageNumbers.includes(pageNum)) existing.pageNumbers.push(pageNum);
      }
    }
  }

  // Match against extracted questions
  const matchedAnswers = [];
  for (const q of questions) {
    const qClean = String(q.questionNumber).toLowerCase();
    const qBase = (qClean.match(/\d+/) || [qClean])[0];

    let found = answersMap.get(q.questionNumber);
    if (!found) {
      for (const [k, v] of answersMap.entries()) {
        const kClean = String(k).toLowerCase();
        const kBase = (kClean.match(/\d+/) || [kClean])[0];
        if (kClean === qClean || kBase === qBase) {
          found = v;
          break;
        }
      }
    }

    matchedAnswers.push({
      questionNumber: q.questionNumber,
      studentAnswer: found ? found.studentAnswer.trim() : '',
      pageNumbers: found ? found.pageNumbers : [],
      confidence: found ? found.confidence : null,
      wordCount: found ? found.studentAnswer.trim().split(/\s+/).filter(Boolean).length : 0,
    });
  }

  return matchedAnswers;
}

/**
 * Evaluate Sarvam-extracted answers against optional teacher reference answers.
 * Clearly marks evaluation as provisional when reference/criteria are not provided.
 */
function evaluateSarvamAnswers(questions = [], answers = [], referenceMap = {}) {
  return questions.map((q) => {
    const ansObj = answers.find((a) => String(a.questionNumber) === String(q.questionNumber)) || {
      studentAnswer: '',
      pageNumbers: [],
      confidence: null,
      wordCount: 0,
    };

    const studentText = (ansObj.studentAnswer || '').trim();
    const refText = (referenceMap[q.questionNumber] || '').trim();
    const maxMarks = Number(q.maxMarks) || 5;

    if (!studentText) {
      return {
        questionNumber: q.questionNumber,
        maxMarks,
        suggestedMarks: 0,
        teacherMarks: 0,
        missingPoints: ['No handwritten answer detected for this question.'],
        explanation: 'No answer text was matched from the student answer sheet.',
        isProvisional: !refText,
      };
    }

    if (refText) {
      // Compare student answer with teacher-provided reference answer using key-term overlap
      const stopWords = new Set(['the', 'is', 'in', 'at', 'of', 'and', 'a', 'an', 'to', 'for', 'with', 'on', 'by', 'as', 'are', 'that', 'this', 'it', 'from', 'or', 'which']);
      const refTokens = [...new Set(
        refText
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length > 3 && !stopWords.has(w))
      )];

      const studentLower = studentText.toLowerCase();
      const matchedTokens = refTokens.filter((t) => studentLower.includes(t));
      const missingTokens = refTokens.filter((t) => !studentLower.includes(t)).slice(0, 5);

      const ratio = refTokens.length > 0 ? matchedTokens.length / refTokens.length : 0.7;
      const rawScore = Math.min(maxMarks, Math.round(ratio * maxMarks * 2) / 2);

      return {
        questionNumber: q.questionNumber,
        maxMarks,
        suggestedMarks: rawScore,
        teacherMarks: rawScore,
        missingPoints: missingTokens.length > 0 ? missingTokens.map((t) => `Key term not found: "${t}"`) : [],
        explanation: `Matched ${matchedTokens.length} of ${refTokens.length} key concepts from teacher's reference answer.`,
        isProvisional: false,
      };
    }

    // No reference answer provided -> provisional
    const wordCount = studentText.split(/\s+/).filter(Boolean).length;
    const provisionalScore = wordCount >= 15 ? Math.round(maxMarks * 0.7 * 2) / 2 : Math.round(maxMarks * 0.4 * 2) / 2;

    return {
      questionNumber: q.questionNumber,
      maxMarks,
      suggestedMarks: provisionalScore,
      teacherMarks: provisionalScore,
      missingPoints: ['No teacher reference answer/marking criteria provided for exact comparison.'],
      explanation: `Provisional score based on extracted answer length (${wordCount} words). Requires teacher review.`,
      isProvisional: true,
    };
  });
}

module.exports = {
  extractQuestionsFromSarvamPages,
  extractAnswersFromSarvamPages,
  evaluateSarvamAnswers,
};
