import React from 'react';
import {
  AlertTriangle,
  ExternalLink,
  ListVideo,
  Repeat,
  VolumeX,
} from 'lucide-react';
import type { PlayerErrorInfo } from '../../hooks/useYouTubePlayer';
import { formatTime } from '../../utils/youtube';

interface YouTubeStageProps {
  containerRef: React.RefObject<HTMLDivElement>;
  videoId: string;
  isReady: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  loopRange: { start: number; end: number } | null;
  loopEnabled: boolean;
  loopCount: number;
  muted: boolean;
  playerError: PlayerErrorInfo | null;
  onSeek: (seconds: number, autoPlay?: boolean) => void;
  compact?: boolean;
  hideIframe?: boolean;
}

export const YouTubeStage: React.FC<YouTubeStageProps> = ({
  containerRef,
  videoId,
  isReady,
  currentTime,
  duration,
  loopRange,
  loopEnabled,
  loopCount,
  muted,
  playerError,
  onSeek,
  compact = false,
  hideIframe = false,
}) => {
  // In loop mode show active line progress; in continuous mode show full video progress
  const activeStart = loopEnabled && loopRange ? loopRange.start : 0;
  const activeEnd =
    loopEnabled && loopRange ? loopRange.end : duration > 0 ? duration : 1;
  const span = Math.max(0.1, activeEnd - activeStart);
  const progressPct = Math.min(
    100,
    Math.max(0, ((currentTime - activeStart) / span) * 100)
  );

  const handleBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const targetSec = activeStart + ratio * span;
    onSeek(targetSec, true);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative z-0 isolate w-full aspect-video rounded-2xl overflow-hidden bg-black border border-slate-800 shadow-2xl">
        {/* YouTube IFrame Mount */}
        <div
          ref={containerRef}
          className={`w-full h-full ${hideIframe ? 'invisible' : ''}`}
        />

        {/* Loading Overlay */}
        {!isReady && !playerError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 text-slate-300 gap-3 pointer-events-none">
            <div className="w-10 h-10 rounded-full border-4 border-sky-500/30 border-t-sky-400 animate-spin" />
            <p className="text-base font-medium">YouTube 플레이어 불러오는 중...</p>
          </div>
        )}

        {/* Pair Dubbing Mute Badge */}
        {muted && !playerError && (
          <div className="absolute top-3 left-3 z-20 flex items-center gap-2 px-4 py-2 rounded-full bg-rose-600/95 text-white font-bold text-sm md:text-base shadow-lg backdrop-blur animate-pulse pointer-events-none">
            <VolumeX className="w-5 h-5" />
            <span>짝꿍 더빙 모드 ON · 음소거</span>
          </div>
        )}

        {/* Mode Status Pill */}
        {!playerError && !compact && (
          <div
            className={`absolute top-3 right-3 z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-full text-white font-semibold text-xs md:text-sm shadow-lg backdrop-blur pointer-events-none ${
              loopEnabled ? 'bg-cyan-600/90' : 'bg-slate-900/85 border border-slate-700'
            }`}
          >
            {loopEnabled && loopRange ? (
              <>
                <Repeat className="w-4 h-4" />
                <span>
                  한 문장 반복 {formatTime(loopRange.start, true)} ~{' '}
                  {formatTime(loopRange.end, true)}
                </span>
                {loopCount > 0 && (
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-white/20 text-xs">
                    {loopCount}회
                  </span>
                )}
              </>
            ) : (
              <>
                <ListVideo className="w-4 h-4 text-sky-400" />
                <span>연속 재생 모드</span>
              </>
            )}
          </div>
        )}

        {/* Embed Restriction / Error Overlay */}
        {playerError && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/95 p-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center mb-4">
              <AlertTriangle className="w-8 h-8 text-amber-400" />
            </div>
            <h3 className="text-xl md:text-2xl font-bold text-amber-300 mb-2">
              {playerError.title}
            </h3>
            <p className="text-sm md:text-base text-slate-300 max-w-lg leading-relaxed mb-5">
              {playerError.detail}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {videoId && (
                <a
                  href={`https://www.youtube.com/watch?v=${videoId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition"
                >
                  <ExternalLink className="w-4 h-4" />
                  유튜브에서 직접 열기
                </a>
              )}
              <span className="text-xs text-slate-400 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
                오류 코드: {playerError.code}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* High-Precision Progress Bar */}
      <div
        className={`rounded-xl bg-slate-900/90 border border-slate-800 ${
          compact ? 'px-3 py-2' : 'px-4 py-3'
        }`}
      >
        <div className="flex items-center justify-between text-xs md:text-sm font-mono text-slate-300 mb-2">
          <span className="flex items-center gap-2">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                loopEnabled ? 'bg-cyan-400' : 'bg-sky-400'
              }`}
            />
            {loopEnabled && loopRange ? (
              <>
                문장 시작{' '}
                <strong className="text-cyan-300">
                  {formatTime(loopRange.start, true)}
                </strong>
              </>
            ) : (
              <span>처음 0:00</span>
            )}
          </span>
          <span className="text-slate-100 font-bold">
            현재 {formatTime(currentTime, true)}
            {duration > 0 && (
              <span className="text-slate-500 font-normal">
                {' '}
                / {formatTime(duration)}
              </span>
            )}
          </span>
          <span>
            {loopEnabled && loopRange ? (
              <>
                문장 종료{' '}
                <strong className="text-amber-300">
                  {formatTime(loopRange.end, true)}
                </strong>
              </>
            ) : (
              <span>전체 {duration > 0 ? formatTime(duration) : '--:--'}</span>
            )}
          </span>
        </div>
        <div
          onClick={handleBarClick}
          title="클릭하여 원하는 위치로 이동"
          className="relative h-3 w-full rounded-full bg-slate-800 overflow-hidden cursor-pointer"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-75 ${
              loopEnabled
                ? 'bg-gradient-to-r from-cyan-400 to-amber-400'
                : 'bg-gradient-to-r from-sky-500 to-cyan-400'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
};
