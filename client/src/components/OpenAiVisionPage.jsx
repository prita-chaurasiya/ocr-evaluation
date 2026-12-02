import React, { useState } from 'react';
import {
  Upload,
  Sparkles,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  Clock,
  Cpu,
  DollarSign,
} from 'lucide-react';
import { getApiUrl } from '../utils/api';

export default function OpenAiVisionPage({ onBack }) {
  const [qpFile, setQpFile] = useState(null);
  const [asFile, setAsFile] = useState(null);
  const [model, setModel] = useState('gpt-4.1-mini');

  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleRunTest = async () => {
    if (!qpFile || !asFile) {
      setError('Please upload both Question Paper PDF and Student Answer Sheet PDF.');
      return;
    }

    setIsProcessing(true);
    setError('');
    setResult(null);

    const formData = new FormData();
    formData.append('questionPaper', qpFile);
    formData.append('answerSheet', asFile);
    formData.append('model', model);

    try {
      const res = await fetch(getApiUrl('/api/openai/vision-test'), {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'OpenAI Vision test failed');
      }

      setResult(data.data);
    } catch (err) {
      setError(err.message || 'Failed to run OpenAI Vision OCR test');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-emerald-200/80 shadow-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900">OpenAI Vision OCR Test</h1>
              <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                Responses API (OCR Only)
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Isolated OpenAI Vision test using OPENAI_API_KEY from server/.env. Extracts handwritten answers without assigning marks.
            </p>
          </div>
        </div>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors self-start sm:self-auto cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Main App</span>
          </button>
        )}
      </div>

      {/* Upload Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">1. Question Paper PDF</span>
            <span className="text-[10px] font-medium bg-blue-50 text-blue-700 px-2 py-0.5 rounded">Required</span>
          </div>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-emerald-400 rounded-xl p-5 cursor-pointer bg-slate-50/50 transition-colors">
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

        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">2. Student Handwritten Answer Sheet PDF</span>
            <span className="text-[10px] font-medium bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">OCR Only</span>
          </div>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-emerald-400 rounded-xl p-5 cursor-pointer bg-slate-50/50 transition-colors">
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

      {/* Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <label className="text-xs font-medium text-slate-600">OpenAI Model:</label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-800 bg-white"
          >
            <option value="gpt-4.1-mini">gpt-4.1-mini (Fast & Cost-Efficient)</option>
            <option value="gpt-4.1">gpt-4.1</option>
            <option value="gpt-4o-mini">gpt-4o-mini</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleRunTest}
          disabled={isProcessing || !qpFile || !asFile}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-xs cursor-pointer"
        >
          {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>{isProcessing ? 'Extracting with OpenAI Vision...' : 'Run OpenAI Vision OCR'}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-xs text-rose-800">
          <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 bg-slate-100 px-3 py-1.5 rounded-lg">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              Time: {result.elapsedSec}s
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 bg-slate-100 px-3 py-1.5 rounded-lg">
              <Cpu className="w-3.5 h-3.5 text-blue-600" />
              Tokens: {result.usage?.inputTokens} in + {result.usage?.outputTokens} out = {result.usage?.totalTokens}
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
              <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
              Est. Cost: {result.usage?.estimatedUsd}
            </span>
          </div>

          <div className="space-y-3">
            {result.answers.map((ans, idx) => (
              <div key={idx} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-xs font-bold">
                    Q{ans.questionNumber}
                  </span>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
                      {ans.matchingStatus}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                      Confidence: {ans.confidence}
                    </span>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {ans.extractedAnswer}
                </p>
                {ans.uncertaintyNotes && (
                  <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded px-2.5 py-1">
                    Note: {ans.uncertaintyNotes}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
