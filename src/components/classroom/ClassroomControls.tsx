import React from 'react';
import {
  Gauge,
  HelpCircle,
  ListVideo,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PlaybackMode, PlaybackSpeed } from '../../types/lesson';

interface ClassroomControlsProps {
  isPlaying: boolean;
  playbackMode: PlaybackMode;
  playbackSpeed: PlaybackSpeed;
  muted: boolean;
  volume: number;
  ytMutedByBrowser: boolean;
  isFullscreen: boolean;
  quizCount: number;
  onTogglePlay: () => void;
  onReplayCurrentLine: () => void;
  onChangePlaybackMode: (mode: PlaybackMode) => void;
  onChangeSpeed: (speed: PlaybackSpeed) => void;
  onToggleMute: () => void;
  onChangeVolume: (vol: number) => void;
  onForceUnmute: () => void;
  onOpenQuiz: () => void;
  onToggleFullscreen: () => void;
}

export const ClassroomControls: React.FC<ClassroomControlsProps> = ({
  isPlaying,
  playbackMode,
  playbackSpeed,
  muted,
  volume,
  ytMutedByBrowser,
  isFullscreen,
  quizCount,
  onTogglePlay,
  onReplayCurrentLine,
  onChangePlaybackMode,
  onChangeSpeed,
  onToggleMute,
  onChangeVolume,
  onForceUnmute,
  onOpenQuiz,
  onToggleFullscreen,
}) => {
  return (
    <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-4 space-y-3.5 shadow-xl">
      {/* Browser Autoplay Mute Recovery Alert */}
      {ytMutedByBrowser && !muted && (
        <button
          type="button"
          onClick={onForceUnmute}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition shadow animate-pulse"
        >
          <Volume2 className="w-5 h-5" />
          <span>유튜브 플레이어가 음소거되어 있습니다 — 여기를 클릭해 소리 켜기</span>
        </button>
      )}

      {/* Row 1: Playback Mode Switch (연속 재생 vs 한 문장 반복) */}
      <div className="grid grid-cols-2 gap-2 p-1.5 rounded-xl bg-slate-950 border border-slate-800">
        <button
          type="button"
          onClick={() => onChangePlaybackMode('continuous')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg font-extrabold text-sm md:text-base transition ${
            playbackMode === 'continuous'
              ? 'bg-sky-500 text-slate-950 shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
          title="클릭한 문장부터 끝까지 이어서 듣기 (L)"
        >
          <ListVideo className="w-4 h-4 md:w-5 md:h-5 shrink-0" />
          <span>연속 재생 모드</span>
        </button>

        <button
          type="button"
          onClick={() => onChangePlaybackMode('loop-line')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg font-extrabold text-sm md:text-base transition ${
            playbackMode === 'loop-line'
              ? 'bg-cyan-400 text-slate-950 shadow-glow'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
          title="클릭한 한 문장만 끝나면 계속 반복하기 (L)"
        >
          <Repeat className="w-4 h-4 md:w-5 md:h-5 shrink-0" />
          <span>한 문장 반복 모드</span>
        </button>
      </div>

      {/* Row 2: Transport + Speed + Dubbing Mute + Quiz + Fullscreen */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm md:text-base transition shadow-lg"
            title="재생 / 일시정지 (Space)"
          >
            {isPlaying ? (
              <>
                <Pause className="w-5 h-5 fill-current" />
                <span>일시정지</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" />
                <span>재생</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReplayCurrentLine}
            className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-sm md:text-base border border-slate-700 transition"
            title="현재 문장 처음부터 다시 듣기 (R)"
          >
            <RotateCcw className="w-4 h-4 text-sky-400" />
            <span>이 문장 다시</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Speed Selector */}
          <div className="inline-flex items-center rounded-xl bg-slate-950 p-1 border border-slate-800">
            <span className="hidden sm:inline-flex items-center gap-1 px-2 text-xs font-bold text-slate-400">
              <Gauge className="w-3.5 h-3.5" />
            </span>
            {([0.75, 1] as PlaybackSpeed[]).map((speed) => {
              const active = playbackSpeed === speed;
              return (
                <button
                  key={speed}
                  type="button"
                  onClick={() => onChangeSpeed(speed)}
                  className={`px-3 py-2 rounded-lg font-extrabold text-xs md:text-sm transition ${
                    active
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {speed === 1 ? '1.0x' : '0.75x'}
                </button>
              );
            })}
          </div>

          {/* Pair Dubbing Mute Toggle */}
          <button
            type="button"
            onClick={onToggleMute}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs md:text-sm border-2 transition ${
              muted
                ? 'bg-rose-500/20 border-rose-400 text-rose-200 shadow-lg'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
            }`}
            title="짝꿍 더빙 연습용 음소거 (M)"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
            <span>짝꿍 더빙 {muted ? '음소거 ON' : '소리 ON'}</span>
          </button>

          {/* Volume Slider */}
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
            <Volume2 className="w-4 h-4 text-sky-400 shrink-0" />
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={muted ? 0 : volume}
              onChange={(e) => onChangeVolume(Number(e.target.value))}
              aria-label="음량 조절"
              className="w-20 accent-sky-400 cursor-pointer"
            />
            <span className="font-mono w-7 text-right">
              {muted ? 0 : volume}%
            </span>
          </label>

          {/* Classroom Quiz Overlay */}
          {quizCount > 0 && (
            <button
              type="button"
              onClick={onOpenQuiz}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs md:text-sm transition shadow-lg"
            >
              <HelpCircle className="w-4 h-4" />
              <span>퀴즈 ({quizCount})</span>
            </button>
          )}

          {/* Fullscreen Button */}
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="inline-flex items-center justify-center p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            title="교실 전체화면 전환 (F)"
            aria-label="전체화면 전환"
          >
            {isFullscreen ? (
              <Minimize2 className="w-5 h-5" />
            ) : (
              <Maximize2 className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
