import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { TranscriptLine, VocabItem } from '../../types/lesson';
import { formatTime } from '../../utils/youtube';

interface VocabEditorProps {
  vocabulary: VocabItem[];
  transcript: TranscriptLine[];
  onChangeVocabulary: (vocabulary: VocabItem[]) => void;
}

const POS_OPTIONS = [
  '명사',
  '동사',
  '형용사',
  '부사',
  '동사구',
  '숙어',
  '표현',
  '접속사',
  '조동사구',
  '상관접속사',
  '명사구',
  '형용사구',
  '부사구',
];

export const VocabEditor: React.FC<VocabEditorProps> = ({
  vocabulary,
  transcript,
  onChangeVocabulary,
}) => {
  const updateItem = (id: string, patch: Partial<VocabItem>) => {
    onChangeVocabulary(
      vocabulary.map((v) => (v.id === id ? { ...v, ...patch } : v))
    );
  };

  const addItem = () => {
    const newItem: VocabItem = {
      id: `vocab-${Date.now()}`,
      word: '',
      phonetic: '',
      partOfSpeech: '동사',
      meaning: '',
      example: '',
      exampleKorean: '',
      lineId: transcript[0]?.id,
    };
    onChangeVocabulary([...vocabulary, newItem]);
  };

  const deleteItem = (id: string) => {
    onChangeVocabulary(vocabulary.filter((v) => v.id !== id));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-white">
            영상 중요 단어 · 숙어 편집 ({vocabulary.length}개)
          </h3>
          <p className="text-xs md:text-sm text-slate-400">
            여기서 추가·수정한 단어들이 [단어 학습] 플래시카드와 단어 퀴즈에 즉시 반영됩니다.
          </p>
        </div>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition shadow"
        >
          <Plus className="w-4 h-4" />
          <span>단어 추가</span>
        </button>
      </div>

      {vocabulary.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-700 p-8 text-center text-slate-400">
          등록된 단어가 없습니다. [단어 추가] 또는 AI JSON 일괄 적용을 이용해 보세요.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {vocabulary.map((item, idx) => (
          <article
            key={item.id}
            className="rounded-2xl bg-slate-900/95 border border-slate-800 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 font-extrabold text-xs">
                  #{idx + 1}
                </span>
                <select
                  value={item.partOfSpeech}
                  onChange={(e) =>
                    updateItem(item.id, { partOfSpeech: e.target.value })
                  }
                  className="rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-xs font-bold text-slate-200 outline-none"
                >
                  {POS_OPTIONS.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
                <select
                  value={item.lineId ?? ''}
                  onChange={(e) => {
                    const nextLineId = e.target.value || undefined;
                    const matched = transcript.find((l) => l.id === nextLineId);
                    updateItem(item.id, {
                      lineId: nextLineId,
                      example:
                        !item.example && matched ? matched.english : item.example,
                      exampleKorean:
                        !item.exampleKorean && matched
                          ? matched.korean
                          : item.exampleKorean,
                    });
                  }}
                  className="max-w-[160px] rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-xs text-slate-300 outline-none"
                >
                  <option value="">연결 대사 없음</option>
                  {transcript.map((line, lIdx) => (
                    <option key={line.id} value={line.id}>
                      #{lIdx + 1} [{formatTime(line.start)}] {line.speaker}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => deleteItem(item.id)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 font-bold text-xs transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>삭제</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400">
                  영어 단어 / 숙어
                </label>
                <input
                  type="text"
                  value={item.word}
                  onChange={(e) => updateItem(item.id, { word: e.target.value })}
                  placeholder="예: costume"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-400 px-3 py-2 text-sm font-bold text-white outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400">
                  발음 힌트 (선택)
                </label>
                <input
                  type="text"
                  value={item.phonetic ?? ''}
                  onChange={(e) =>
                    updateItem(item.id, { phonetic: e.target.value })
                  }
                  placeholder="예: [ˈkɑːstuːm] 코스튬"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-400 px-3 py-2 text-xs text-sky-200 outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-400">
                한국어 뜻
              </label>
              <input
                type="text"
                value={item.meaning}
                onChange={(e) =>
                  updateItem(item.id, { meaning: e.target.value })
                }
                placeholder="예: 의상, 분장복"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-400 px-3 py-2 text-sm text-emerald-200 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400">
                  영상 속 영어 예문
                </label>
                <input
                  type="text"
                  value={item.example}
                  onChange={(e) =>
                    updateItem(item.id, { example: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-slate-200 outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400">
                  예문 해석
                </label>
                <input
                  type="text"
                  value={item.exampleKorean}
                  onChange={(e) =>
                    updateItem(item.id, { exampleKorean: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-slate-300 outline-none"
                />
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
