import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Award,
  Download,
  GraduationCap,
  CheckCircle2,
  AlertTriangle,
  FileText,
  User,
  Calendar,
  BookOpen,
  Hash,
  Sparkles,
  BarChart3,
  RefreshCw,
  ChevronRight,
} from 'lucide-react';
import { generateEvaluationReportPDF } from '../utils/pdfGenerator';

export default function ResultDashboard({
  student = {},
  evaluations = [],
  onReset,
  onGoToStep,
}) {
  const totalMaxMarks = evaluations.reduce((sum, item) => sum + (Number(item.maxMarks) || 0), 0);
  const totalSuggestedMarks = evaluations.reduce((sum, item) => sum + (Number(item.suggestedMarks) || 0), 0);
  const totalAwardedMarks = evaluations.reduce(
    (sum, item) => sum + (Number(item.teacherAwardedMarks ?? item.suggestedMarks) || 0),
    0
  );
  const totalWords = evaluations.reduce((sum, item) => sum + (Number(item.wordCount) || 0), 0);
  const percentage = totalMaxMarks > 0 ? ((totalAwardedMarks / totalMaxMarks) * 100).toFixed(1) : 0;

  // Grade calculation
  let grade = 'F';
  let gradeBadge = 'bg-rose-50 text-rose-800 border-rose-200';
  let gradeDescription = 'Needs Substantial Revision';

  const numPct = Number(percentage);
  if (numPct >= 90) {
    grade = 'A+';
    gradeBadge = 'bg-emerald-50 text-emerald-800 border-emerald-200';
    gradeDescription = 'Outstanding Mastery';
  } else if (numPct >= 80) {
    grade = 'A';
    gradeBadge = 'bg-emerald-50 text-emerald-800 border-emerald-200';
    gradeDescription = 'Excellent Performance';
  } else if (numPct >= 70) {
    grade = 'B';
    gradeBadge = 'bg-blue-50 text-blue-800 border-blue-200';
    gradeDescription = 'Very Good Conceptual Grasp';
  } else if (numPct >= 60) {
    grade = 'C';
    gradeBadge = 'bg-indigo-50 text-indigo-800 border-indigo-200';
    gradeDescription = 'Satisfactory Performance';
  } else if (numPct >= 50) {
    grade = 'D';
    gradeBadge = 'bg-amber-50 text-amber-800 border-amber-200';
    gradeDescription = 'Passing Grade';
  }

  // Celebration confetti for successful pass
  useEffect(() => {
    if (numPct >= 60) {
      confetti({
        particleCount: 50,
        spread: 50,
        origin: { y: 0.6 },
      });
    }
  }, [numPct]);

  const handleDownloadPDF = () => {
    generateEvaluationReportPDF({
      student,
      evaluations,
      summary: {
        totalMaxMarks,
        totalSuggestedMarks,
        totalAwardedMarks: Math.round(totalAwardedMarks * 10) / 10,
        percentage: Number(percentage),
        totalQuestions: evaluations.length,
        totalWords,
      },
    });
  };

  return (
    <div className="space-y-5 pb-16">
      {/* Top Banner with Download Button */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900 tracking-tight">Examination Evaluation Report</h2>
            <span className="bg-emerald-50 text-emerald-800 text-xs font-medium px-2 py-0.5 rounded-md border border-emerald-200/80">
              Evaluation Finalized
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Official summary of student handwritten examination performance. Export the assessment PDF or revisit question scores.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPDF}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-2xs transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Official PDF Report</span>
          </button>

          <button
            type="button"
            onClick={() => onGoToStep(4)}
            className="px-3 py-2 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors shadow-2xs"
          >
            Adjust Marks
          </button>
        </div>
      </div>

      {/* Institutional Assessment Showcase Card */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-5 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Left Student Meta */}
          <div className="md:col-span-7 space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium border border-slate-200/70">
              <Award className="w-3.5 h-3.5 text-slate-500" />
              <span>{student.examName || 'Examination Assessment'}</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              {student.name || 'Student Candidate'}
            </h1>

            <div className="flex flex-wrap gap-y-1.5 gap-x-3 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <Hash className="w-3.5 h-3.5 text-slate-400" /> Roll: <span className="font-medium text-slate-700">{student.rollNumber || 'N/A'}</span>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-slate-400" /> <span className="font-medium text-slate-700">{student.subject || 'Subject'}</span>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-slate-400" /> <span className="font-medium text-slate-700">{student.grade || 'Class'}</span>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" /> {student.date || new Date().toISOString().split('T')[0]}
              </span>
            </div>
          </div>

          {/* Right Score Gauge */}
          <div className="md:col-span-5 flex flex-col md:items-end justify-center border-t md:border-t-0 md:border-l border-slate-200 pt-4 md:pt-0 md:pl-6">
            <span className="text-xs text-slate-500 font-medium block">Total Marks Awarded</span>
            <div className="flex items-baseline md:justify-end gap-1.5 my-1">
              <span className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                {Math.round(totalAwardedMarks * 10) / 10}
              </span>
              <span className="text-base text-slate-500 font-medium">/ {totalMaxMarks}</span>
            </div>
            <div className="flex items-center md:justify-end gap-2 mt-0.5">
              <span className="text-sm font-semibold text-slate-800">{percentage}%</span>
              <span className={`text-xs px-2 py-0.5 rounded-md font-semibold border ${gradeBadge}`}>
                Grade {grade}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">{gradeDescription}</p>
          </div>
        </div>
      </div>

      {/* 4 Metric Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Total Questions */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
            Questions Assessed
          </span>
          <div className="flex items-baseline gap-1.5 mt-1.5">
            <span className="text-xl font-bold text-slate-900">{evaluations.length}</span>
            <span className="text-xs text-slate-500">questions</span>
          </div>
        </div>

        {/* Word Count */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
            Total Script Words
          </span>
          <div className="flex items-baseline gap-1.5 mt-1.5">
            <span className="text-xl font-bold text-slate-900">{totalWords}</span>
            <span className="text-xs text-slate-500">words transcribed</span>
          </div>
        </div>

        {/* AI Suggested vs Awarded */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
            AI Score Benchmark
          </span>
          <div className="flex items-baseline gap-1.5 mt-1.5">
            <span className="text-xl font-bold text-slate-900">{Math.round(totalSuggestedMarks * 10) / 10}</span>
            <span className="text-xs text-slate-500">AI suggestion</span>
          </div>
        </div>

        {/* Accuracy Level */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
            High Accuracy Answers
          </span>
          <div className="flex items-baseline gap-1.5 mt-1.5">
            <span className="text-xl font-bold text-emerald-700">
              {evaluations.filter((e) => e.conceptualAccuracy === 'High').length}
            </span>
            <span className="text-xs text-slate-500">of {evaluations.length}</span>
          </div>
        </div>
      </div>

      {/* Question-wise Breakdown Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200/70 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-slate-600" />
            <h3 className="text-xs font-semibold text-slate-800">Question-Wise Performance Breakdown</h3>
          </div>
          <span className="text-[11px] text-slate-400 font-medium">Click Edit to modify marks</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 text-slate-600 font-semibold border-b border-slate-200">
                <th className="py-2.5 px-3.5">Q#</th>
                <th className="py-2.5 px-3.5">Question Prompt</th>
                <th className="py-2.5 px-2.5 text-center">Max</th>
                <th className="py-2.5 px-2.5 text-center">AI Score</th>
                <th className="py-2.5 px-2.5 text-center">Awarded</th>
                <th className="py-2.5 px-2.5 text-center">Words</th>
                <th className="py-2.5 px-3.5">Correct Points</th>
                <th className="py-2.5 px-3.5">Missing Points</th>
                <th className="py-2.5 px-2.5 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {evaluations.map((item, idx) => {
                const awarded = item.teacherAwardedMarks ?? item.suggestedMarks;
                return (
                  <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-2.5 px-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      Q{item.questionNumber}
                    </td>
                    <td className="py-2.5 px-3.5 max-w-xs truncate text-slate-700" title={item.questionText}>
                      {item.questionText}
                    </td>
                    <td className="py-2.5 px-2.5 text-center text-slate-600 font-medium">
                      {item.maxMarks}
                    </td>
                    <td className="py-2.5 px-2.5 text-center text-slate-600">
                      {item.suggestedMarks}
                    </td>
                    <td className="py-2.5 px-2.5 text-center font-bold text-slate-900 bg-slate-100/60 rounded">
                      {awarded}
                    </td>
                    <td className="py-2.5 px-2.5 text-center font-mono text-slate-500">
                      {item.wordCount || 0}
                    </td>
                    <td className="py-2.5 px-3.5 text-emerald-800 font-medium">
                      {item.correctPoints?.length || 0} points
                    </td>
                    <td className="py-2.5 px-3.5 text-slate-500">
                      {item.missingPoints?.length ? (
                        <span className="text-amber-800 font-medium">{item.missingPoints.length} missing</span>
                      ) : (
                        <span className="text-emerald-700">None</span>
                      )}
                    </td>
                    <td className="py-2.5 px-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => onGoToStep(4)}
                        className="text-blue-600 hover:text-blue-700 font-medium inline-flex items-center gap-0.5"
                      >
                        Edit <ChevronRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Comprehensive Student Feedback Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Key Strengths Identified */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-3">
          <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Key Strengths Identified
          </h3>
          <div className="space-y-1.5">
            {evaluations.map((e, idx) => (
              <div key={idx} className="p-2.5 bg-emerald-50/40 rounded-lg border border-emerald-200/60 text-xs text-slate-800">
                <span className="font-semibold text-emerald-900">Q{e.questionNumber}: </span>
                {e.correctPoints && e.correctPoints.length > 0 ? (
                  <span>{e.correctPoints[0]}</span>
                ) : (
                  <span>Attempted with relevant concepts.</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Actionable Improvement Areas */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-3">
          <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            Pedagogical Guidance & Missing Concepts
          </h3>
          <div className="space-y-1.5">
            {evaluations.map((e, idx) => (
              <div key={idx} className="p-2.5 bg-amber-50/40 rounded-lg border border-amber-200/60 text-xs text-slate-800">
                <span className="font-semibold text-amber-900">Q{e.questionNumber}: </span>
                {e.missingPoints && e.missingPoints.length > 0 ? (
                  <span>Missing: {e.missingPoints.join('; ')}</span>
                ) : (
                  <span>{e.aiFeedback || 'All core concepts covered nicely.'}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="flex flex-wrap items-center justify-between p-4 sm:p-5 bg-white rounded-xl border border-slate-200/90 shadow-2xs gap-3">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors shadow-2xs"
        >
          <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
          <span>Evaluate Another Examination</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadPDF}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-2xs transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download Official PDF Report</span>
        </button>
      </div>
    </div>
  );
}
