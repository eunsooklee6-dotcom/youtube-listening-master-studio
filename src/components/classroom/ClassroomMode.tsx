import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Sparkles } from 'lucide-react';
import type {
  LessonData,
  PlaybackMode,
  PlaybackSpeed,
  SubtitleStage,
  TranscriptLine,
} from '../../types/lesson';
import { useYouTubePlayer } from '../../hooks/useYouTubePlayer';
import { YouTubeStage } from '../player/YouTubeStage';
import { CurrentLineBanner } from '../player/CurrentLineBanner';
import { ClassroomControls } from './ClassroomControls';
import { QuizPreviewModal } from './QuizPreviewModal';
import { InteractiveTranscriptList } from '../transcript/InteractiveTranscriptList';

interface ClassroomModeProps {
  lesson: LessonData;
}

function findLineByTime(
  lines: TranscriptLine[],
  timeSec: number
): TranscriptLine | null {
  if (lines.length === 0) return null;

  // Exact match inside [start, end)
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (timeSec >= line.start - 0.05 && timeSec < line.end) {
      return line;
    }
  }

  // Fallback during brief silence gaps: most recent started line
  let lastPassed: TranscriptLine | null = null;
  for (let i = 0; i < lines.length; i += 1) {
    if (timeSec >= lines[i].start) {
      lastPassed = lines[i];
    } else {
      break;
    }
  }
  return lastPassed ?? lines[0];
}

