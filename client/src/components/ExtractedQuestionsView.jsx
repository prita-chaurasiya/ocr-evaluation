import React from 'react';
import {
  FileText,
  Plus,
  Trash2,
  AlertTriangle,
  Info,
  CheckCircle2,
  ArrowRight,
  Award,
  Loader2,
  BookOpen,
} from 'lucide-react';

function toDisplayString(val) {
  if (val === null || val === undefined) return '';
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

export default function ExtractedQuestionsView({
  questions = [],
  hasAnswerSheet = false,
  onChangeQuestions,
  onProceedToOcr,
  onSkipToOcrView,
  onExtractQuestionsAgain,
  loading = false,
}) {
  const totalMarks = questions.reduce((acc, q) => acc + (Number(q.maxMarks) || 0), 0);
  const flaggedCount = questions.filter((q) => q.missingMarksFlag || q.missingCriteriaFlag).length;

  const handleUpdate = (index, field, value) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], [field]: value };
    if (field === 'maxMarks' && Number(value) > 0) {
      updated[index].missingMarksFlag = false;
    }
    if ((field === 'referenceAnswer' || field === 'markingCriteria') && value && value.trim()) {
      updated[index].missingCriteriaFlag = false;
    }
    onChangeQuestions(updated);
  };

  const handleAddQuestion = () => {
    const newQ = {
      id: `q_${Date.now()}`,
      questionNumber: `${questions.length + 1}`,
      questionText: '',
      maxMarks: 5,
      subQuestions: [],
      markingCriteria: '',
      referenceAnswer: '',
      pageNumber: 1,
      missingMarksFlag: false,
      missingCriteriaFlag: true,
      notes: '',
    };
    onChangeQuestions([...questions, newQ]);
  };

  const handleDeleteQuestion = (index) => {
    const updated = questions.filter((_, idx) => idx !== index);
    onChangeQuestions(updated);
  };

  const handleAddSubquestion = (qIndex) => {
    const updated = [...questions];
    const subs = updated[qIndex].subQuestions || [];
    updated[qIndex].subQuestions = [
      ...subs,
      { subNumber: String.fromCharCode(97 + subs.length), text: '', marks: null },
    ];
    onChangeQuestions(updated);
  };

  const handleUpdateSubquestion = (qIndex, subIndex, field, value) => {
    const updated = [...questions];
    const subs = [...updated[qIndex].subQuestions];
    subs[subIndex] = { ...subs[subIndex], [field]: value };
    updated[qIndex].subQuestions = subs;
    onChangeQuestions(updated);
  };

  const handleDeleteSubquestion = (qIndex, subIndex) => {
    const updated = [...questions];
    updated[qIndex].subQuestions = updated[qIndex].subQuestions.filter((_, idx) => idx !== subIndex);
    onChangeQuestions(updated);
  };

  return (
    <div className="space-y-5 pb-24">
      {/* Top Banner Stats */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900 tracking-tight">Extracted Question Paper Structure</h2>
            <span className="bg-slate-100 text-slate-700 text-xs font-medium px-2 py-0.5 rounded-md border border-slate-200/60">
              {questions.length} Questions
            </span>
            {flaggedCount > 0 && (
              <span className="bg-amber-50 text-amber-800 text-xs font-medium px-2 py-0.5 rounded-md border border-amber-200 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-amber-600" />
                {flaggedCount} Inferred / Review
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Questions, allocated marks, and rubrics parsed from the uploaded question paper. Review or edit before evaluating student handwriting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 bg-slate-50 border border-slate-200/80 rounded-lg text-center">
            <span className="block text-[10px] uppercase font-semibold text-slate-400">Total Paper Marks</span>
            <span className="text-xs font-bold text-slate-900">{totalMarks} Marks</span>
          </div>

          <button
            type="button"
            onClick={handleAddQuestion}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5 text-slate-500" /> Add Question
          </button>

          <button
            type="button"
            onClick={onProceedToOcr}
            disabled={questions.length === 0 || loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-2xs"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Running OCR...</span>
              </>
            ) : (
              <>
                <span>Proceed to Step 3: OCR</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Empty State */}
      {questions.length === 0 && (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-800">No Questions Extracted Yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
            Upload a Question Paper PDF in Step 1 to automatically extract all questions and marks, or manually define questions.
          </p>
          <button
            type="button"
            onClick={handleAddQuestion}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" /> Add First Question
          </button>
        </div>
      )}

      {/* Question Cards List */}
      <div className="space-y-3.5">
        {questions.map((q, idx) => {
          const hasMissingMarks = q.missingMarksFlag || !q.maxMarks;
          const hasMissingCriteria = q.missingCriteriaFlag || (!q.markingCriteria && !q.referenceAnswer);

          return (
            <div
              key={q.id || idx}
              className={`bg-white rounded-xl border transition-all duration-150 overflow-hidden shadow-2xs ${
                hasMissingMarks
                  ? 'border-amber-300 ring-1 ring-amber-300/40'
                  : 'border-slate-200/90 hover:border-slate-300'
              }`}
            >
              {/* Question Card Header */}
              <div className="bg-slate-50/80 px-4 sm:px-5 py-2.5 border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-semibold text-xs tracking-tight">
                    Q{q.questionNumber || idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-slate-500 font-medium">No:</span>
                    <input
                      type="text"
                      value={q.questionNumber || ''}
                      onChange={(e) => handleUpdate(idx, 'questionNumber', e.target.value)}
                      className="w-14 px-2 py-1 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  {q.pageNumber && (
                    <span className="text-[11px] text-slate-500 bg-slate-100/70 px-2 py-0.5 rounded-md border border-slate-200/60 hidden sm:inline">
                      Page {q.pageNumber}
                    </span>
                  )}
                </div>

                {/* Flags & Marks Input */}
                <div className="flex flex-wrap items-center gap-2">
                  {q.fromAnswerKey && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" /> From Answer Key
                    </span>
                  )}

                  {hasMissingMarks && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      <AlertTriangle className="w-3 h-3 text-amber-600" /> Missing Marks
                    </span>
                  )}

                  {hasMissingCriteria && !q.fromAnswerKey && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200/80">
                      <Info className="w-3 h-3 text-slate-500" /> Rubric Inferred
                    </span>
                  )}

                  {/* Max Marks input */}
                  <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1">
                    <span className="text-xs text-slate-600 font-medium">Max Marks:</span>
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={q.maxMarks ?? ''}
                      onChange={(e) => handleUpdate(idx, 'maxMarks', parseFloat(e.target.value) || 0)}
                      className="w-12 px-1 py-0.5 text-xs font-bold text-slate-900 text-center bg-slate-50 rounded border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  {/* Delete button */}
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(idx)}
                    className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Delete Question"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Question Body */}
              <div className="p-4 sm:p-5 space-y-4">
                {/* Question Text */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-slate-700">
                      Question Text <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] text-slate-400">Editable</span>
                  </div>
                  <textarea
                    rows={2}
                    value={q.questionText || ''}
                    onChange={(e) => handleUpdate(idx, 'questionText', e.target.value)}
                    placeholder="Enter the complete question prompt..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition-colors resize-y"
                  />
                </div>

                {/* Subquestions */}
                {q.subQuestions && q.subQuestions.length > 0 && (
                  <div className="bg-slate-50/70 rounded-lg p-3 border border-slate-200/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">Sub-questions</span>
                      <button
                        type="button"
                        onClick={() => handleAddSubquestion(idx)}
                        className="text-[11px] text-blue-600 hover:text-blue-700 font-medium inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Add Sub-part
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {q.subQuestions.map((sub, sIdx) => (
                        <div key={sIdx} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={sub.subNumber || ''}
                            onChange={(e) => handleUpdateSubquestion(idx, sIdx, 'subNumber', e.target.value)}
                            placeholder="A"
                            className="w-9 px-1.5 py-1 text-xs font-semibold text-center bg-white border border-slate-200 rounded-md text-slate-800"
                          />
                          <input
                            type="text"
                            value={sub.text || ''}
                            onChange={(e) => handleUpdateSubquestion(idx, sIdx, 'text', e.target.value)}
                            placeholder="Subquestion text..."
                            className="flex-1 px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={sub.marks ?? ''}
                              onChange={(e) => handleUpdateSubquestion(idx, sIdx, 'marks', parseFloat(e.target.value) || 0)}
                              placeholder="Marks"
                              className="w-14 px-1.5 py-1 text-xs text-center bg-white border border-slate-200 rounded-md font-medium text-slate-800"
                            />
                            <span className="text-[11px] text-slate-400">m</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteSubquestion(idx, sIdx)}
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Side-by-side Criteria & Reference Answer */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {/* Marking Criteria */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-slate-500" />
                        Marking Criteria / Expected Key Points
                      </label>
                      {hasMissingCriteria && (
                        <span className="text-[10px] text-slate-400">Optional / Auto-derived</span>
                      )}
                    </div>
                    <textarea
                      rows={3}
                      value={toDisplayString(q.markingCriteria)}
                      onChange={(e) => handleUpdate(idx, 'markingCriteria', e.target.value)}
                      placeholder="e.g. 1. Definition (1 mark) 2. Key components (2 marks)..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 bg-slate-50/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition-colors"
                    />
                  </div>

                  {/* Reference / Model Answer */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
                        Reference / Model Answer
                      </label>
                      {q.fromAnswerKey ? (
                        <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                          From Teacher's Key
                        </span>
                      ) : hasMissingCriteria ? (
                        <span className="text-[10px] text-slate-400">Optional / Evaluated by AI</span>
                      ) : null}
                    </div>
                    <textarea
                      rows={3}
                      value={toDisplayString(q.referenceAnswer)}
                      onChange={(e) => handleUpdate(idx, 'referenceAnswer', e.target.value)}
                      placeholder="Standard reference answer or expected student arguments..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 bg-slate-50/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition-colors"
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* FLOATING STICKY BOTTOM ACTION BAR */}
      {questions.length > 0 && (
        <div className="fixed bottom-4 left-0 right-0 z-40 max-w-5xl mx-auto px-4 sm:px-6">
          <div className="bg-white/95 backdrop-blur-md rounded-xl border border-slate-200/90 shadow-lg p-3 sm:px-5 sm:py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-600 text-center sm:text-left">
              Total of <span className="font-semibold text-slate-900">{questions.length} questions</span> totaling{' '}
              <span className="font-semibold text-slate-900">{totalMarks} marks</span>.
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-center sm:justify-end">
              {onSkipToOcrView && (
                <button
                  type="button"
                  onClick={onSkipToOcrView}
                  className="px-3 py-2 rounded-lg text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  Skip to Step 3
                </button>
              )}

              <button
                type="button"
                onClick={onProceedToOcr}
                disabled={loading}
                className="flex items-center justify-center gap-1.5 px-5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 shadow-2xs transition-colors w-full sm:w-auto"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing Handwriting OCR...</span>
                  </>
                ) : (
                  <>
                    <span>Proceed to Step 3: Student Handwriting OCR</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
