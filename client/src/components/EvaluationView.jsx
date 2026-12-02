import React, { useState } from 'react';
import { parseSubAnswers, splitReadableLines } from '../utils/answerFormatter';
import {
  Award,
  CheckCircle2,
  AlertCircle,
  XCircle,
  HelpCircle,
  Sparkles,
  ArrowRight,
  Edit3,
  BookOpen,
  FileText,
  ThumbsUp,
  MessageSquare,
  AlertTriangle,
  Lightbulb,
} from 'lucide-react';

export default function EvaluationView({
  evaluations = [],
  onChangeEvaluations,
  onProceedToDashboard,
  onReevaluateQuestion,
  isEvaluating = false,
}) {
  const [activeSideTab, setActiveSideTab] = useState({});

  const totalMaxMarks = evaluations.reduce((sum, item) => sum + (Number(item.maxMarks) || 0), 0);
  const totalSuggested = evaluations.reduce((sum, item) => sum + (Number(item.suggestedMarks) || 0), 0);
  const totalTeacherMarks = evaluations.reduce(
    (sum, item) => sum + (Number(item.teacherAwardedMarks ?? item.suggestedMarks) || 0),
    0
  );

  const handleTeacherMarksChange = (idx, value) => {
    const updated = [...evaluations];
    let num = parseFloat(value);
    const max = Number(updated[idx].maxMarks) || 5;

    if (isNaN(num)) num = 0;
    if (num < 0) num = 0;
    if (num > max) num = max;

    updated[idx] = {
      ...updated[idx],
      teacherAwardedMarks: Math.round(num * 10) / 10,
    };
    onChangeEvaluations(updated);
  };

  const handleTeacherNotesChange = (idx, text) => {
    const updated = [...evaluations];
    updated[idx] = {
      ...updated[idx],
      teacherNotes: text,
    };
    onChangeEvaluations(updated);
  };

  const handleQuickAdjust = (idx, delta) => {
    const item = evaluations[idx];
    const current = Number(item.teacherAwardedMarks ?? item.suggestedMarks) || 0;
    handleTeacherMarksChange(idx, current + delta);
  };

  return (
    <div className="space-y-5 pb-24">
      {/* Top Banner Summary */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900 tracking-tight">Question-wise Academic Evaluation</h2>
            <span className="bg-slate-100 text-slate-700 text-xs font-medium px-2 py-0.5 rounded-md border border-slate-200/60 inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-slate-500" />
              Automated Analysis
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Review conceptual accuracy, points identified versus missing, and make teacher adjustments before final score generation.
          </p>
        </div>

        {/* Live Score Counter */}
        <div className="flex items-center gap-2.5">
          <div className="px-3 py-1.5 bg-slate-50 border border-slate-200/80 rounded-lg text-center">
            <span className="block text-[10px] uppercase font-semibold text-slate-400">AI Suggested</span>
            <span className="text-xs font-bold text-slate-700">{Math.round(totalSuggested * 10) / 10}</span>
          </div>

          <div className="px-3 py-1.5 bg-slate-100/70 border border-slate-200 rounded-lg text-center">
            <span className="block text-[10px] uppercase font-semibold text-slate-500">Awarded Score</span>
            <span className="text-xs font-bold text-slate-900">
              {Math.round(totalTeacherMarks * 10) / 10} / {totalMaxMarks}
            </span>
          </div>

          <button
            type="button"
            onClick={onProceedToDashboard}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-2xs transition-colors"
          >
            <span>View Result Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Evaluation Cards */}
      <div className="space-y-3.5">
        {evaluations.map((item, idx) => {
          const maxMarks = Number(item.maxMarks) || 5;
          const currentAwarded = item.teacherAwardedMarks ?? item.suggestedMarks;
          const accuracy = item.conceptualAccuracy || 'Moderate';

          return (
            <div
              key={item.questionId || idx}
              className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden transition-all duration-150 hover:border-slate-300"
            >
              {/* Question Header & Grading Controls */}
              <div className="bg-slate-50/80 px-4 sm:px-5 py-2.5 border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-semibold text-xs tracking-tight">
                    Q{item.questionNumber}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-800">
                        Question {item.questionNumber}
                      </span>
                      <span className="text-xs text-slate-500 font-normal">
                        ({maxMarks} Marks)
                      </span>
                      {item.isCriteriaMissingFlag && (
                        <span className="text-[10px] bg-slate-100 text-slate-600 border border-slate-200 px-1.5 py-0.5 rounded font-medium">
                          Criteria Inferred
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                      <span>{item.wordCount || 0} words</span>
                      <span>•</span>
                      <span>{item.pointCount || 0} points identified</span>
                      <span>•</span>
                      <span
                        className={`font-medium ${
                          accuracy === 'High'
                            ? 'text-emerald-700'
                            : accuracy === 'Moderate'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        Accuracy: {accuracy}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Score Controls: AI Suggestion & Teacher Mark Adjustment */}
                <div className="flex items-center gap-2.5">
                  {/* AI Suggested pill */}
                  <div className="flex flex-col items-center px-2.5 py-1 bg-white border border-slate-200 rounded-md">
                    <span className="text-[9px] uppercase font-semibold text-slate-400">AI Suggested</span>
                    <span className="text-xs font-semibold text-slate-700">
                      {item.suggestedMarks} / {maxMarks}
                    </span>
                  </div>

                  {/* Teacher Awarded input with quick buttons */}
                  <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-1 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => handleQuickAdjust(idx, -0.5)}
                      className="w-6 h-6 rounded bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs transition-colors"
                      title="Deduct 0.5"
                    >
                      -
                    </button>

                    <div className="px-1.5 text-center">
                      <span className="block text-[9px] uppercase font-semibold text-slate-500">Teacher Awarded</span>
                      <div className="flex items-center justify-center gap-1">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max={maxMarks}
                          value={currentAwarded}
                          onChange={(e) => handleTeacherMarksChange(idx, e.target.value)}
                          className="w-12 text-center font-bold text-xs text-slate-900 bg-slate-50 rounded border border-slate-200 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                        <span className="text-[11px] text-slate-500 font-normal">/ {maxMarks}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleQuickAdjust(idx, 0.5)}
                      className="w-6 h-6 rounded bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs transition-colors"
                      title="Add 0.5"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 sm:p-5 space-y-4">
                {/* Question Prompt */}
                <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-200/70 text-xs text-slate-800">
                  <span className="font-semibold text-slate-900 block mb-0.5">Prompt:</span>
                  <p className="leading-relaxed">{item.questionText}</p>
                </div>

                {/* SIDE-BY-SIDE: Student Answer vs Reference Answer */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {/* Left: Student Answer */}
                  <div className="flex flex-col bg-slate-50/50 rounded-lg border border-slate-200/70 p-3.5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-slate-500" />
                        Student's Handwritten Answer (OCR)
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {item.wordCount || 0} words
                      </span>
                    </div>
                    <div className="p-3 bg-white rounded-md border border-slate-200/80 flex-1 text-xs text-slate-800 leading-relaxed font-sans min-h-[80px] space-y-2.5">
                      {item.studentAnswer ? (
                        parseSubAnswers(item.studentAnswer, item.questionNumber).map((sub, sIdx) => {
                          const lines = splitReadableLines(sub.content);
                          return (
                            <div key={sIdx} className="p-2.5 rounded-md bg-slate-50/80 border border-slate-200/70 space-y-1">
                              <span className="inline-block px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200/60 text-[10px] font-bold">
                                {sub.label}
                              </span>
                              {lines.length > 1 ? (
                                <ul className="list-disc pl-4 space-y-0.5 text-slate-800">
                                  {lines.map((ln, lIdx) => (
                                    <li key={lIdx}>{ln}</li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-slate-800">{sub.content}</p>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <span className="text-slate-400 italic">No answer provided by student.</span>
                      )}
                    </div>
                  </div>

                  {/* Right: Reference / Model Answer & Rubric */}
                  <div className="flex flex-col bg-slate-50/50 rounded-lg border border-slate-200/70 p-3.5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                        Reference Answer & Marking Criteria
                      </span>
                      {item.markingCriteria && (
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium border border-slate-200">
                          Rubric Attached
                        </span>
                      )}
                    </div>
                    <div className="p-3 bg-white rounded-md border border-slate-200/80 flex-1 text-xs text-slate-700 leading-relaxed min-h-[80px] space-y-2">
                      {item.referenceAnswer ? (
                        <div>
                          <span className="font-semibold text-slate-800 block text-[11px] mb-0.5">Model Answer:</span>
                          <p>{item.referenceAnswer}</p>
                        </div>
                      ) : (
                        <p className="text-slate-400 italic">Model answer not provided in question paper.</p>
                      )}

                      {item.markingCriteria && (
                        <div className="pt-2 border-t border-slate-100">
                          <span className="font-semibold text-slate-800 block text-[11px] mb-0.5">Marking Rubric:</span>
                          <p className="text-slate-600">{item.markingCriteria}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Conceptual Points Analysis Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Correct Points */}
                  <div className="bg-emerald-50/40 border border-emerald-200/70 rounded-lg p-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900 mb-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                      <span>Correct Points ({item.correctPoints?.length || 0})</span>
                    </div>
                    {item.correctPoints && item.correctPoints.length > 0 ? (
                      <ul className="space-y-1 text-xs text-emerald-950">
                        {item.correctPoints.map((pt, pIdx) => (
                          <li key={pIdx} className="flex items-start gap-1.5">
                            <span className="text-emerald-600 font-bold">•</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-xs text-emerald-700/80 italic">No fully correct points identified.</span>
                    )}
                  </div>

                  {/* Partially Correct Points */}
                  <div className="bg-amber-50/40 border border-amber-200/70 rounded-lg p-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900 mb-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                      <span>Partially Correct ({item.partiallyCorrectPoints?.length || 0})</span>
                    </div>
                    {item.partiallyCorrectPoints && item.partiallyCorrectPoints.length > 0 ? (
                      <ul className="space-y-1 text-xs text-amber-950">
                        {item.partiallyCorrectPoints.map((pt, pIdx) => (
                          <li key={pIdx} className="flex items-start gap-1.5">
                            <span className="text-amber-600 font-bold">•</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-xs text-amber-700/80 italic">None</span>
                    )}
                  </div>

                  {/* Incorrect Points */}
                  <div className="bg-rose-50/40 border border-rose-200/70 rounded-lg p-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-900 mb-1.5">
                      <XCircle className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />
                      <span>Incorrect Statements ({item.incorrectPoints?.length || 0})</span>
                    </div>
                    {item.incorrectPoints && item.incorrectPoints.length > 0 ? (
                      <ul className="space-y-1 text-xs text-rose-950">
                        {item.incorrectPoints.map((pt, pIdx) => (
                          <li key={pIdx} className="flex items-start gap-1.5">
                            <span className="text-rose-600 font-bold">•</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-xs text-rose-700/80 italic">No incorrect claims found.</span>
                    )}
                  </div>

                  {/* Missing Points */}
                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-lg p-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 mb-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                      <span>Missing Concepts ({item.missingPoints?.length || 0})</span>
                    </div>
                    {item.missingPoints && item.missingPoints.length > 0 ? (
                      <ul className="space-y-1 text-xs text-slate-700">
                        {item.missingPoints.map((pt, pIdx) => (
                          <li key={pIdx} className="flex items-start gap-1.5">
                            <span className="text-slate-400 font-bold">•</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-xs text-slate-400 italic">All expected concepts covered.</span>
                    )}
                  </div>
                </div>

                {/* Relevant Examples / Supporting Details if noted */}
                {item.relevantExamples && (
                  <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-lg text-xs text-slate-800 flex items-start gap-2">
                    <Lightbulb className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-900">Examples & Details Cited: </span>
                      <span>{item.relevantExamples}</span>
                    </div>
                  </div>
                )}

                {/* AI Explanation & Actionable Feedback */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {/* Reason for marks */}
                  <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-200/70 space-y-1">
                    <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <ThumbsUp className="w-3.5 h-3.5 text-slate-500" />
                      Reason for Marks Awarded
                    </span>
                    <p className="text-xs text-slate-700 leading-relaxed">{item.reasonForMarks}</p>
                  </div>

                  {/* Actionable feedback for student */}
                  <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-200/70 space-y-1">
                    <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
                      AI Constructive Feedback for Student
                    </span>
                    <p className="text-xs text-slate-700 leading-relaxed">{item.aiFeedback}</p>
                  </div>
                </div>

                {/* Teacher's Personal Remarks / Notes */}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1.5">
                    <Edit3 className="w-3.5 h-3.5 text-slate-400" />
                    Teacher's Remarks for this Question (Appears on Official Report)
                  </label>
                  <input
                    type="text"
                    value={item.teacherNotes || ''}
                    onChange={(e) => handleTeacherNotesChange(idx, e.target.value)}
                    placeholder="e.g. Good conceptual explanation, handwriting legible..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 bg-white"
                  />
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
            Evaluated all <span className="font-semibold text-slate-900">{evaluations.length} questions</span>. Total Awarded Score:{' '}
            <span className="font-bold text-slate-900">{Math.round(totalTeacherMarks * 10) / 10}</span> /{' '}
            <span className="font-medium text-slate-600">{totalMaxMarks}</span>
          </div>
          <button
            type="button"
            onClick={onProceedToDashboard}
            className="flex items-center justify-center gap-1.5 px-5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-2xs transition-colors w-full sm:w-auto"
          >
            <span>Proceed to Step 5: Result Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
