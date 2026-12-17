import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Repeat, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import type {
  GrammarHighlight,
  PlaybackMode,
  SubtitleStage,
  TranscriptLine,
} from '../../types/lesson';
import { formatTime } from '../../utils/youtube';

interface CurrentLineBannerProps {
  line: TranscriptLine | null;
  subtitleStage: SubtitleStage;
  isPlaying: boolean;
  playbackMode: PlaybackMode;
  onToggleLoopLine: () => void;
  onReplayLine: () => void;
  /** Optional: allow peeking in Stage 1 */
  allowStage1Peek?: boolean;
}

const HIGHLIGHT_STYLES: Record<
  NonNullable<GrammarHighlight['color']>,
  string
> = {
  sky: 'bg-sky-400/25 text-sky-100 border-b-2 border-sky-400 px-1 rounded',
  amber: 'bg-amber-400/25 text-amber-100 border-b-2 border-amber-400 px-1 rounded',
  emerald:
    'bg-emerald-400/25 text-emerald-100 border-b-2 border-emerald-400 px-1 rounded',
  rose: 'bg-rose-400/25 text-rose-100 border-b-2 border-rose-400 px-1 rounded',
  violet:
    'bg-violet-400/25 text-violet-100 border-b-2 border-violet-400 px-1 rounded',
};

function renderHighlighted(
  text: string,
  highlights?: GrammarHighlight[]
): React.ReactNode {
  if (!highlights || highlights.length === 0) return text;
  const lower = text.toLowerCase();
  const ranges: Array<{
    start: number;
    end: number;
    color: NonNullable<GrammarHighlight['color']>;
  }> = [];

  for (const h of highlights) {
    const p = h.phrase.trim();
    if (!p) continue;
    const idx = lower.indexOf(p.toLowerCase());
    if (idx === -1) continue;
    const end = idx + p.length;
    if (!ranges.some((r) => !(end <= r.start || idx >= r.end))) {
      ranges.push({ start: idx, end, color: h.color || 'sky' });
    }
  }
  if (ranges.length === 0) return text;
  ranges.sort((a, b) => a.start - b.start);

  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  ranges.forEach((r, idx) => {
    if (r.start > cursor) {
      nodes.push(
        <React.Fragment key={`t-${idx}`}>
          {text.slice(cursor, r.start)}
        </React.Fragment>
      );
    }
    nodes.push(
      <span key={`h-${idx}`} className={HIGHLIGHT_STYLES[r.color]}>
        {text.slice(r.start, r.end)}
      </span>
    );
    cursor = r.end;
  });
  if (cursor < text.length) {
    nodes.push(
      <React.Fragment key="t-end">{text.slice(cursor)}</React.Fragment>
    );
  }
  return nodes;
}

export const CurrentLineBanner: React.FC<CurrentLineBannerProps> = ({
  line,
  subtitleStage,
  isPlaying,
  playbackMode,
  onToggleLoopLine,
  onReplayLine,
  allowStage1Peek = true,
}) => {
  const [peeked, setPeeked] = useState(false);

  // Reset peek when moving to a new line
  useEffect(() => {
    setPeeked(false);
  }, [line?.id, subtitleStage]);

  if (!line) return null;

  const isBlurred = subtitleStage === 1 && !peeked;
  const isLooping = playbackMode === 'loop-line';

  return (
    <div
      className={`rounded-2xl border-2 px-4 py-3.5 transition-all shadow-lg ${
        isLooping
          ? 'bg-slate-900/95 border-cyan-400 shadow-glow'
          : subtitleStage === 3 && line.isCoreGrammar
          ? 'bg-slate-900/95 border-amber-400/60'
          : 'bg-slate-900/95 border-sky-400/50'
      }`}
    >
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-sky-400 text-slate-950 font-mono font-extrabold text-xs">
            {isPlaying && <Volume2 className="w-3.5 h-3.5 animate-pulse" />}
            <span>{formatTime(line.start)}</span>
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-sky-200 font-extrabold text-xs">
            {line.speaker}
          </span>
          {line.isCoreGrammar && subtitleStage === 3 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-extrabold text-xs">
              <Sparkles className="w-3 h-3" />
              {line.grammarTag || '핵심 문법'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onReplayLine}
            title="현재 문장 처음부터 다시 듣기"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs transition"
          >
            <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
            <span>다시 듣기</span>
          </button>

          <button
            type="button"
            onClick={onToggleLoopLine}
            title="이 문장만 끝없이 반복 재생 켜기/끄기"
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-extrabold text-xs border transition ${
              isLooping
                ? 'bg-cyan-400 border-cyan-300 text-slate-950 shadow'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
            <span>{isLooping ? '반복 중 ON' : '이 문장 반복'}</span>
          </button>

          {subtitleStage === 1 && allowStage1Peek && (
            <button
              type="button"
              onClick={() => setPeeked((p) => !p)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition ${
                peeked
                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
            >
              {peeked ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>가리기</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 text-sky-400" />
                  <span>현재 대사 보기</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Live English Line */}
      <p
        className={`text-lg md:text-xl font-extrabold text-white leading-snug transition-all ${
          isBlurred ? 'blur-[7px] opacity-65 select-none' : 'blur-0 opacity-100'
        }`}
      >
        {subtitleStage === 3 && line.isCoreGrammar
          ? renderHighlighted(line.english, line.grammarHighlights)
          : line.english}
      </p>

      {/* Korean Translation in Stage 3 */}
      {subtitleStage === 3 && line.korean && (
        <p className="mt-1.5 text-sm md:text-base text-slate-300 font-medium">
          {line.korean}
        </p>
      )}
    </div>
  );
};
