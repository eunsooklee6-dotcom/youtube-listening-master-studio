import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileText,
  Link2,
  ListChecks,
  Youtube,
} from 'lucide-react';
import type { LessonData, TranscriptLine } from '../../types/lesson';
import { useYouTubePlayer } from '../../hooks/useYouTubePlayer';
import { YouTubeStage } from '../player/YouTubeStage';
import { extractYouTubeId } from '../../utils/youtube';
import { AiPromptPanel } from './AiPromptPanel';
import { HomeworkSharePanel } from './HomeworkSharePanel';
import { TranscriptEditor } from './TranscriptEditor';
import { VocabEditor } from './VocabEditor';
import { QuizEditor } from './QuizEditor';
import { ImportExportBar } from './ImportExportBar';

interface StudioModeProps {
  lesson: LessonData;
  onUpdateLesson: (nextLesson: LessonData) => void;
  onResetPreset: () => void;
}

export const StudioMode: React.FC<StudioModeProps> = ({
  lesson,
  onUpdateLesson,
  onResetPreset,
}) => {
  const [urlDraft, setUrlDraft] = useState(lesson.youtubeUrl);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'transcript' | 'vocab' | 'quizzes'>(
    'transcript'
  );
  const [previewLineId, setPreviewLineId] = useState<string | null>(
    lesson.transcript[0]?.id ?? null
  );
  const [tapSyncActive, setTapSyncActive] = useState<boolean>(false);
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setUrlDraft(lesson.youtubeUrl);
  }, [lesson.youtubeUrl]);

  const previewLine =
    lesson.transcript.find((l) => l.id === previewLineId) ??
    lesson.transcript[0] ??
    null;

  const player = useYouTubePlayer({
    videoId: lesson.youtubeId,
    loopRange: previewLine
      ? { start: previewLine.start, end: previewLine.end }
      : null,
    loopEnabled: !tapSyncActive,
    playbackSpeed: 1,
    muted: false,
  });

  const showNotice = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    window.setTimeout(() => {
      setBanner((prev) => (prev?.text === text ? null : prev));
    }, 5500);
  };

  const handleLoadYoutubeUrl = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const extracted = extractYouTubeId(urlDraft);
    if (!extracted) {
      setUrlError(
        '유효한 유튜브 URL 또는 11자리 영상 ID를 추출할 수 없습니다. (예: https://www.youtube.com/watch?v=... 또는 youtu.be/...)'
      );
      return;
    }
    setUrlError(null);
    onUpdateLesson({
      ...lesson,
      youtubeUrl: urlDraft.trim(),
      youtubeId: extracted,
      updatedAt: new Date().toISOString(),
    });
    showNotice(
      'success',
      `유튜브 영상(ID: ${extracted})을 성공적으로 로드했습니다.`
    );
  };

  const handlePreviewLine = (line: TranscriptLine) => {
    setPreviewLineId(line.id);
    player.seekTo(line.start, true);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-6 md:py-8 space-y-7">
      {/* Header + Import/Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-extrabold mb-1.5">
            선생님 제작 스튜디오 · 전체 스크립트 v2.0
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            전체 대본 제작 & AI 반자동 세팅
          </h1>
        </div>

        <ImportExportBar
          lesson={lesson}
          onLoadLesson={(loaded, notice) => {
            onUpdateLesson(loaded);
            if (loaded.transcript[0]) {
              setPreviewLineId(loaded.transcript[0].id);
            }
            showNotice('success', notice);
          }}
          onResetPreset={() => {
            onResetPreset();
            showNotice(
              'success',
              '프렌즈 할로윈 전체 스크립트 기본 프리셋으로 복원했습니다.'
            );
          }}
          onError={(err) => showNotice('error', err)}
        />
      </div>

      {/* Feedback Toast Banner */}
      {banner && (
        <div
          className={`rounded-2xl px-4 py-3.5 border flex items-center gap-3 text-sm font-bold ${
            banner.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
              : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
          }`}
        >
          {banner.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Top Grid: Video URL Loader + Lesson Metadata + Live Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-3xl bg-slate-900/95 border border-slate-800 p-5 md:p-6 space-y-5 shadow-xl">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center">
              <Youtube className="w-5 h-5 text-rose-400" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white">
                유튜브 영상 로드 & 수업 정보
              </h2>
              <p className="text-xs text-slate-400">
                일반 URL, youtu.be, Shorts, Embed 주소 모두 자동 추출
              </p>
            </div>
          </div>

          <form onSubmit={handleLoadYoutubeUrl} className="space-y-2.5">
            <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-sky-400" />
              유튜브 URL 또는 영상 ID
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={urlDraft}
                onChange={(e) => {
                  setUrlDraft(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                placeholder="https://www.youtube.com/watch?v=..."
                className="flex-1 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <button
                type="submit"
                className="shrink-0 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm transition"
              >
                영상 로드
              </button>
            </div>
            {urlError && (
              <p className="text-xs text-rose-400 font-medium">{urlError}</p>
            )}
            <div className="flex items-center justify-between text-xs text-slate-400 pt-0.5">
              <span>
                추출된 ID:{' '}
                <code className="px-2 py-0.5 rounded bg-slate-950 text-sky-300 font-mono">
                  {lesson.youtubeId || '없음'}
                </code>
              </span>
              {player.playerError?.isEmbedRestricted && (
                <span className="text-amber-400 font-bold">
                  ⚠ 임베드 제한 영상 감지됨
                </span>
              )}
            </div>
          </form>

          <hr className="border-slate-800" />

          <div className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">
                수업 제목
              </label>
              <input
                type="text"
                value={lesson.title}
                onChange={(e) =>
                  onUpdateLesson({
                    ...lesson,
                    title: e.target.value,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 px-3.5 py-2.5 text-sm font-bold text-white outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">
                에피소드 / 부제
              </label>
              <input
                type="text"
                value={lesson.subtitle}
                onChange={(e) =>
                  onUpdateLesson({
                    ...lesson,
                    subtitle: e.target.value,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 px-3.5 py-2.5 text-sm text-slate-200 outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">
                대상 학년 / 학습 목표
              </label>
              <input
                type="text"
                value={lesson.targetGrade}
                onChange={(e) =>
                  onUpdateLesson({
                    ...lesson,
                    targetGrade: e.target.value,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 px-3.5 py-2.5 text-sm text-slate-200 outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right: Studio Preview Player */}
        <div className="lg:col-span-7 rounded-3xl bg-slate-900/95 border border-slate-800 p-5 md:p-6 space-y-3 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-sm font-extrabold text-slate-200">
              실시간 미리보기 & 타임스탬프 캡처 플레이어
            </span>
            <span className="text-xs text-slate-400">
              대사 미리듣기 시 해당 문장 자동 반복
            </span>
          </div>

          <YouTubeStage
            containerRef={player.containerRef}
            videoId={lesson.youtubeId}
            isReady={player.isReady}
            isPlaying={player.isPlaying}
            currentTime={player.currentTime}
            duration={player.duration}
            loopRange={
              previewLine
                ? { start: previewLine.start, end: previewLine.end }
                : null
            }
            loopEnabled={!tapSyncActive}
            loopCount={player.loopCount}
            muted={false}
            playerError={player.playerError}
            onSeek={player.seekTo}
            compact
          />
        </div>
      </section>

      {/* Phase 2: Student Homework Share Link & Google Sheets Integration Panel */}
      <HomeworkSharePanel
        lesson={lesson}
        onChangeHomeworkConfig={(homeworkConfig) =>
          onUpdateLesson({
            ...lesson,
            homeworkConfig,
            updatedAt: new Date().toISOString(),
          })
        }
        onNotify={showNotice}
      />

      {/* AI Semi-Auto Prompt + Batch JSON Apply Panel */}
      <AiPromptPanel
        lesson={lesson}
        onApplyLesson={(updated, notice) => {
          onUpdateLesson(updated);
          if (updated.transcript[0]) {
            setPreviewLineId(updated.transcript[0].id);
          }
          showNotice('success', notice);
        }}
        onError={(err) => showNotice('error', err)}
      />

      {/* Manual Editors Switcher: Full Transcript vs Quizzes */}
      <section className="space-y-5">
        <div className="inline-flex p-1.5 rounded-2xl bg-slate-900 border border-slate-800 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('transcript')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-sm transition ${
              activeTab === 'transcript'
                ? 'bg-sky-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>전체 스크립트 편집 ({lesson.transcript.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('vocab')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-sm transition ${
              activeTab === 'vocab'
                ? 'bg-emerald-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>중요 단어 편집 ({lesson.vocabulary.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('quizzes')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-sm transition ${
              activeTab === 'quizzes'
                ? 'bg-violet-500 text-white shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <ListChecks className="w-4 h-4" />
            <span>퀴즈 문항 편집 ({lesson.quizzes.length})</span>
          </button>
        </div>

        {activeTab === 'transcript' ? (
          <TranscriptEditor
            lines={lesson.transcript}
            previewLineId={previewLineId}
            tapSyncActive={tapSyncActive}
            onToggleTapSync={setTapSyncActive}
            onChangeLines={(transcript) =>
              onUpdateLesson({
                ...lesson,
                transcript,
                updatedAt: new Date().toISOString(),
              })
            }
            onPreviewLine={handlePreviewLine}
            onCaptureCurrentTime={player.getPreciseTime}
          />
        ) : activeTab === 'vocab' ? (
          <VocabEditor
            vocabulary={lesson.vocabulary}
            transcript={lesson.transcript}
            onChangeVocabulary={(vocabulary) =>
              onUpdateLesson({
                ...lesson,
                vocabulary,
                updatedAt: new Date().toISOString(),
              })
            }
          />
        ) : (
          <QuizEditor
            quizzes={lesson.quizzes}
            transcript={lesson.transcript}
            onChangeQuizzes={(quizzes) =>
              onUpdateLesson({
                ...lesson,
                quizzes,
                updatedAt: new Date().toISOString(),
              })
            }
          />
        )}
      </section>
    </div>
  );
};
