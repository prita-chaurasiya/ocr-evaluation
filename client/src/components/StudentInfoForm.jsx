import React from 'react';
import { User, Hash, GraduationCap, BookOpen, Award, Calendar } from 'lucide-react';

export default function StudentInfoForm({ student, onChange }) {
  const handleChange = (field, value) => {
    onChange({ ...student, [field]: value });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden transition-shadow hover:shadow-sm">
      {/* Section Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50/90 via-white to-slate-50/60">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
            <User className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold tracking-tight text-slate-900">
              Student & Examination Metadata
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Provide candidate and exam details for the evaluation report
            </p>
          </div>
        </div>
        <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-3 py-1 rounded-full">
          Step 1 of 5
        </span>
      </div>

      <div className="p-6 sm:p-7">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Student Full Name */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Student Full Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={student.name || ''}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="e.g. Rohan Sharma"
                className="w-full h-11 px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/15 transition-all"
              />
            </div>
          </div>

          {/* Roll Number / Student ID */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Roll / Candidate ID <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={student.rollNumber || ''}
                onChange={(e) => handleChange('rollNumber', e.target.value)}
                placeholder="e.g. 10142"
                className="w-full h-11 px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/15 transition-all"
              />
            </div>
          </div>

          {/* Class / Grade / Batch */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Class / Grade / Section
            </label>
            <div className="relative">
              <input
                type="text"
                value={student.grade || ''}
                onChange={(e) => handleChange('grade', e.target.value)}
                placeholder="e.g. Class 10 - Section B"
                className="w-full h-11 px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/15 transition-all"
              />
            </div>
          </div>

          {/* Subject */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Subject Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={student.subject || ''}
                onChange={(e) => handleChange('subject', e.target.value)}
                placeholder="e.g. Science (Theory)"
                className="w-full h-11 px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/15 transition-all"
              />
            </div>
          </div>

          {/* Examination Name */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Examination Title
            </label>
            <div className="relative">
              <input
                type="text"
                value={student.examName || ''}
                onChange={(e) => handleChange('examName', e.target.value)}
                placeholder="e.g. Mid-Term Examination 2026"
                className="w-full h-11 px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/15 transition-all"
              />
            </div>
          </div>

          {/* Exam Date */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Assessment Date
            </label>
            <div className="relative">
              <input
                type="date"
                value={student.date || ''}
                onChange={(e) => handleChange('date', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 text-slate-900 bg-white focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 transition-colors"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