export const ClassroomMode: React.FC<ClassroomModeProps> = ({ lesson }) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [selectedLineId, setSelectedLineId] = useState<string>(
    lesson.transcript[0]?.id ?? ''
  );
  const [subtitleStage, setSubtitleStage] = useState<SubtitleStage>(1);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('continuous');
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);
  const [muted, setMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showQuizModal, setShowQuizModal] = useState<boolean>(false);

  // Sync selectedLineId if lesson transcript changes
  useEffect(() => {
    if (!lesson.transcript.some((l) => l.id === selectedLineId)) {
      setSelectedLineId(lesson.transcript[0]?.id ?? '');
    }
  }, [lesson.transcript, selectedLineId]);

  const selectedLine = useMemo(
    () =>
      lesson.transcript.find((l) => l.id === selectedLineId) ??
      lesson.transcript[0] ??
      null,
    [lesson.transcript, selectedLineId]
  );

  const loopEnabled = playbackMode === 'loop-line';
  const loopRange = selectedLine
    ? { start: selectedLine.start, end: selectedLine.end }
    : null;

  const player = useYouTubePlayer({
    videoId: lesson.youtubeId,
    loopRange,
    loopEnabled,
    playbackSpeed,
    muted,
    volume,
  });

  // In continuous mode, active line follows live video time; in loop-line mode, stays locked to selected line
  const liveSyncedLine = useMemo(
    () => findLineByTime(lesson.transcript, player.currentTime),
    [lesson.transcript, player.currentTime]
  );

  const activeLine: TranscriptLine | null =
    playbackMode === 'loop-line'
      ? selectedLine
      : player.isPlaying || player.currentTime > 0
      ? liveSyncedLine ?? selectedLine
      : selectedLine;

  const handleSelectLine = useCallback(
    (line: TranscriptLine) => {
      setSelectedLineId(line.id);
      player.seekTo(line.start, true);
    },
    [player]
  );

  const handleChangePlaybackMode = useCallback(
    (nextMode: PlaybackMode) => {
      if (nextMode === 'loop-line' && activeLine) {
        // Lock onto the currently spoken sentence right when teacher clicks loop-line!
        setSelectedLineId(activeLine.id);
      }
      setPlaybackMode(nextMode);
    },
    [activeLine]
  );

  const handleReplayCurrentLine = useCallback(() => {
    const target = activeLine ?? selectedLine;
    if (!target) return;
    setSelectedLineId(target.id);
    player.seekTo(target.start, true);
  }, [activeLine, selectedLine, player]);

  const handleJumpToLineId = useCallback(
    (lineId: string) => {
      const target = lesson.transcript.find((l) => l.id === lineId);
      if (target) {
        setSelectedLineId(target.id);
        setPlaybackMode('loop-line');
        player.seekTo(target.start, true);
      }
    },
    [lesson.transcript, player]
  );

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await (rootRef.current ?? document.documentElement).requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Teacher classroom keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (showQuizModal) return;

      if (e.code === 'Space') {
        e.preventDefault();
        player.togglePlay();
      } else if (e.key === '1') {
        setSubtitleStage(1);
      } else if (e.key === '2') {
        setSubtitleStage(2);
      } else if (e.key === '3') {
        setSubtitleStage(3);
      } else if (e.key.toLowerCase() === 'r') {
        handleReplayCurrentLine();
      } else if (e.key.toLowerCase() === 'l') {
        handleChangePlaybackMode(
          playbackMode === 'continuous' ? 'loop-line' : 'continuous'
        );
      } else if (e.key.toLowerCase() === 'm') {
        setMuted((prev) => !prev);
      } else if (e.key.toLowerCase() === 's') {
        setPlaybackSpeed((prev) => (prev === 1 ? 0.75 : 1));
      } else if (e.key.toLowerCase() === 'f') {
        handleToggleFullscreen();
      } else if (
        (e.key === 'ArrowRight' || e.key === 'ArrowDown') &&
        lesson.transcript.length > 0
      ) {
        e.preventDefault();
        const idx = lesson.transcript.findIndex((l) => l.id === activeLine?.id);
        const next = lesson.transcript[(idx + 1) % lesson.transcript.length];
        if (next) handleSelectLine(next);
      } else if (
        (e.key === 'ArrowLeft' || e.key === 'ArrowUp') &&
        lesson.transcript.length > 0
      ) {
        e.preventDefault();
        const idx = lesson.transcript.findIndex((l) => l.id === activeLine?.id);
        const prev =
          lesson.transcript[
            (idx - 1 + lesson.transcript.length) % lesson.transcript.length
          ];
        if (prev) handleSelectLine(prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    player,
    handleReplayCurrentLine,
    handleChangePlaybackMode,
    handleToggleFullscreen,
    handleSelectLine,
    playbackMode,
    lesson.transcript,
    activeLine?.id,
    showQuizModal,
  ]);

  const coreGrammarLines = useMemo(
    () => lesson.transcript.filter((l) => l.isCoreGrammar),
    [lesson.transcript]
  );

  if (lesson.transcript.length === 0) {
    return (
      <div className="max-w-3xl mx-auto my-16 p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-3">
        <h2 className="text-2xl font-bold text-white">등록된 전체 대본이 없습니다</h2>
        <p className="text-slate-400">
          상단의 [제작 모드]에서 유튜브 영상과 전체 대본을 추가해 주세요.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={`w-full ${
        isFullscreen ? 'bg-slate-950 p-5 overflow-y-auto min-h-screen' : ''
      }`}
    >
      <div className="max-w-[1640px] mx-auto px-4 md:px-6 xl:px-8 py-5 md:py-6 space-y-5">
        {/* Top Compact Lesson Banner */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs md:text-sm font-bold">
                {lesson.targetGrade}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs md:text-sm font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                전체 {lesson.transcript.length}문장 · 핵심 문법{' '}
                {coreGrammarLines.length}문장
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              {lesson.title}
            </h1>
          </div>

          <div className="hidden 2xl:flex items-center gap-2 text-xs text-slate-400 bg-slate-900/80 border border-slate-800 px-3.5 py-2 rounded-xl">
            <Keyboard className="w-4 h-4 text-sky-400" />
            <span>
              단축키: <strong className="text-slate-200">1·2·3</strong> 보기단계 ·{' '}
              <strong className="text-slate-200">Space</strong> 재생 ·{' '}
              <strong className="text-slate-200">L</strong> 연속/반복 ·{' '}
              <strong className="text-slate-200">R</strong> 다시듣기 ·{' '}
              <strong className="text-slate-200">M</strong> 더빙음소거 ·{' '}
              <strong className="text-slate-200">↑/↓</strong> 문장이동
            </span>
          </div>
        </div>

        {/* Main 2-Column Big-Screen Classroom Stage */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Sticky Current Line + Video + Controls Column */}
          <div className="xl:col-span-6 xl:sticky xl:top-24 space-y-3.5">
            <CurrentLineBanner
              line={activeLine}
              subtitleStage={subtitleStage}
              isPlaying={player.isPlaying}
              playbackMode={playbackMode}
              onToggleLoopLine={() =>
                handleChangePlaybackMode(
                  playbackMode === 'continuous' ? 'loop-line' : 'continuous'
                )
              }
              onReplayLine={handleReplayCurrentLine}
            />

            <YouTubeStage
              containerRef={player.containerRef}
              videoId={lesson.youtubeId}
              isReady={player.isReady}
              isPlaying={player.isPlaying}
              currentTime={player.currentTime}
              duration={player.duration}
              loopRange={loopRange}
              loopEnabled={loopEnabled}
              loopCount={player.loopCount}
              muted={muted}
              playerError={player.playerError}
              onSeek={player.seekTo}
              hideIframe={showQuizModal}
            />

            <ClassroomControls
              isPlaying={player.isPlaying}
              playbackMode={playbackMode}
              playbackSpeed={playbackSpeed}
              muted={muted}
              volume={volume}
              ytMutedByBrowser={player.ytMutedByBrowser}
              isFullscreen={isFullscreen}
              quizCount={lesson.quizzes.length}
              onTogglePlay={player.togglePlay}
              onReplayCurrentLine={handleReplayCurrentLine}
              onChangePlaybackMode={handleChangePlaybackMode}
              onChangeSpeed={setPlaybackSpeed}
              onToggleMute={() => setMuted((v) => !v)}
              onChangeVolume={(nextVol) => {
                setVolume(nextVol);
                if (nextVol > 0 && muted) setMuted(false);
                if (nextVol === 0 && !muted) setMuted(true);
              }}
              onForceUnmute={() => {
                setMuted(false);
                setVolume(100);
                player.forceUnmute();
              }}
              onOpenQuiz={() => {
                player.pause();
                setShowQuizModal(true);
              }}
              onToggleFullscreen={handleToggleFullscreen}
            />

            {/* Quick Jump Chips for Core Grammar Sentences */}
            {coreGrammarLines.length > 0 && (
              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs md:text-sm font-extrabold text-amber-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    핵심 문법 문장 바로가기
                  </span>
                  <span className="text-slate-400 font-normal text-xs">
                    클릭 즉시 해당 문장으로 이동
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {coreGrammarLines.map((line, idx) => {
                    const isCurrent = activeLine?.id === line.id;
                    return (
                      <button
                        key={line.id}
                        type="button"
                        onClick={() => handleSelectLine(line)}
                        className={`px-3 py-1.5 rounded-xl text-xs md:text-sm font-bold border transition ${
                          isCurrent
                            ? 'bg-amber-400 border-amber-300 text-slate-950 shadow'
                            : 'bg-slate-950 border-slate-700 text-slate-200 hover:border-amber-400/60 hover:text-amber-200'
                        }`}
                      >
                        #{idx + 1} {line.grammarTag || '핵심 문법'}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Synchronized Full Transcript Column */}
          <div className="xl:col-span-6">
            <InteractiveTranscriptList
              lines={lesson.transcript}
              activeLineId={activeLine?.id ?? null}
              isPlaying={player.isPlaying}
              subtitleStage={subtitleStage}
              playbackMode={playbackMode}
              onChangeStage={setSubtitleStage}
              onSelectLine={handleSelectLine}
              largeScreen
            />
          </div>
        </div>
      </div>

      {/* Classroom Quiz Overlay */}
      {showQuizModal && (
        <QuizPreviewModal
          quizzes={lesson.quizzes}
          transcript={lesson.transcript}
          onClose={() => setShowQuizModal(false)}
          onJumpToLine={handleJumpToLineId}
        />
      )}
    </div>
  );
};
