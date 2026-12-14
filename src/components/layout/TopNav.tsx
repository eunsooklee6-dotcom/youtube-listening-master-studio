import React from 'react';
import {
  Clapperboard,
  ClipboardCheck,
  MonitorPlay,
  Sliders,
} from 'lucide-react';
import type { AppMode } from '../../types/lesson';

interface TopNavProps {
  mode: AppMode;
  lessonTitle: string;
  isStudentLinkMode: boolean;
  onChangeMode: (mode: AppMode) => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  mode,
  lessonTitle,
  isStudentLinkMode,
  onChangeMode,
}) => {
  return (
    <header className="sticky top-0 z-50 isolate bg-slate-950/95 backdrop-blur-md border-b border-slate-800/90">
      <div className="max-w-[1520px] mx-auto px-4 md:px-8 h-16 md:h-20 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 md:w-11 md:h-11 rounded-2xl bg-gradient-to-br from-sky-400 to-cyan-600 flex items-center justify-center shadow-glow shrink-0">
            <Clapperboard className="w-6 h-6 text-slate-950" />
          </div>
          <div className="min-w-0">
            <div className="text-base md:text-lg font-extrabold text-white tracking-tight truncate">
              유튜브 리스닝 마스터 스튜디오
            </div>
            <div className="hidden sm:block text-xs text-slate-400 truncate">
              현재 수업:{' '}
              <span className="text-sky-300 font-semibold">{lessonTitle}</span>
            </div>
          </div>
        </div>

        {/* Student Share Link: Locked to Student Homework + Vocab Only */}
        {isStudentLinkMode ? (
          <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600/25 border border-violet-400/40 text-violet-200 font-extrabold text-xs md:text-sm shrink-0">
            <ClipboardCheck className="w-4 h-4" />
            <span>학생 과제 전용</span>
          </span>
        ) : (
          <nav className="flex items-center p-1 rounded-2xl bg-slate-900 border border-slate-800 gap-1">
            <button
              type="button"
              onClick={() => onChangeMode('classroom')}
              className={`inline-flex items-center gap-1.5 px-3.5 md:px-5 py-2 md:py-2.5 rounded-xl font-extrabold text-xs md:text-sm transition ${
                mode === 'classroom'
                  ? 'bg-sky-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <MonitorPlay className="w-4 h-4" />
              <span>수업 모드</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeMode('studio')}
              className={`inline-flex items-center gap-1.5 px-3.5 md:px-5 py-2 md:py-2.5 rounded-xl font-extrabold text-xs md:text-sm transition ${
                mode === 'studio'
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>제작 모드</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeMode('homework')}
              className={`inline-flex items-center gap-1.5 px-3.5 md:px-5 py-2 md:py-2.5 rounded-xl font-extrabold text-xs md:text-sm transition ${
                mode === 'homework'
                  ? 'bg-violet-500 text-white shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>과제 모드</span>
            </button>
          </nav>
        )}
      </div>
    </header>
  );
};
