import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownCircle,
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Filter,
  Play,
  Repeat,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type {
  GrammarHighlight,
  PlaybackMode,
  SubtitleStage,
  TranscriptLine,
} from '../../types/lesson';
import { formatTime } from '../../utils/youtube';

interface InteractiveTranscriptListProps {
  lines: TranscriptLine[];
  activeLineId: string | null;
  isPlaying: boolean;
  subtitleStage: SubtitleStage;
  playbackMode: PlaybackMode;
  onChangeStage: (stage: SubtitleStage) => void;
  onSelectLine: (line: TranscriptLine) => void;
  /** Large typography preset for Classroom projector / TV */
  largeScreen?: boolean;
  /** Homework Step 1: IDs of lines the student has listened to */
  heardLineIds?: Set<string>;
  /** Homework Step 1: keeps view in Blur stage (with per-line eye peek) */
  homeworkListeningMode?: boolean;
}

const HIGHLIGHT_STYLES: Record<
  NonNullable<GrammarHighlight['color']>,
  { span: string; badge: string }
> = {
  sky: {
    span: 'bg-sky-400/25 text-sky-100 border-b-2 border-sky-400 px-1 py-0.5 rounded',
    badge: 'bg-sky-400 text-slate-950',
  },
  amber: {
    span: 'bg-amber-400/25 text-amber-100 border-b-2 border-amber-400 px-1 py-0.5 rounded',
    badge: 'bg-amber-400 text-slate-950',
  },
  emerald: {
    span: 'bg-emerald-400/25 text-emerald-100 border-b-2 border-emerald-400 px-1 py-0.5 rounded',
    badge: 'bg-emerald-400 text-slate-950',
  },
  rose: {
    span: 'bg-rose-400/25 text-rose-100 border-b-2 border-rose-400 px-1 py-0.5 rounded',
    badge: 'bg-rose-400 text-slate-950',
  },
  violet: {
    span: 'bg-violet-400/25 text-violet-100 border-b-2 border-violet-400 px-1 py-0.5 rounded',
    badge: 'bg-violet-400 text-slate-950',
  },
};

const SPEAKER_PALETTE = [
  'bg-sky-500/20 text-sky-200 border-sky-400/30',
  'bg-rose-500/20 text-rose-200 border-rose-400/30',
  'bg-amber-500/20 text-amber-200 border-amber-400/30',
  'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
  'bg-violet-500/20 text-violet-200 border-violet-400/30',
  'bg-cyan-500/20 text-cyan-200 border-cyan-400/30',
];

function getSpeakerBadgeStyle(speaker: string): string {
  let hash = 0;
  for (let i = 0; i < speaker.length; i += 1) {
    hash = (hash * 31 + speaker.charCodeAt(i)) % SPEAKER_PALETTE.length;
  }
  return SPEAKER_PALETTE[Math.abs(hash) % SPEAKER_PALETTE.length];
}

function renderHighlightedEnglish(
  text: string,
  highlights?: GrammarHighlight[]
): React.ReactNode {
  if (!highlights || highlights.length === 0) return text;

  const lowerText = text.toLowerCase();
  const ranges: Array<{
    start: number;
    end: number;
    highlight: GrammarHighlight;
  }> = [];

  for (const h of highlights) {
    const phrase = h.phrase.trim();
    if (!phrase) continue;
    const idx = lowerText.indexOf(phrase.toLowerCase());
    if (idx === -1) continue;
    const end = idx + phrase.length;
    const overlaps = ranges.some((r) => !(end <= r.start || idx >= r.end));
    if (!overlaps) {
      ranges.push({ start: idx, end, highlight: h });
    }
  }

  if (ranges.length === 0) return text;
  ranges.sort((a, b) => a.start - b.start);

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  ranges.forEach((r, idx) => {
    if (r.start > cursor) {
      nodes.push(
        <React.Fragment key={`p-${idx}`}>
          {text.slice(cursor, r.start)}
        </React.Fragment>
      );
    }
    const style = HIGHLIGHT_STYLES[r.highlight.color || 'sky'];
    nodes.push(
      <span key={`h-${idx}`} className={`inline ${style.span}`}>
        {text.slice(r.start, r.end)}
        <span
          className={`ml-1.5 align-middle inline-block px-2 py-0.5 rounded-full text-[11px] md:text-xs font-extrabold ${style.badge}`}
        >
          {r.highlight.label}
        </span>
      </span>
    );
    cursor = r.end;
  });

  if (cursor < text.length) {
    nodes.push(
      <React.Fragment key="p-tail">{text.slice(cursor)}</React.Fragment>
    );
  }
  return nodes;
}

