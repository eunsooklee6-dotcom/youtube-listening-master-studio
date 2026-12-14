import React from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import type { QuizItem, QuizType, TranscriptLine } from '../../types/lesson';
import { formatTime } from '../../utils/youtube';

interface QuizEditorProps {
  quizzes: QuizItem[];
  transcript: TranscriptLine[];
  onChangeQuizzes: (quizzes: QuizItem[]) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const QuizEditor: React.FC<QuizEditorProps> = ({
  quizzes,
  transcript,
  onChangeQuizzes,
}) => {
  const updateQuiz = (id: string, patch: Partial<QuizItem>) => {
    onChangeQuizzes(
      quizzes.map((q) => (q.id === id ? { ...q, ...patch } : q))
    );
  };

  const updateOption = (quiz: QuizItem, optIdx: number, value: string) => {
    const next = [...quiz.options];
    next[optIdx] = value;
    updateQuiz(quiz.id, { options: next });
  };

  const addQuiz = () => {
    const firstCore =
      transcript.find((l) => l.isCoreGrammar) ?? transcript[0];
    const newQuiz: QuizItem = {
      id: `quiz-${Date.now()}`,
      type: 'grammar',
      lineId: firstCore?.id,
      question: '[문법] 다음 빈칸에 알맞은 표현을 고르세요.',
      sentence: 'Sample sentence with ( _____ ).',
      options: ['보기 1', '보기 2', '보기 3', '보기 4'],
      answerIndex: 0,
      explanation: '정답 해설을 입력하세요.',
    };
    onChangeQuizzes([...quizzes, newQuiz]);
  };

  const deleteQuiz = (id: string) => {
    onChangeQuizzes(quizzes.filter((q) => q.id !== id));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-white">
            확인 퀴즈 문항 편집 ({quizzes.length}문항)
          </h3>
          <p className="text-xs md:text-sm text-slate-400">
            수업 모드 [퀴즈 함께 풀기] 및 2단계 과제 모드 자동 채점에 바로 사용됩니다.
          </p>
        </div>
        <button
          type="button"
          onClick={addQuiz}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-extrabold text-sm transition shadow"
        >
          <Plus className="w-4 h-4" />
          <span>퀴즈 추가</span>
        </button>
      </div>

      {quizzes.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-700 p-8 text-center text-slate-400">
          등록된 퀴즈가 없습니다. [퀴즈 추가] 또는 AI JSON 일괄 적용을 이용해 보세요.
        </div>
      )}

      {quizzes.map((quiz, idx) => (
        <article
          key={quiz.id}
          className="rounded-2xl bg-slate-900/95 border border-slate-800 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-lg bg-violet-500/20 text-violet-200 font-extrabold text-xs">
                Q{idx + 1}
              </span>
              <select
                value={quiz.type}
                onChange={(e) =>
                  updateQuiz(quiz.id, { type: e.target.value as QuizType })
                }
                className="rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1 text-xs font-bold text-slate-200 outline-none"
              >
                <option value="grammar">중2 문법</option>
                <option value="blank">리스닝 빈칸</option>
              </select>
              <select
                value={quiz.lineId ?? ''}
                onChange={(e) =>
                  updateQuiz(quiz.id, {
                    lineId: e.target.value || undefined,
                  })
                }
                className="max-w-xs rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1 text-xs text-slate-300 outline-none"
              >
                <option value="">연결 문장 없음</option>
                {transcript.map((line, lIdx) => (
                  <option key={line.id} value={line.id}>
                    #{lIdx + 1} [{formatTime(line.start)}] {line.speaker}:{' '}
                    {line.english.slice(0, 32)}
                    {line.english.length > 32 ? '…' : ''}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => deleteQuiz(quiz.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 font-bold text-xs transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>삭제</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">
                질문 지시문
              </label>
              <input
                type="text"
                value={quiz.question}
                onChange={(e) =>
                  updateQuiz(quiz.id, { question: e.target.value })
                }
                className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-violet-400 px-3 py-2 text-sm text-white outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">
                빈칸 예문
              </label>
              <input
                type="text"
                value={quiz.sentence}
                onChange={(e) =>
                  updateQuiz(quiz.id, { sentence: e.target.value })
                }
                className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-violet-400 px-3 py-2 text-sm font-semibold text-white outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-400">
              4지선다 보기 (정답 버튼 클릭)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {quiz.options.map((opt, optIdx) => {
                const isAnswer = quiz.answerIndex === optIdx;
                return (
                  <div
                    key={optIdx}
                    className={`flex items-center gap-2 rounded-xl p-1.5 border ${
                      isAnswer
                        ? 'bg-emerald-500/15 border-emerald-400/60'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updateQuiz(quiz.id, { answerIndex: optIdx })
                      }
                      className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                        isAnswer
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                      title="정답으로 지정"
                    >
                      {isAnswer && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {OPTION_LETTERS[optIdx]}
                    </button>
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) =>
                        updateOption(quiz, optIdx, e.target.value)
                      }
                      className="w-full bg-transparent px-2 py-1 text-sm text-white outline-none"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-400">
              정답 해설
            </label>
            <textarea
              rows={2}
              value={quiz.explanation}
              onChange={(e) =>
                updateQuiz(quiz.id, { explanation: e.target.value })
              }
              className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-violet-400 px-3 py-2 text-sm text-slate-200 outline-none"
            />
          </div>
        </article>
      ))}
    </div>
  );
};
