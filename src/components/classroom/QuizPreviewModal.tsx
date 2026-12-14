import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Play,
  X,
} from 'lucide-react';
import type { QuizItem, TranscriptLine } from '../../types/lesson';

interface QuizPreviewModalProps {
  quizzes: QuizItem[];
  transcript: TranscriptLine[];
  onClose: () => void;
  onJumpToLine: (lineId: string) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export const QuizPreviewModal: React.FC<QuizPreviewModalProps> = ({
  quizzes,
  transcript,
  onClose,
  onJumpToLine,
}) => {
  const [index, setIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);

  const current = quizzes[index];
  if (!current) return null;

  const linkedLine = transcript.find((l) => l.id === current.lineId);

  const goTo = (nextIdx: number) => {
    setIndex(nextIdx);
    setSelectedOption(null);
    setRevealed(false);
  };

  return (
    <div className="fixed inset-0 z-[100] isolate bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-4xl rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="px-3.5 py-1 rounded-full bg-violet-500/20 border border-violet-400/40 text-violet-200 font-extrabold text-sm md:text-base">
              교실 확인 퀴즈 {index + 1} / {quizzes.length}
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-300 font-bold text-xs md:text-sm">
              {current.type === 'grammar' ? '중2 문법' : '리스닝 빈칸'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            aria-label="퀴즈 닫기"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Quiz Body */}
        <div className="p-6 md:p-8 overflow-y-auto space-y-6">
          <h3 className="text-xl md:text-2xl font-bold text-slate-200">
            {current.question}
          </h3>

          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-5 md:p-7">
            <p className="text-2xl md:text-3xl font-extrabold text-white leading-relaxed">
              {current.sentence}
            </p>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {current.options.map((option, optIdx) => {
              const isSelected = selectedOption === optIdx;
              const isCorrect = optIdx === current.answerIndex;

              let styleClass =
                'bg-slate-800/80 border-slate-700 text-slate-100 hover:border-sky-400 hover:bg-slate-800';
              if (revealed) {
                if (isCorrect) {
                  styleClass =
                    'bg-emerald-500/20 border-emerald-400 text-emerald-100 shadow-lg';
                } else if (isSelected && !isCorrect) {
                  styleClass = 'bg-rose-500/20 border-rose-400 text-rose-200';
                } else {
                  styleClass = 'bg-slate-900/60 border-slate-800 text-slate-500';
                }
              } else if (isSelected) {
                styleClass = 'bg-sky-500/20 border-sky-400 text-sky-100';
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  onClick={() => setSelectedOption(optIdx)}
                  className={`flex items-center gap-3.5 p-4 md:p-5 rounded-2xl border-2 text-left transition ${styleClass}`}
                >
                  <span className="w-9 h-9 rounded-xl bg-black/30 flex items-center justify-center font-extrabold text-base shrink-0">
                    {OPTION_LABELS[optIdx]}
                  </span>
                  <span className="text-lg md:text-2xl font-bold">{option}</span>
                  {revealed && isCorrect && (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 ml-auto shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Explanation Reveal */}
          {revealed && (
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/40 p-5 space-y-1.5">
              <div className="text-sm font-extrabold text-emerald-300">
                정답: {OPTION_LABELS[current.answerIndex]} (
                {current.options[current.answerIndex]})
              </div>
              <p className="text-base md:text-xl text-slate-100 leading-relaxed">
                {current.explanation}
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRevealed((r) => !r)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-base transition"
            >
              <Eye className="w-5 h-5" />
              <span>{revealed ? '정답 숨기기' : '정답 · 해설 공개'}</span>
            </button>
            {linkedLine && (
              <button
                type="button"
                onClick={() => {
                  onJumpToLine(linkedLine.id);
                  onClose();
                }}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold text-sm md:text-base transition"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>관련 문장 듣기</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => goTo(index - 1)}
              className="inline-flex items-center gap-1 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-bold transition"
            >
              <ChevronLeft className="w-5 h-5" />
              이전
            </button>
            <button
              type="button"
              disabled={index === quizzes.length - 1}
              onClick={() => goTo(index + 1)}
              className="inline-flex items-center gap-1 px-4 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-extrabold transition"
            >
              다음
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
