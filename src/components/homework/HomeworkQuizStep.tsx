import React, { useMemo } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { QuizItem, TranscriptLine } from '../../types/lesson';

interface HomeworkQuizStepProps {
  quizzes: QuizItem[];
  coreLines: TranscriptLine[];
  answers: Record<string, number>;
  submitted: boolean;
  onSelectAnswer: (quizId: string, optionIndex: number) => void;
  onSubmitQuiz: () => void;
  onRetryQuiz: () => void;
  onListenLine: (lineId: string) => void;
  onGoToRecording: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const HomeworkQuizStep: React.FC<HomeworkQuizStepProps> = ({
  quizzes,
  coreLines,
  answers,
  submitted,
  onSelectAnswer,
  onSubmitQuiz,
  onRetryQuiz,
  onListenLine,
  onGoToRecording,
}) => {
  const answeredCount = useMemo(
    () => quizzes.filter((q) => answers[q.id] !== undefined).length,
    [quizzes, answers]
  );

  const score = useMemo(
    () =>
      quizzes.reduce(
        (acc, q) => acc + (answers[q.id] === q.answerIndex ? 1 : 0),
        0
      ),
    [quizzes, answers]
  );

  const accuracy =
    quizzes.length > 0 ? Math.round((score / quizzes.length) * 100) : 0;
  const allAnswered = quizzes.length > 0 && answeredCount === quizzes.length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-slate-900/95 border border-violet-500/30 p-5 md:p-6 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-400/40 text-violet-200 text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5" />
            과제 2단계 · 핵심 문법 문장 자동 추출 퀴즈 ({quizzes.length}문항)
          </span>
          <h2 className="text-xl md:text-2xl font-extrabold text-white">
            핵심 문법 포인트를 확인해 봅시다
          </h2>
          <p className="text-xs md:text-sm text-slate-400">
            전체 대본 중 핵심 문법 태그가 붙은 문장들만 추려 출제되었습니다. 모두 풀고 채점하면 3단계(목소리 녹음)가 열립니다.
          </p>
        </div>

        {submitted ? (
          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-center">
              <div className="text-xs text-emerald-300 font-bold">채점 점수</div>
              <div className="text-xl md:text-2xl font-extrabold text-white">
                {score} / {quizzes.length}{' '}
                <span className="text-sm text-emerald-300">({accuracy}%)</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetryQuiz}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm border border-slate-700 transition"
            >
              <RotateCcw className="w-4 h-4" />
              다시 풀기
            </button>
            <button
              type="button"
              onClick={onGoToRecording}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm md:text-base transition shadow-lg"
            >
              <span>3단계: 목소리 녹음으로</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="text-right">
            <div className="text-xs text-slate-400 font-bold mb-1">
              풀이 진행률
            </div>
            <div className="text-lg font-extrabold text-sky-300 font-mono">
              {answeredCount} / {quizzes.length} 문항
            </div>
          </div>
        )}
      </div>

      {/* Quiz Cards */}
      <div className="space-y-4">
        {quizzes.map((quiz, idx) => {
          const chosen = answers[quiz.id];
          const isCorrect = submitted && chosen === quiz.answerIndex;
          const isWrong = submitted && chosen !== quiz.answerIndex;
          const linkedLine = coreLines.find((l) => l.id === quiz.lineId);

          return (
            <article
              key={quiz.id}
              className={`rounded-3xl bg-slate-900/95 border-2 p-5 md:p-6 space-y-4 transition ${
                isCorrect
                  ? 'border-emerald-400/60'
                  : isWrong
                  ? 'border-rose-400/60'
                  : 'border-slate-800'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-lg bg-violet-500/20 text-violet-200 font-extrabold text-xs">
                    문제 {idx + 1}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 font-bold text-xs">
                    {quiz.type === 'grammar' ? '중2 문법' : '리스닝 빈칸'}
                  </span>
                  {linkedLine?.grammarTag && (
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 font-bold text-xs">
                      ★ {linkedLine.grammarTag}
                    </span>
                  )}
                </div>

                {linkedLine && (
                  <button
                    type="button"
                    onClick={() => onListenLine(linkedLine.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 font-bold text-xs border border-sky-400/30 transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>이 문장 다시 듣기</span>
                  </button>
                )}
              </div>

              <h3 className="text-base md:text-lg font-bold text-slate-200">
                {quiz.question}
              </h3>

              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 md:p-5">
                <p className="text-lg md:text-2xl font-extrabold text-white leading-relaxed">
                  {quiz.sentence}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {quiz.options.map((opt, optIdx) => {
                  const selected = chosen === optIdx;
                  const correctOpt = optIdx === quiz.answerIndex;

                  let btnClass =
                    'bg-slate-950/90 border-slate-800 text-slate-200 hover:border-sky-400 hover:bg-slate-800/80';
                  if (submitted) {
                    if (correctOpt) {
                      btnClass =
                        'bg-emerald-500/20 border-emerald-400 text-emerald-100';
                    } else if (selected && !correctOpt) {
                      btnClass = 'bg-rose-500/20 border-rose-400 text-rose-200';
                    } else {
                      btnClass =
                        'bg-slate-950/50 border-slate-800/60 text-slate-500';
                    }
                  } else if (selected) {
                    btnClass = 'bg-sky-500/20 border-sky-400 text-sky-100';
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() => onSelectAnswer(quiz.id, optIdx)}
                      className={`flex items-center gap-3 p-3.5 md:p-4 rounded-2xl border-2 text-left transition ${btnClass}`}
                    >
                      <span className="w-8 h-8 rounded-lg bg-black/30 flex items-center justify-center font-extrabold text-sm shrink-0">
                        {OPTION_LETTERS[optIdx]}
                      </span>
                      <span className="text-base md:text-lg font-bold">
                        {opt}
                      </span>
                      {submitted && correctOpt && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 ml-auto shrink-0" />
                      )}
                      {submitted && selected && !correctOpt && (
                        <XCircle className="w-5 h-5 text-rose-400 ml-auto shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {submitted && (
                <div
                  className={`rounded-2xl p-4 border text-sm md:text-base leading-relaxed ${
                    isCorrect
                      ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-100'
                      : 'bg-rose-500/10 border-rose-400/35 text-rose-100'
                  }`}
                >
                  <div className="font-extrabold mb-1">
                    {isCorrect ? '✓ 정답입니다!' : '✗ 오답입니다.'} (정답:{' '}
                    {OPTION_LETTERS[quiz.answerIndex]}.{' '}
                    {quiz.options[quiz.answerIndex]})
                  </div>
                  <p className="text-slate-200">{quiz.explanation}</p>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Bottom Submit / Next Action */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        {!submitted ? (
          <button
            type="button"
            disabled={!allAnswered}
            onClick={onSubmitQuiz}
            className="inline-flex items-center gap-2 px-7 py-4 rounded-2xl bg-violet-500 hover:bg-violet-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-extrabold text-base md:text-lg transition shadow-xl"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>
              {allAnswered
                ? '퀴즈 채점하기'
                : `${quizzes.length - answeredCount}문항을 더 선택해 주세요`}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onGoToRecording}
            className="inline-flex items-center gap-2 px-7 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-base md:text-lg transition shadow-xl"
          >
            <span>3단계: 핵심 문법 목소리 녹음하기</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
};
