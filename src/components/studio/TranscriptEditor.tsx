import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ChevronDown,
  ChevronUp,
  Clock,
  Filter,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  Zap,
} from 'lucide-react';
import type {
  GrammarHighlight,
  LinkingPoint,
  TranscriptLine,
} from '../../types/lesson';
import { formatTime } from '../../utils/youtube';

interface TranscriptEditorProps {
  lines: TranscriptLine[];
  previewLineId: string | null;
  tapSyncActive: boolean;
  onToggleTapSync: (active: boolean) => void;
  onChangeLines: (lines: TranscriptLine[]) => void;
  onPreviewLine: (line: TranscriptLine) => void;
  onCaptureCurrentTime: () => number;
}

const COLOR_OPTIONS: Array<{
  value: NonNullable<GrammarHighlight['color']>;
  label: string;
}> = [
  { value: 'sky', label: '하늘(Sky)' },
  { value: 'amber', label: '노랑(Amber)' },
  { value: 'emerald', label: '초록(Emerald)' },
  { value: 'rose', label: '분홍(Rose)' },
  { value: 'violet', label: '보라(Violet)' },
];

export const TranscriptEditor: React.FC<TranscriptEditorProps> = ({
  lines,
  previewLineId,
  tapSyncActive,
  onToggleTapSync,
  onChangeLines,
  onPreviewLine,
  onCaptureCurrentTime,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'core'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(
    lines[0]?.id ?? null
  );
  const [tapIndex, setTapIndex] = useState<number>(0);

  useEffect(() => {
    if (tapIndex >= lines.length) {
      setTapIndex(Math.max(0, lines.length - 1));
    }
  }, [lines.length, tapIndex]);

  const shiftAllTimestamps = (deltaSec: number) => {
    const shifted = lines.map((line) => {
      const nextStart = Math.max(0, Number((line.start + deltaSec).toFixed(1)));
      const duration = Math.max(1, line.end - line.start);
      const nextEnd = Number((nextStart + duration).toFixed(1));
      return { ...line, start: nextStart, end: nextEnd };
    });
    onChangeLines(shifted);
  };

  const stampCurrentTapLine = () => {
    if (lines.length === 0 || tapIndex < 0 || tapIndex >= lines.length) return;
    const nowSec = onCaptureCurrentTime();
    const updated = lines.map((line, idx) => {
      if (idx === tapIndex) {
        const nextEnd =
          line.end > nowSec + 0.5
            ? line.end
            : Number((nowSec + 4.0).toFixed(1));
        return { ...line, start: nowSec, end: nextEnd };
      }
      if (idx === tapIndex - 1 && nowSec > line.start + 0.2) {
        return { ...line, end: nowSec };
      }
      return line;
    });
    onChangeLines(updated);
    if (tapIndex + 1 < lines.length) {
      setTapIndex(tapIndex + 1);
    } else {
      onToggleTapSync(false);
    }
  };

  useEffect(() => {
    if (!tapSyncActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Enter') {
        e.preventDefault();
        stampCurrentTapLine();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const coreCount = useMemo(
    () => lines.filter((l) => l.isCoreGrammar).length,
    [lines]
  );

  const visibleLines = useMemo(
    () => (filterMode === 'core' ? lines.filter((l) => l.isCoreGrammar) : lines),
    [lines, filterMode]
  );

  const updateLine = (id: string, patch: Partial<TranscriptLine>) => {
    onChangeLines(
      lines.map((line) => (line.id === id ? { ...line, ...patch } : line))
    );
  };

  const addLineAtEnd = () => {
    const lastEnd = lines.length > 0 ? lines[lines.length - 1].end : 0;
    const newLine: TranscriptLine = {
      id: `line-${Date.now()}`,
      start: Number(lastEnd.toFixed(1)),
      end: Number((lastEnd + 4).toFixed(1)),
      speaker: 'Speaker',
      english: '',
      korean: '',
      isCoreGrammar: false,
    };
    onChangeLines([...lines, newLine]);
    setExpandedId(newLine.id);
  };

  const insertLineAfter = (targetId: string) => {
    const idx = lines.findIndex((l) => l.id === targetId);
    if (idx === -1) return;
    const current = lines[idx];
    const nextLine = lines[idx + 1];
    const suggestedStart = current.end;
    const suggestedEnd =
      nextLine && nextLine.start > suggestedStart + 0.5
        ? nextLine.start
        : Number((suggestedStart + 4).toFixed(1));

    const created: TranscriptLine = {
      id: `line-${Date.now()}`,
      start: Number(suggestedStart.toFixed(1)),
      end: Number(suggestedEnd.toFixed(1)),
      speaker: current.speaker,
      english: '',
      korean: '',
      isCoreGrammar: false,
    };
    const copy = [...lines];
    copy.splice(idx + 1, 0, created);
    onChangeLines(copy);
    setExpandedId(created.id);
  };

  const deleteLine = (id: string) => {
    onChangeLines(lines.filter((l) => l.id !== id));
    if (expandedId === id) setExpandedId(null);
  };

  const sortByTime = () => {
    onChangeLines([...lines].sort((a, b) => a.start - b.start));
  };

  const addHighlight = (line: TranscriptLine) => {
    updateLine(line.id, {
      grammarHighlights: [
        ...(line.grammarHighlights ?? []),
        { phrase: '', label: line.grammarTag || '핵심 문법', color: 'sky' },
      ],
    });
  };

  const updateHighlight = (
    line: TranscriptLine,
    idx: number,
    patch: Partial<GrammarHighlight>
  ) => {
    const next = (line.grammarHighlights ?? []).map((h, i) =>
      i === idx ? { ...h, ...patch } : h
    );
    updateLine(line.id, { grammarHighlights: next });
  };

  const removeHighlight = (line: TranscriptLine, idx: number) => {
    updateLine(line.id, {
      grammarHighlights: (line.grammarHighlights ?? []).filter(
        (_, i) => i !== idx
      ),
    });
  };

  const addLinkingPoint = (line: TranscriptLine) => {
    updateLine(line.id, {
      linkingPoints: [
        ...(line.linkingPoints ?? []),
        { written: '', spoken: '', tip: '' },
      ],
    });
  };

  const updateLinkingPoint = (
    line: TranscriptLine,
    idx: number,
    patch: Partial<LinkingPoint>
  ) => {
    const next = (line.linkingPoints ?? []).map((lp, i) =>
      i === idx ? { ...lp, ...patch } : lp
    );
    updateLine(line.id, { linkingPoints: next });
  };

  const removeLinkingPoint = (line: TranscriptLine, idx: number) => {
    updateLine(line.id, {
      linkingPoints: (line.linkingPoints ?? []).filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-lg font-extrabold text-white">
            전체 대화 스크립트 편집 ({lines.length}문장 · 핵심 문법 {coreCount}문장)
          </h3>
          <p className="text-xs md:text-sm text-slate-400">
            문장을 펼쳐 타임스탬프·해석·핵심 문법 태그·연음 팁을 수정하거나, 미리보기 플레이어의 [현재] 버튼으로 시간을 맞출 수 있습니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-1">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                filterMode === 'all'
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              전체 ({lines.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('core')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                filterMode === 'core'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-amber-300 hover:bg-slate-800'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              핵심 문법 ({coreCount})
            </button>
          </div>

          <button
            type="button"
            onClick={sortByTime}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition"
            title="시작 시간 오름차순으로 정렬"
          >
            <ArrowDownUp className="w-3.5 h-3.5 text-sky-400" />
            <span>시간순 정렬</span>
          </button>

          <button
            type="button"
            onClick={addLineAtEnd}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs md:text-sm transition shadow"
          >
            <Plus className="w-4 h-4" />
            <span>대사 추가</span>
          </button>
        </div>
      </div>

      {/* Sync Calibration Bar: Global Shift + Live Tap-to-Sync */}
      <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs md:text-sm font-extrabold text-sky-300">
              <Clock className="w-4 h-4" />
              전체 싱크 미세 조정:
            </span>
            {[-1, -0.5, 0.5, 1].map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => shiftAllTimestamps(delta)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-slate-200 transition"
              >
                {delta > 0 ? `+${delta.toFixed(1)}초` : `${delta.toFixed(1)}초`}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !tapSyncActive;
              onToggleTapSync(next);
              if (next) setFilterMode('all');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-extrabold text-xs md:text-sm border-2 transition ${
              tapSyncActive
                ? 'bg-amber-400 border-amber-300 text-slate-950 shadow-glow-amber'
                : 'bg-slate-950 border-amber-400/40 text-amber-300 hover:bg-amber-500/10'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>
              {tapSyncActive ? '실시간 싱크 찍기 종료' : '실시간 원클릭 싱크 찍기'}
            </span>
          </button>
        </div>

        {tapSyncActive && lines[tapIndex] && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
              <span className="font-extrabold">
                ⚡ 영상을 재생한 뒤, 아래 대사가 시작되는 순간 [지금 시작!] 버튼 또는 Enter 키를 누르세요!
              </span>
              <span className="font-mono">
                진행: {tapIndex + 1} / {lines.length}
              </span>
            </div>

            <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-3.5 space-y-1">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-extrabold">
                  #{tapIndex + 1}
                </span>
                <span className="font-bold text-sky-300">
                  {lines[tapIndex].speaker}
                </span>
                <span className="font-mono">
                  현재 설정: {formatTime(lines[tapIndex].start, true)} ~{' '}
                  {formatTime(lines[tapIndex].end, true)}
                </span>
              </div>
              <p className="text-base md:text-lg font-extrabold text-white">
                {lines[tapIndex].english}
              </p>
              {lines[tapIndex + 1] && (
                <p className="text-xs text-slate-400 pt-1">
                  다음 대기 (#{tapIndex + 2}): {lines[tapIndex + 1].speaker} —{' '}
                  {lines[tapIndex + 1].english}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={stampCurrentTapLine}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition shadow"
              >
                <Zap className="w-4 h-4" />
                <span>지금 문장 시작! (Enter)</span>
              </button>
              <button
                type="button"
                disabled={tapIndex === 0}
                onClick={() => setTapIndex((i) => Math.max(0, i - 1))}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-bold text-xs transition"
              >
                이전 줄로
              </button>
              <button
                type="button"
                disabled={tapIndex >= lines.length - 1}
                onClick={() =>
                  setTapIndex((i) => Math.min(lines.length - 1, i + 1))
                }
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-bold text-xs transition"
              >
                건너뛰기
              </button>
            </div>
          </div>
        )}
      </div>

      {visibleLines.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-700 p-8 text-center text-slate-400">
          표시할 대사가 없습니다. [대사 추가]를 누르거나 위 AI JSON 일괄 적용을 사용해 보세요.
        </div>
      )}

      {/* Compact Expandable Line Cards */}
      <div className="space-y-2.5">
        {visibleLines.map((line) => {
          const globalIndex = lines.findIndex((l) => l.id === line.id);
          const isExpanded = expandedId === line.id;
          const isPreviewing = previewLineId === line.id;

          return (
            <article
              key={line.id}
              className={`rounded-2xl bg-slate-900/95 border transition overflow-hidden ${
                isPreviewing
                  ? 'border-sky-400 shadow-glow'
                  : line.isCoreGrammar
                  ? 'border-amber-400/35'
                  : 'border-slate-800'
              }`}
            >
              {/* Summary Row */}
              <div
                onClick={() => setExpandedId(isExpanded ? null : line.id)}
                className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:bg-slate-800/40 transition"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="shrink-0 w-7 h-7 rounded-lg bg-slate-800 text-slate-300 font-mono font-bold text-xs flex items-center justify-center">
                    {globalIndex + 1}
                  </span>
                  <span className="shrink-0 px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-xs text-sky-300">
                    {formatTime(line.start, true)}–{formatTime(line.end, true)}
                  </span>
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-slate-800 text-slate-200 font-bold text-xs">
                    {line.speaker}
                  </span>
                  {line.isCoreGrammar && (
                    <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-extrabold text-[11px]">
                      <Sparkles className="w-3 h-3" />
                      {line.grammarTag || '핵심 문법'}
                    </span>
                  )}
                  <span className="text-sm text-slate-100 font-medium truncate">
                    {line.english || '(영어 대사를 입력하세요)'}
                  </span>
                </div>

                <div
                  className="flex items-center gap-1.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onPreviewLine(line)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 font-bold text-xs border border-sky-400/30 transition"
                    title="이 문장 구간 미리듣기"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>미리듣기</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertLineAfter(line.id)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                    title="바로 아래에 새 대사 추가"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteLine(line.id)}
                    className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300"
                    title="대사 삭제"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : line.id)}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
                    aria-label={isExpanded ? '접기' : '펼치기'}
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Expanded Full Editor */}
              {isExpanded && (
                <div className="px-4 pb-5 pt-3 border-t border-slate-800 bg-slate-950/50 space-y-4">
                  {/* Row 1: Speaker, Start, End, Core Grammar Toggle */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    <div className="md:col-span-3 space-y-1">
                      <label className="text-xs font-bold text-slate-400">
                        화자
                      </label>
                      <input
                        type="text"
                        value={line.speaker}
                        onChange={(e) =>
                          updateLine(line.id, { speaker: e.target.value })
                        }
                        className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 px-3 py-2 text-sm text-white outline-none"
                      />
                    </div>

                    <div className="md:col-span-3 space-y-1">
                      <label className="text-xs font-bold text-slate-400">
                        시작 시간 (초)
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={line.start}
                          onChange={(e) =>
                            updateLine(line.id, {
                              start: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 px-3 py-2 text-sm font-mono text-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const t = onCaptureCurrentTime();
                            updateLine(line.id, {
                              start: t,
                              end:
                                line.end <= t
                                  ? Number((t + 4).toFixed(1))
                                  : line.end,
                            });
                          }}
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-bold border border-slate-700"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          현재
                        </button>
                      </div>
                    </div>

                    <div className="md:col-span-3 space-y-1">
                      <label className="text-xs font-bold text-slate-400">
                        종료 시간 (초)
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={line.end}
                          onChange={(e) =>
                            updateLine(line.id, {
                              end: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 px-3 py-2 text-sm font-mono text-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const t = onCaptureCurrentTime();
                            updateLine(line.id, {
                              end:
                                t > line.start
                                  ? t
                                  : Number((line.start + 3).toFixed(1)),
                            });
                          }}
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold border border-slate-700"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          현재
                        </button>
                      </div>
                    </div>

                    <div className="md:col-span-3">
                      <button
                        type="button"
                        onClick={() =>
                          updateLine(line.id, {
                            isCoreGrammar: !line.isCoreGrammar,
                            grammarTag:
                              !line.isCoreGrammar && !line.grammarTag
                                ? '중2 핵심 문법'
                                : line.grammarTag,
                          })
                        }
                        className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl font-extrabold text-xs border-2 transition ${
                          line.isCoreGrammar
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>
                          핵심 문법 {line.isCoreGrammar ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Row 2: English & Korean */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-400">
                        영어 대사
                      </label>
                      <textarea
                        rows={2}
                        value={line.english}
                        onChange={(e) =>
                          updateLine(line.id, { english: e.target.value })
                        }
                        className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 px-3 py-2 text-sm text-white outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-400">
                        한국어 해석
                      </label>
                      <textarea
                        rows={2}
                        value={line.korean}
                        onChange={(e) =>
                          updateLine(line.id, { korean: e.target.value })
                        }
                        className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 px-3 py-2 text-sm text-white outline-none"
                      />
                    </div>
                  </div>

                  {/* Core Grammar Detail Section (only when isCoreGrammar is ON) */}
                  {line.isCoreGrammar && (
                    <div className="rounded-xl bg-amber-500/[0.06] border border-amber-400/30 p-3.5 space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                        <div className="md:col-span-3 space-y-1">
                          <label className="text-xs font-bold text-amber-300">
                            핵심 문법 태그
                          </label>
                          <input
                            type="text"
                            value={line.grammarTag ?? ''}
                            onChange={(e) =>
                              updateLine(line.id, {
                                grammarTag: e.target.value,
                              })
                            }
                            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white outline-none"
                          />
                        </div>
                        <div className="md:col-span-4 space-y-1">
                          <label className="text-xs font-bold text-amber-300">
                            문법 공식
                          </label>
                          <input
                            type="text"
                            value={line.grammarFormula ?? ''}
                            onChange={(e) =>
                              updateLine(line.id, {
                                grammarFormula: e.target.value,
                              })
                            }
                            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs font-mono text-white outline-none"
                          />
                        </div>
                        <div className="md:col-span-5 space-y-1">
                          <label className="text-xs font-bold text-amber-300">
                            문법 해설
                          </label>
                          <input
                            type="text"
                            value={line.grammarExplanation ?? ''}
                            onChange={(e) =>
                              updateLine(line.id, {
                                grammarExplanation: e.target.value,
                              })
                            }
                            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white outline-none"
                          />
                        </div>
                      </div>

                      {/* Grammar Highlights */}
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-sky-300">
                            형광펜 하이라이트 구문
                          </span>
                          <button
                            type="button"
                            onClick={() => addHighlight(line)}
                            className="text-xs font-bold text-sky-400 hover:text-sky-300"
                          >
                            + 하이라이트 추가
                          </button>
                        </div>
                        {(line.grammarHighlights ?? []).map((hl, hIdx) => (
                          <div
                            key={hIdx}
                            className="grid grid-cols-12 gap-1.5 items-center"
                          >
                            <input
                              type="text"
                              placeholder="영어 대사 속 일치 구문"
                              value={hl.phrase}
                              onChange={(e) =>
                                updateHighlight(line, hIdx, {
                                  phrase: e.target.value,
                                })
                              }
                              className="col-span-5 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                            <input
                              type="text"
                              placeholder="문법 배지 라벨"
                              value={hl.label}
                              onChange={(e) =>
                                updateHighlight(line, hIdx, {
                                  label: e.target.value,
                                })
                              }
                              className="col-span-4 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                            <select
                              value={hl.color || 'sky'}
                              onChange={(e) =>
                                updateHighlight(line, hIdx, {
                                  color: e.target
                                    .value as GrammarHighlight['color'],
                                })
                              }
                              className="col-span-2 rounded-lg bg-slate-950 border border-slate-700 px-1.5 py-1.5 text-xs text-slate-200 outline-none"
                            >
                              {COLOR_OPTIONS.map((c) => (
                                <option key={c.value} value={c.value}>
                                  {c.label}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => removeHighlight(line, hIdx)}
                              className="col-span-1 flex justify-center text-rose-400 hover:text-rose-300"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Linking Points Section (available on any line) */}
                  <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                        <Volume2 className="w-3.5 h-3.5" />
                        연음 · 리스닝 포인트
                      </span>
                      <button
                        type="button"
                        onClick={() => addLinkingPoint(line)}
                        className="text-xs font-bold text-amber-400 hover:text-amber-300"
                      >
                        + 연음 팁 추가
                      </button>
                    </div>
                    {(line.linkingPoints ?? []).length === 0 && (
                      <p className="text-xs text-slate-500">
                        필요한 경우 연음/약화 발음 팁을 추가할 수 있습니다.
                      </p>
                    )}
                    {(line.linkingPoints ?? []).map((lp, lIdx) => (
                      <div
                        key={lIdx}
                        className="rounded-lg bg-slate-950 border border-slate-800 p-2 space-y-1.5"
                      >
                        <div className="flex gap-1.5 items-center">
                          <input
                            type="text"
                            placeholder="원문 표현 (예: at all)"
                            value={lp.written}
                            onChange={(e) =>
                              updateLinkingPoint(line, lIdx, {
                                written: e.target.value,
                              })
                            }
                            className="w-1/2 rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white outline-none"
                          />
                          <input
                            type="text"
                            placeholder="들리는 소리 (예: 애롤 [æɾɔːl])"
                            value={lp.spoken}
                            onChange={(e) =>
                              updateLinkingPoint(line, lIdx, {
                                spoken: e.target.value,
                              })
                            }
                            className="w-1/2 rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-amber-200 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => removeLinkingPoint(line, lIdx)}
                            className="text-rose-400 hover:text-rose-300 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="리스닝 팁 설명"
                          value={lp.tip}
                          onChange={(e) =>
                            updateLinkingPoint(line, lIdx, {
                              tip: e.target.value,
                            })
                          }
                          className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
