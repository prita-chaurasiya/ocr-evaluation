import React, { useState } from 'react';
import {
  Upload,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Eye,
  Edit3,
  RefreshCw,
  Award,
  ArrowLeft,
} from 'lucide-react';
import { getApiUrl } from '../utils/api';

export default function SarvamBenchmarkPage({ onBack }) {
  const [qpFile, setQpFile] = useState(null);
  const [asFile, setAsFile] = useState(null);
  const [language, setLanguage] = useState('en-IN');

  const [isProcessing, setIsProcessing] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState('');

  const [result, setResult] = useState(null);
  const [showRawOcr, setShowRawOcr] = useState(false);
  const [referenceMap, setReferenceMap] = useState({});

  const handleRunBenchmark = async () => {
    if (!qpFile || !asFile) {
      setError('Please upload both Question Paper PDF and Student Answer Sheet PDF.');
      return;
    }

    setIsProcessing(true);
    setError('');
    setStatusText('Submitting Question Paper & Handwritten Answer Sheet to Sarvam Document AI (POST /doc-ai/v1/job/parse)...');

    const formData = new FormData();
    formData.append('questionPaper', qpFile);
    formData.append('answerSheet', asFile);
    formData.append('language', language);
    formData.append('referenceAnswers', JSON.stringify(referenceMap));

    try {
      const res = await fetch(getApiUrl('/api/sarvam/benchmark'), {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Sarvam benchmark failed');
      }

      setResult(data.data);
      setStatusText('');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to run Sarvam Vision OCR benchmark');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdateAnswer = (qNum, newText) => {
    if (!result) return;
    const updatedAnswers = result.answers.map((a) =>
      String(a.questionNumber) === String(qNum)
        ? { ...a, studentAnswer: newText, wordCount: newText.trim().split(/\s+/).filter(Boolean).length }
        : a
    );
    setResult({ ...result, answers: updatedAnswers });
  };

  const handleUpdateMarks = (qNum, newMarks) => {
    if (!result) return;
    const val = Math.max(0, Number(newMarks) || 0);
    const updatedEvals = result.evaluations.map((ev) =>
      String(ev.questionNumber) === String(qNum) ? { ...ev, teacherMarks: Math.min(ev.maxMarks, val) } : ev
    );
    setResult({ ...result, evaluations: updatedEvals });
  };

  const handleReEvaluate = async () => {
    if (!result) return;
    setIsProcessing(true);
    setStatusText('Re-evaluating edited answers against reference criteria...');
    try {
      const res = await fetch(getApiUrl('/api/sarvam/re-evaluate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questions: result.questions,
          answers: result.answers,
          referenceMap,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setResult({ ...result, evaluations: data.evaluations });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsProcessing(false);
      setStatusText('');
    }
  };

  const totalMaxMarks = result?.evaluations?.reduce((sum, e) => sum + (Number(e.maxMarks) || 0), 0) || 0;
  const totalAwardedMarks = result?.evaluations?.reduce((sum, e) => sum + (Number(e.teacherMarks) || 0), 0) || 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Header */}
      <div className="bg-white rounded-2xl border border-orange-200/80 shadow-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900">Sarvam Vision OCR Testing Module</h1>
              <span className="text-[11px] font-semibold bg-orange-50 text-orange-700 border border-orange-200 px-2 py-0.5 rounded-full">
                Isolated Benchmark
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Independent Sarvam Document AI Parse (POST /doc-ai/v1/job/parse) with handwritten mode. Zero Gemini dependency.
            </p>
          </div>
        </div>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors self-start sm:self-auto"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Main App</span>
          </button>
        )}
      </div>

      {/* Upload Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Question Paper PDF */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">1. Question Paper PDF</span>
            <span className="text-[10px] font-medium bg-blue-50 text-blue-700 px-2 py-0.5 rounded">Required</span>
          </div>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-orange-400 rounded-xl p-5 cursor-pointer bg-slate-50/50 transition-colors">
            <Upload className="w-5 h-5 text-slate-400 mb-1.5" />
            <span className="text-xs font-medium text-slate-700">
              {qpFile ? qpFile.name : 'Click to upload Question Paper PDF'}
            </span>
            <input
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(e) => setQpFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        {/* Student Answer Sheet PDF */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">2. Student Handwritten Answer Sheet PDF</span>
            <span className="text-[10px] font-medium bg-orange-50 text-orange-700 px-2 py-0.5 rounded">Handwritten Mode</span>
          </div>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-orange-400 rounded-xl p-5 cursor-pointer bg-slate-50/50 transition-colors">
            <Upload className="w-5 h-5 text-slate-400 mb-1.5" />
            <span className="text-xs font-medium text-slate-700">
              {asFile ? asFile.name : 'Click to upload Student Answer Sheet PDF'}
            </span>
            <input
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(e) => setAsFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <label className="text-xs font-medium text-slate-600">Document Language:</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-800 bg-white"
          >
            <option value="en-IN">English (en-IN)</option>
            <option value="hi-IN">Hindi (hi-IN)</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleRunBenchmark}
          disabled={isProcessing || !qpFile || !asFile}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-50 transition-colors shadow-xs"
        >
          {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>{isProcessing ? 'Processing with Sarvam AI...' : 'Run Sarvam OCR & Benchmark'}</span>
        </button>
      </div>

      {/* Status / Error */}
      {isProcessing && statusText && (
        <div className="p-4 bg-orange-50 border border-orange-200 rounded-xl flex items-center gap-3 text-xs text-orange-900">
          <Loader2 className="w-4 h-4 animate-spin text-orange-600 flex-shrink-0" />
          <span>{statusText}</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-xs text-rose-800">
          <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results Section */}
      {result && (
        <div className="space-y-5">
          {/* Summary Banner */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 bg-slate-100 px-3 py-1.5 rounded-lg">
                <Award className="w-4 h-4 text-orange-600" />
                Total Score: {totalAwardedMarks} / {totalMaxMarks}
              </span>
              <span className="text-xs text-slate-500">
                Questions Extracted: <strong>{result.questions.length}</strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowRawOcr(!showRawOcr)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showRawOcr ? 'Hide Raw OCR Output' : 'View Raw OCR Output'}</span>
              </button>

              <button
                type="button"
                onClick={handleReEvaluate}
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Re-evaluate Edits</span>
              </button>
            </div>
          </div>

          {/* Raw OCR Output Viewer */}
          {showRawOcr && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-900 text-slate-100 rounded-xl p-4 space-y-2 max-h-96 overflow-y-auto">
                <h3 className="text-xs font-bold text-orange-300">Raw Question Paper OCR (Job: {result.questionPaperJobId})</h3>
                {result.questionPaperRawPages.map((p, i) => (
                  <div key={i} className="border-t border-slate-700 pt-2">
                    <span className="text-[10px] text-slate-400">Page {p.pageNumber}</span>
                    <pre className="text-[11px] whitespace-pre-wrap font-mono mt-1">{p.pageText || p.text}</pre>
                  </div>
                ))}
              </div>
              <div className="bg-slate-900 text-slate-100 rounded-xl p-4 space-y-2 max-h-96 overflow-y-auto">
                <h3 className="text-xs font-bold text-emerald-300">Raw Student Answer Sheet OCR (Job: {result.answerSheetJobId})</h3>
                {result.answerSheetRawPages.map((p, i) => (
                  <div key={i} className="border-t border-slate-700 pt-2">
                    <span className="text-[10px] text-slate-400">Page {p.pageNumber}</span>
                    <pre className="text-[11px] whitespace-pre-wrap font-mono mt-1">{p.pageText || p.text}</pre>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Question-wise Cards */}
          <div className="space-y-4">
            {result.questions.map((q, idx) => {
              const ans = result.answers.find((a) => String(a.questionNumber) === String(q.questionNumber)) || {};
              const ev = result.evaluations.find((e) => String(e.questionNumber) === String(q.questionNumber)) || {};

              return (
                <div key={q.id || idx} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-xs font-bold">
                        Q{q.questionNumber}
                      </span>
                      <span className="text-xs font-medium text-slate-500">Max Marks: {q.maxMarks}</span>
                      {ans.confidence !== null && ans.confidence !== undefined && (
                        <span className="text-[11px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                          OCR Confidence: {Math.round(ans.confidence * 100)}%
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {ev.isProvisional ? (
                        <span className="text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded">
                          Provisional — Teacher Review Required
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded">
                          ✓ Compared with Reference
                        </span>
                      )}
                      <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                        <span className="text-[11px] text-slate-500">Marks:</span>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max={q.maxMarks}
                          value={ev.teacherMarks ?? 0}
                          onChange={(e) => handleUpdateMarks(q.questionNumber, e.target.value)}
                          className="w-12 text-xs font-bold text-slate-900 bg-transparent focus:outline-none text-center"
                        />
                        <span className="text-[11px] text-slate-400">/ {q.maxMarks}</span>
                      </div>
                    </div>
                  </div>

                  {/* Extracted Question */}
                  <div className="text-xs text-slate-800 bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <span className="font-semibold text-slate-900 block mb-1">Extracted Question:</span>
                    {q.questionText}
                  </div>

                  {/* Editable Student Answer */}
                  <div>
                    <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-1">
                      <Edit3 className="w-3.5 h-3.5 text-slate-400" />
                      Extracted Handwritten Answer (Editable)
                    </label>
                    <textarea
                      rows={3}
                      value={ans.studentAnswer || ''}
                      onChange={(e) => handleUpdateAnswer(q.questionNumber, e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  {/* Optional Teacher Reference Answer */}
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Teacher Reference Answer / Marking Criteria (Optional)
                    </label>
                    <input
                      type="text"
                      value={referenceMap[q.questionNumber] || ''}
                      onChange={(e) => setReferenceMap({ ...referenceMap, [q.questionNumber]: e.target.value })}
                      placeholder="Enter expected key points or reference answer, then click 'Re-evaluate Edits'..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  {/* Evaluation Explanation & Missing Points */}
                  <div className="text-xs bg-orange-50/40 border border-orange-100 rounded-lg p-3 space-y-1">
                    <div className="font-semibold text-slate-800">Evaluation Explanation:</div>
                    <p className="text-slate-600">{ev.explanation}</p>
                    {ev.missingPoints && ev.missingPoints.length > 0 && (
                      <div className="pt-1">
                        <span className="font-semibold text-amber-800">Missing / Review Points: </span>
                        <span className="text-amber-700">{ev.missingPoints.join(' • ')}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