const STAGES: Array<{
  id: SubtitleStage;
  short: string;
  label: string;
  icon: React.ReactNode;
}> = [
  {
    id: 1,
    short: '1단계',
    label: '자막 가리기',
    icon: <EyeOff className="w-4 h-4 md:w-5 md:h-5" />,
  },
  {
    id: 2,
    short: '2단계',
    label: '영어 대본 보기',
    icon: <Eye className="w-4 h-4 md:w-5 md:h-5" />,
  },
  {
    id: 3,
    short: '3단계',
    label: '문법 & 해석 보기',
    icon: <Sparkles className="w-4 h-4 md:w-5 md:h-5" />,
  },
];

export const InteractiveTranscriptList: React.FC<
  InteractiveTranscriptListProps
> = ({
  lines,
  activeLineId,
  isPlaying,
  subtitleStage,
  playbackMode,
  onChangeStage,
  onSelectLine,
  largeScreen = true,
  heardLineIds,
  homeworkListeningMode = false,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const [autoScroll, setAutoScroll] = useState(true);
  const [grammarOnly, setGrammarOnly] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());

  const coreGrammarCount = useMemo(
    () => lines.filter((l) => l.isCoreGrammar).length,
    [lines]
  );

  const visibleLines = useMemo(
    () => (grammarOnly ? lines.filter((l) => l.isCoreGrammar) : lines),
    [lines, grammarOnly]
  );

  // Reset per-line peeks when switching away from Stage 1
  useEffect(() => {
    if (subtitleStage !== 1 && revealedIds.size > 0) {
      setRevealedIds(new Set());
    }
  }, [subtitleStage]);

  // Smooth container-scoped Auto-Scroll when active line changes
  useEffect(() => {
    if (!autoScroll || !activeLineId) return;
    const container = scrollContainerRef.current;
    const el = itemRefs.current.get(activeLineId);
    if (!container || !el) return;

    const targetTop =
      el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
    container.scrollTo({
      top: Math.max(0, targetTop),
      behavior: 'smooth',
    });
  }, [activeLineId, autoScroll, grammarOnly, subtitleStage]);

  const toggleRevealLine = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleDownloadEnglishOnly = () => {
    const body = lines
      .map((line) => `${line.speaker}: ${line.english}`)
      .join('\n\n');
    const blob = new Blob([`${body}\n`], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'english_script.txt';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-3xl bg-slate-900/95 border border-slate-800 shadow-2xl flex flex-col overflow-hidden h-full">
      {/* Sticky Header: 3-Stage Toggle + Filters + Auto-Scroll */}
      <div className="p-3.5 md:p-4 bg-slate-950/90 border-b border-slate-800 space-y-3">
        {/* 3-Stage Viewing Toggle */}
        <div className="grid grid-cols-3 gap-2">
          {STAGES.map((item) => {
            const active = subtitleStage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeStage(item.id)}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 px-2.5 py-2.5 md:py-3 rounded-xl font-extrabold text-xs md:text-sm lg:text-base border-2 transition-all ${
                  active
                    ? item.id === 1
                      ? 'bg-slate-800 border-slate-400 text-white shadow'
                      : item.id === 2
                      ? 'bg-sky-500/20 border-sky-400 text-sky-100 shadow-glow'
                      : 'bg-amber-500/20 border-amber-400 text-amber-100 shadow-glow-amber'
                    : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {item.icon}
                <span className="hidden xl:inline px-1.5 py-0.5 rounded bg-black/30 text-[11px] font-mono">
                  {item.short}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Sub-toolbar: Filter + Auto-Scroll + Stage 1 Hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs md:text-sm">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGrammarOnly(false)}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                !grammarOnly
                  ? 'bg-slate-700 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              전체 대본 ({lines.length})
            </button>
            <button
              type="button"
              onClick={() => setGrammarOnly(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                grammarOnly
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-900 text-amber-300 hover:bg-slate-800 border border-amber-500/25'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>핵심 문법만 ({coreGrammarCount})</span>
            </button>

            {subtitleStage === 1 && revealedIds.size > 0 && (
              <button
                type="button"
                onClick={() => setRevealedIds(new Set())}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>다시 모두 가리기</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleDownloadEnglishOnly}
              title="영어 대사만 텍스트(.txt) 파일로 다운로드"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold border bg-slate-900 hover:bg-slate-800 border-slate-700 text-emerald-300 transition"
            >
              <Download className="w-4 h-4" />
              <span>영어 대사 다운</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoScroll((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold border transition ${
                autoScroll
                  ? 'bg-sky-500/15 border-sky-400/40 text-sky-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <ArrowDownCircle className="w-4 h-4" />
              <span>자동 스크롤 {autoScroll ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        {/* Helpful contextual guide banner */}
        {subtitleStage === 1 && (
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-3.5 py-2 text-xs md:text-sm text-slate-300 flex flex-wrap items-center justify-between gap-2">
            <span>
              🎧 <strong className="text-sky-300">자막 가리기 모드:</strong>{' '}
              문장을 클릭하면 바로 재생되며, 옆의{' '}
              <strong className="text-white">눈(👁) 아이콘</strong>을 누르면
              해당 한 줄만 선명하게 확인할 수 있습니다.
            </span>
          </div>
        )}
      </div>

      {/* Scrollable Chronological Script List */}
      <div
        ref={scrollContainerRef}
        className="relative flex-1 overflow-y-auto p-3.5 md:p-5 space-y-3 max-h-[68vh] xl:max-h-[76vh]"
      >
        {visibleLines.length === 0 && (
          <div className="py-12 text-center text-slate-400">
            표시할 대사가 없습니다.
          </div>
        )}

        {visibleLines.map((line) => {
          const isActive = line.id === activeLineId;
          const isRevealed = subtitleStage !== 1 || revealedIds.has(line.id);
          const showGrammarDecor = subtitleStage === 3 && line.isCoreGrammar;
          const isHeard = heardLineIds ? heardLineIds.has(line.id) : false;

          return (
            <div
              key={line.id}
              ref={(node) => {
                if (node) {
                  itemRefs.current.set(line.id, node);
                } else {
                  itemRefs.current.delete(line.id);
                }
              }}
              role="button"
              tabIndex={0}
              onClick={() => onSelectLine(line)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectLine(line);
                }
              }}
              className={`group rounded-2xl p-4 md:p-5 border-2 transition-all duration-200 cursor-pointer outline-none focus:ring-2 focus:ring-sky-400 ${
                isActive
                  ? 'bg-sky-500/15 border-sky-400 shadow-glow'
                  : showGrammarDecor
                  ? 'bg-amber-500/[0.06] border-amber-400/35 hover:border-amber-400/70 hover:bg-amber-500/10'
                  : 'bg-slate-950/75 border-slate-800/90 hover:border-slate-600 hover:bg-slate-900/90'
              }`}
            >
              {/* Top Row: Timestamp + Speaker + Core Grammar Badge + Peek Eye Icon */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Play / Active status pill */}
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono text-xs md:text-sm font-bold ${
                      isActive
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 group-hover:bg-slate-700'
                    }`}
                  >
                    {isActive && isPlaying ? (
                      playbackMode === 'loop-line' ? (
                        <Repeat className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                      )
                    ) : (
                      <Play className="w-3 h-3 fill-current" />
                    )}
                    <span>{formatTime(line.start)}</span>
                  </span>

                  {/* Speaker */}
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs md:text-sm font-extrabold border ${getSpeakerBadgeStyle(
                      line.speaker
                    )}`}
                  >
                    {line.speaker}
                  </span>

                  {/* Core Grammar Badge (visible in Stage 3, or subtle star in Stage 2) */}
                  {subtitleStage === 3 && line.isCoreGrammar && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs md:text-sm font-extrabold">
                      <Sparkles className="w-3.5 h-3.5" />
                      핵심 문법 · {line.grammarTag || '중2 문법'}
                    </span>
                  )}

                  {subtitleStage === 2 && line.isCoreGrammar && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold">
                      ★ 핵심 문법 문장
                    </span>
                  )}

                  {homeworkListeningMode && line.isCoreGrammar && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-xs font-bold">
                      ★ 필수 청취 문장
                    </span>
                  )}

                  {isHeard && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      청취 완료
                    </span>
                  )}
                </div>

                {/* Stage 1 Per-Line Eye Peek Toggle */}
                {subtitleStage === 1 && (
                  <button
                    type="button"
                    onClick={(e) => toggleRevealLine(line.id, e)}
                    aria-label={
                      isRevealed
                        ? '이 문장 자막 다시 가리기'
                        : '이 문장 자막 선명하게 보기'
                    }
                    title={
                      isRevealed
                        ? '다시 블러로 가리기'
                        : '이 문장만 선명하게 확인하기'
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      isRevealed
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                    }`}
                  >
                    {isRevealed ? (
                      <>
                        <EyeOff className="w-4 h-4" />
                        <span>가리기</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4 text-sky-400" />
                        <span>이 줄 확인</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* English Dialogue Line */}
              <div className="relative">
                <p
                  className={`${
                    largeScreen
                      ? 'text-xl md:text-2xl xl:text-[1.6rem] leading-[1.5]'
                      : 'text-base md:text-lg leading-relaxed'
                  } font-extrabold tracking-tight break-words transition-all duration-200 ${
                    isActive ? 'text-white' : 'text-slate-100'
                  } ${
                    !isRevealed
                      ? 'blur-[8px] opacity-65 select-none'
                      : 'blur-0 opacity-100'
                  }`}
                >
                  {subtitleStage === 3 && line.isCoreGrammar
                    ? renderHighlightedEnglish(
                        line.english,
                        line.grammarHighlights
                      )
                    : line.english}
                </p>
              </div>

              {/* Stage 3: Korean Translation + Grammar Explanation + Linking Tips */}
              {subtitleStage === 3 && (
                <div className="mt-3 space-y-3">
                  {line.korean && (
                    <p
                      className={`${
                        largeScreen
                          ? 'text-base md:text-lg'
                          : 'text-sm md:text-base'
                      } text-slate-300 font-medium border-l-2 border-slate-600 pl-3`}
                    >
                      {line.korean}
                    </p>
                  )}

                  {/* Core Grammar Formula & Explanation */}
                  {line.isCoreGrammar &&
                    (line.grammarFormula || line.grammarExplanation) && (
                      <div className="rounded-xl bg-slate-900/95 border border-sky-500/30 p-3.5 space-y-1.5">
                        <div className="flex items-center gap-2 text-sky-300 font-extrabold text-xs md:text-sm">
                          <BookOpen className="w-4 h-4 shrink-0" />
                          <span>중2 문법 포인트: {line.grammarTag}</span>
                        </div>
                        {line.grammarFormula && (
                          <div className="px-3 py-1.5 rounded-lg bg-sky-500/15 text-sky-100 font-mono font-bold text-xs md:text-sm">
                            {line.grammarFormula}
                          </div>
                        )}
                        {line.grammarExplanation && (
                          <p className="text-xs md:text-sm text-slate-200 leading-relaxed">
                            {line.grammarExplanation}
                          </p>
                        )}
                      </div>
                    )}

                  {/* Linking / Connected Speech Tips */}
                  {line.linkingPoints && line.linkingPoints.length > 0 && (
                    <div className="rounded-xl bg-slate-900/95 border border-amber-500/25 p-3 space-y-2">
                      <div className="flex items-center gap-1.5 text-amber-300 font-extrabold text-xs">
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>연음 · 리스닝 팁</span>
                      </div>
                      <div className="space-y-1.5">
                        {line.linkingPoints.map((lp, lIdx) => (
                          <div
                            key={lIdx}
                            className="text-xs md:text-sm text-slate-200 leading-snug"
                          >
                            <span className="font-bold text-white">
                              “{lp.written}”
                            </span>{' '}
                            <span className="text-amber-400 font-bold">→</span>{' '}
                            <span className="font-extrabold text-amber-300">
                              {lp.spoken}
                            </span>
                            {lp.tip && (
                              <span className="text-slate-400 ml-1.5">
                                ({lp.tip})
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
