import React, { useState } from 'react';
import {
  FileEdit,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  BookOpen,
  Edit2,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { parseSubAnswers, splitReadableLines } from '../utils/answerFormatter';

export default function HandwrittenOcrView({
  questions = [],
  answers = [],
  onChangeAnswers,
  onProceedToEvaluation,
  onOpenSarvamTest,
  generalObservation = '',
  loading = false,
}) {
  const [editingSegment, setEditingSegment] = useState(null);
  const [expandedVerbatim, setExpandedVerbatim] = useState({});

  const toggleVerbatim = (qNum) => {
    setExpandedVerbatim((prev) => ({ ...prev, [qNum]: !prev[qNum] }));
  };

  const handleAnswerChange = (qNum, newText) => {
    const updated = [...answers];
    const cleanQ = String(qNum).trim().toLowerCase();
    const qBase = getBaseQuestionNum(qNum);
    const words = newText.trim().split(/\s+/).filter(Boolean).length;

    const idx = updated.findIndex((a) => {
      const aClean = String(a.questionNumber).trim().toLowerCase();
      const aBase = getBaseQuestionNum(a.questionNumber);
      return aClean === cleanQ || (aBase && qBase && aBase === qBase);
    });

    if (idx !== -1) {
      updated[idx] = {
        ...updated[idx],
        questionNumber: qNum,
        studentAnswer: newText,
        wordCount: words,
      };
      // Keep only single consolidated entry for this base question
      const filtered = updated.filter((a, i) => i === idx || getBaseQuestionNum(a.questionNumber) !== qBase);
      onChangeAnswers(filtered);
    } else {
      updated.push({
        questionNumber: qNum,
        studentAnswer: newText,
        pageNumbers: [1],
        legibility: 'clear',
        unclearSegments: [],
        wordCount: words,
        confidenceScore: 0.9,
      });
      onChangeAnswers(updated);
    }
  };

  const handleReplaceUnclearText = (qNum, oldPhrase, newPhrase) => {
    const updated = [...answers];
    const cleanQ = String(qNum).trim().toLowerCase();
    const qBase = getBaseQuestionNum(qNum);
    const idx = updated.findIndex((a) => {
      const aClean = String(a.questionNumber).trim().toLowerCase();
      const aBase = getBaseQuestionNum(a.questionNumber);
      return aClean === cleanQ || (aBase && qBase && aBase === qBase);
    });
    if (idx === -1) return;

    const currentText = updated[idx].studentAnswer || '';
    const pattern = new RegExp(`\\[unclear:\\s*${oldPhrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]`, 'gi');
    let replacedText = currentText.replace(pattern, newPhrase);

    if (replacedText === currentText) {
      replacedText = currentText.replace(oldPhrase, newPhrase);
    }

    const remainingSegments = (updated[idx].unclearSegments || []).filter((s) => s !== oldPhrase);
    const words = replacedText.trim().split(/\s+/).filter(Boolean).length;

    updated[idx] = {
      ...updated[idx],
      studentAnswer: replacedText,
      unclearSegments: remainingSegments,
      wordCount: words,
    };
    onChangeAnswers(updated);
    setEditingSegment(null);
  };

  const getBaseQuestionNum = (str) => {
    if (!str) return '';
    const m = String(str).match(/\d+/);
    return m ? m[0] : String(str).trim().toLowerCase();
  };

  const getAnswerForQuestion = (qNum) => {
    if (!answers || answers.length === 0) return null;
    const cleanNum = String(qNum).trim().toLowerCase();
    const qBase = getBaseQuestionNum(qNum);

    // 1. Direct exact or alphanumeric match
    const exact = answers.find((a) => {
      const aNum = String(a.questionNumber).trim().toLowerCase();
      return aNum === cleanNum || aNum.replace(/[^a-z0-9]/g, '') === cleanNum.replace(/[^a-z0-9]/g, '');
    });
    if (exact && exact.studentAnswer && exact.studentAnswer.trim()) {
      return exact;
    }

    // 2. Base number match (e.g. qNum = "1" or "Q1", answers contains "1(i)", "1(ii)", "1(a)", etc.)
    const matching = answers.filter((a) => {
      const aBase = getBaseQuestionNum(a.questionNumber);
      return aBase && qBase && aBase === qBase;
    });

    if (matching.length === 1) {
      return matching[0];
    }

    if (matching.length > 1) {
      // Aggregate multiple sub-answers (e.g. 1(i), 1(ii), 1(iii)...) into one readable answer block
      const combinedText = matching
        .map((a) => {
          const subLabel = a.questionNumber && a.questionNumber !== qNum ? `[${a.questionNumber}] ` : '';
          return `${subLabel}${a.studentAnswer}`.trim();
        })
        .join('\n\n');

      const combinedWords = combinedText.trim().split(/\s+/).filter(Boolean).length;
      const combinedPages = [...new Set(matching.flatMap((a) => a.pageNumbers || []))];
      const combinedUnclear = [...new Set(matching.flatMap((a) => a.unclearSegments || []))];

      return {
        questionNumber: qNum,
        studentAnswer: combinedText,
        pageNumbers: combinedPages.length ? combinedPages : [1],
        legibility: matching.some((a) => a.legibility === 'unclear')
          ? 'unclear'
          : matching.some((a) => a.legibility === 'partially_clear')
          ? 'partially_clear'
          : 'clear',
        unclearSegments: combinedUnclear,
        wordCount: combinedWords,
        confidenceScore: 0.9,
      };
    }

    return null;
  };

  const handleProceed = () => {
    const consolidated = questions.map((q) => {
      const existing = getAnswerForQuestion(q.questionNumber);
      return (
        existing || {
          questionNumber: q.questionNumber,
          studentAnswer: '',
          pageNumbers: [1],
          legibility: 'clear',
          unclearSegments: [],
          wordCount: 0,
          confidenceScore: 0.9,
        }
      );
    });
    onChangeAnswers(consolidated);
    onProceedToEvaluation();
  };

  const totalAnswered = questions.filter((q) => {
    const ans = getAnswerForQuestion(q.questionNumber);
    return ans && ans.studentAnswer && ans.studentAnswer.trim().length > 0;
  }).length;

  const totalWords = answers.reduce((sum, a) => sum + (a.wordCount || 0), 0);

  return (
    <div className="space-y-5 pb-24">
      {/* Header Banner */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900 tracking-tight">Student Handwriting OCR Transcription</h2>
            <span className="bg-blue-50 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded-md border border-blue-200/80 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-blue-600" /> Google Gemini OCR
            </span>
            <span className="bg-emerald-50 text-emerald-800 text-xs font-medium px-2 py-0.5 rounded-md border border-emerald-200/80">
              {totalAnswered} of {questions.length} Answered
            </span>
            <span className="bg-slate-100 text-slate-600 text-xs font-medium px-2 py-0.5 rounded-md border border-slate-200/60">
              ~{totalWords} Words Transcribed
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Student answers transcribed question-wise from handwriting. Review transcription accuracy or correct any uncertain segments before automated assessment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenSarvamTest && (
            <button
              type="button"
              onClick={onOpenSarvamTest}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-orange-900 bg-orange-50 hover:bg-orange-100 border border-orange-200 transition-colors shadow-2xs cursor-pointer"
              title="Compare these Gemini results with Sarvam Document AI OCR"
            >
              <Sparkles className="w-3.5 h-3.5 text-orange-600" />
              <span>Compare with Sarvam AI OCR</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleProceed}
            disabled={totalAnswered === 0 || loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-2xs"
          >
            {loading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>Proceed to Step 4: AI Evaluation</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* General OCR Observation Note if present */}
      {generalObservation && (
        <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl flex items-start gap-3">
          <BookOpen className="w-4 h-4 text-slate-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-semibold text-slate-800">Answer Sheet Overview</h4>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{generalObservation}</p>
          </div>
        </div>
      )}

      {/* Answer Cards for each Question */}
      <div className="space-y-3.5">
        {questions.map((q, idx) => {
          const ans = getAnswerForQuestion(q.questionNumber);
          const studentText = ans ? ans.studentAnswer : '';
          const unclearList = ans ? ans.unclearSegments || [] : [];
          const legibility = ans ? ans.legibility : 'unanswered';
          const wordCount = ans ? ans.wordCount : 0;
          const pageList = ans?.pageNumbers?.length ? ans.pageNumbers.join(', ') : '1';

          return (
            <div
              key={q.id || idx}
              className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden transition-all duration-150 hover:border-slate-300"
            >
              {/* Question Header strip */}
              <div className="bg-slate-50/80 px-4 sm:px-5 py-2.5 border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-semibold text-xs tracking-tight">
                    Q{q.questionNumber}
                  </span>
                  <span className="text-xs font-semibold text-slate-800">
                    Question {q.questionNumber}
                  </span>
                  <span className="text-xs text-slate-500 font-normal">
                    ({q.maxMarks} Marks)
                  </span>
                </div>

                {/* Badges */}
                <div className="flex flex-wrap items-center gap-2">
                  {pageList && (
                    <span className="text-[11px] text-slate-500 bg-slate-100/70 px-2 py-0.5 rounded-md border border-slate-200/60 hidden sm:inline">
                      Sheet Page {pageList}
                    </span>
                  )}

                  <span className="text-[11px] text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200 font-mono">
                    {wordCount} words
                  </span>

                  {legibility === 'clear' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/70">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Clear
                    </span>
                  )}
                  {legibility === 'partially_clear' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200/70">
                      <AlertTriangle className="w-3 h-3 text-amber-600" /> Partially Clear
                    </span>
                  )}
                  {legibility === 'unclear' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-800 bg-rose-50 px-2 py-0.5 rounded border border-rose-200/70">
                      <AlertTriangle className="w-3 h-3 text-rose-600" /> Unclear
                    </span>
                  )}
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 sm:p-5 space-y-3.5">
                {/* Question Prompt Reference */}
                <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-200/70 text-xs text-slate-700">
                  <span className="font-semibold text-slate-900 block mb-0.5">Prompt:</span>
                  <p className="leading-relaxed">{q.questionText}</p>
                </div>

                {/* Unclear Segments Banner with Quick Fix */}
                {unclearList.length > 0 && (
                  <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-lg">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900 mb-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      <span>Unclear Handwriting Segments Flagged:</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {unclearList.map((seg, sIdx) => (
                        <button
                          key={sIdx}
                          type="button"
                          onClick={() => {
                            const newWord = prompt(`Correct unclear text "${seg}" to:`, seg);
                            if (newWord !== null && newWord.trim()) {
                              handleReplaceUnclearText(q.questionNumber, seg, newWord.trim());
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-amber-300 rounded-md text-xs font-medium text-amber-900 hover:bg-amber-100/60 transition-colors shadow-2xs"
                        >
                          <Edit2 className="w-3 h-3 text-amber-600" />
                          <span>"{seg}"</span>
                          <span className="text-[10px] text-amber-600 font-normal">(edit)</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Structured Sub-Answer Cards + Collapsible Full Verbatim Transcription */}
                <div className="space-y-3">
                  {studentText && studentText.trim() ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                          <FileEdit className="w-3.5 h-3.5 text-blue-600" />
                          Student's Extracted Answer (Structured View)
                        </span>
                        <span className="text-[11px] text-slate-400">Exact verbatim wording preserved</span>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5">
                        {parseSubAnswers(studentText, q.questionNumber).map((sub, sIdx) => {
                          const lines = splitReadableLines(sub.content);
                          return (
                            <div
                              key={sIdx}
                              className="p-3.5 rounded-lg bg-slate-50/80 border border-slate-200/80 space-y-1.5"
                            >
                              <div className="flex items-center justify-between">
                                <span className="inline-flex items-center px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200/70 text-[11px] font-bold">
                                  {sub.label}
                                </span>
                              </div>
                              <div className="text-xs sm:text-sm text-slate-800 leading-relaxed space-y-1.5 pl-0.5">
                                {lines.length > 1 ? (
                                  <ul className="list-disc pl-4 space-y-1">
                                    {lines.map((ln, lIdx) => (
                                      <li key={lIdx}>{ln}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p>{sub.content}</p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {/* Collapsible Full Original Transcription (Editable) */}
                  <div className="border border-slate-200/80 rounded-lg overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleVerbatim(q.questionNumber)}
                      className="w-full px-3.5 py-2 bg-slate-50 hover:bg-slate-100/80 flex items-center justify-between text-xs font-medium text-slate-700 transition-colors"
                    >
                      <span className="flex items-center gap-1.5">
                        <Edit2 className="w-3.5 h-3.5 text-slate-500" />
                        {studentText && studentText.trim()
                          ? 'View / Edit Full Original Transcription'
                          : 'Enter / Edit Student Answer (Verbatim)'}
                      </span>
                      {expandedVerbatim[q.questionNumber] || !studentText ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </button>

                    {(expandedVerbatim[q.questionNumber] || !studentText) && (
                      <div className="p-3 bg-white border-t border-slate-200/70">
                        <textarea
                          rows={4}
                          value={studentText}
                          onChange={(e) => handleAnswerChange(q.questionNumber, e.target.value)}
                          placeholder="Student's handwritten answer text..."
                          className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition-colors font-sans leading-relaxed"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* FLOATING STICKY BOTTOM ACTION BAR */}
      <div className="fixed bottom-4 left-0 right-0 z-40 max-w-5xl mx-auto px-4 sm:px-6">
        <div className="bg-white/95 backdrop-blur-md rounded-xl border border-slate-200/90 shadow-lg p-3 sm:px-5 sm:py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-600 text-center sm:text-left">
            Ready to evaluate <span className="font-semibold text-slate-900">{totalAnswered} student answers</span> against criteria.
          </div>
          <button
            type="button"
            onClick={handleProceed}
            disabled={totalAnswered === 0 || loading}
            className="flex items-center justify-center gap-1.5 px-5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-2xs w-full sm:w-auto"
          >
            {loading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>Proceed to Step 4: AI Evaluation</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
