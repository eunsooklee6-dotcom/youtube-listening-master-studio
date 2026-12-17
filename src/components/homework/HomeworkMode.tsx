import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Gauge,
  Headphones,
  ListChecks,
  ListVideo,
  Lock,
  Mic,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import type {
  LessonData,
  PlaybackMode,
  PlaybackSpeed,
  QuizItem,
  SubtitleStage,
  TranscriptLine,
} from '../../types/lesson';
import { useYouTubePlayer } from '../../hooks/useYouTubePlayer';
import { YouTubeStage } from '../player/YouTubeStage';
import { CurrentLineBanner } from '../player/CurrentLineBanner';
import { InteractiveTranscriptList } from '../transcript/InteractiveTranscriptList';
import { HomeworkQuizStep } from './HomeworkQuizStep';
import {
  HomeworkRecordingStep,
  type LineRecording,
} from './HomeworkRecordingStep';
import { VocabMode } from '../vocab/VocabMode';
import {
  submitHomeworkToGoogleSheet,
  type HomeworkSubmissionPayload,
  type SubmitResult,
} from '../../utils/googleSheets';

interface HomeworkModeProps {
  lesson: LessonData;
  isStudentLinkMode?: boolean;
}

type HomeworkStep = 1 | 2 | 3;

interface SavedHomeworkProgress {
  studentName: string;
  classCode: string;
  heardLineIds: string[];
  maxWatchedSec: number;
  session1CertifiedAt: string | null;
  session1CrossDevice: boolean;
  quizAnswers: Record<string, number>;
  quizSubmitted: boolean;
  session2CertifiedAt: string | null;
}

function getProgressKey(youtubeId: string): string {
  return `ylms_hw_progress_v2_${youtubeId || 'default'}`;
}

function loadSavedProgress(
  youtubeId: string,
  defaultClassCode: string
): SavedHomeworkProgress {
  try {
    const raw = localStorage.getItem(getProgressKey(youtubeId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedHomeworkProgress>;
      return {
        studentName: parsed.studentName ?? '',
        classCode: parsed.classCode || defaultClassCode,
        heardLineIds: Array.isArray(parsed.heardLineIds)
          ? parsed.heardLineIds
          : [],
        maxWatchedSec: Number(parsed.maxWatchedSec ?? 0),
        session1CertifiedAt: parsed.session1CertifiedAt ?? null,
        session1CrossDevice: Boolean(parsed.session1CrossDevice),
        quizAnswers:
          parsed.quizAnswers && typeof parsed.quizAnswers === 'object'
            ? parsed.quizAnswers
            : {},
        quizSubmitted: Boolean(parsed.quizSubmitted),
        session2CertifiedAt: parsed.session2CertifiedAt ?? null,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    studentName: '',
    classCode: defaultClassCode,
    heardLineIds: [],
    maxWatchedSec: 0,
    session1CertifiedAt: null,
    session1CrossDevice: false,
    quizAnswers: {},
    quizSubmitted: false,
    session2CertifiedAt: null,
  };
}

function formatKoreanTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString('ko-KR', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function findLineByTime(
  lines: TranscriptLine[],
  timeSec: number
): TranscriptLine | null {
  if (lines.length === 0) return null;
  for (let i = 0; i < lines.length; i += 1) {
    if (timeSec >= lines[i].start - 0.05 && timeSec < lines[i].end) {
      return lines[i];
    }
  }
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

function buildCoreGrammarQuizzes(
  lesson: LessonData,
  coreLines: TranscriptLine[]
): QuizItem[] {
  const coreIdSet = new Set(coreLines.map((l) => l.id));
  const linkedQuizzes = lesson.quizzes.filter(
    (q) =>
      (q.lineId && coreIdSet.has(q.lineId)) ||
      (!q.lineId && q.type === 'grammar')
  );
  if (linkedQuizzes.length > 0) return linkedQuizzes;
  if (lesson.quizzes.length > 0) return lesson.quizzes;

  return coreLines.slice(0, 6).map((line, idx) => {
    const targetPhrase =
      line.grammarHighlights?.[0]?.phrase ||
      line.english.split(' ').slice(0, 3).join(' ');
    const blanked = line.english.replace(targetPhrase, '( _____ )');
    return {
      id: `auto-quiz-${idx + 1}`,
      type: 'grammar',
      lineId: line.id,
      question: `[핵심 문법] "${line.grammarTag || '핵심 표현'}"에 알맞은 구문을 고르세요.`,
      sentence: blanked,
      options: [targetPhrase, 'not sure', 'something else', 'none of the above'],
      answerIndex: 0,
      explanation:
        line.grammarExplanation || `원문: "${line.english}" (${line.korean})`,
    };
  });
}

export const HomeworkMode: React.FC<HomeworkModeProps> = ({ lesson }) => {
  const defaultClass = lesson.homeworkConfig?.classCode || 'M2-CLASS';
  const [initialSaved] = useState<SavedHomeworkProgress>(() =>
    loadSavedProgress(lesson.youtubeId, defaultClass)
  );

  const [homeworkView, setHomeworkView] = useState<'vocab' | 'mission'>(
    'mission'
  );
  // If student already certified Session 1 on this device and hasn't certified Session 2 yet, start smoothly on Step 2!
  const [step, setStep] = useState<HomeworkStep>(() =>
    initialSaved.session1CertifiedAt && !initialSaved.session2CertifiedAt
      ? 2
      : 1
  );
  const [studentName, setStudentName] = useState<string>(
    initialSaved.studentName
  );
  const [classCode, setClassCode] = useState<string>(
    lesson.homeworkConfig?.classCode || initialSaved.classCode
  );
  const [studentNote, setStudentNote] = useState<string>('');

  // Step 1 Listening State
  const [selectedLineId, setSelectedLineId] = useState<string>(
    lesson.transcript[0]?.id ?? ''
  );
  const [subtitleStage, setSubtitleStage] = useState<SubtitleStage>(1);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('continuous');
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);
  const [heardLineIds, setHeardLineIds] = useState<Set<string>>(
    () => new Set(initialSaved.heardLineIds)
  );
  const [maxWatchedSec, setMaxWatchedSec] = useState<number>(
    initialSaved.maxWatchedSec
  );

  // 2-Session Certification Stamps
  const [session1CertifiedAt, setSession1CertifiedAt] = useState<string | null>(
    initialSaved.session1CertifiedAt
  );
  const [session1CrossDevice, setSession1CrossDevice] = useState<boolean>(
    initialSaved.session1CrossDevice
  );
  const [session2CertifiedAt, setSession2CertifiedAt] = useState<string | null>(
    initialSaved.session2CertifiedAt
  );

  // Step 2 Quiz State
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>(
    initialSaved.quizAnswers
  );
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(
    initialSaved.quizSubmitted
  );

  // Step 3 Recording State
  const [recordings, setRecordings] = useState<Record<string, LineRecording>>(
    {}
  );

  // Submission State (shared receipt banner for both Session 1 & Session 2)
  const [submittingStage, setSubmittingStage] = useState<
    null | 'session1' | 'session2'
  >(null);
  const [latestReceipt, setLatestReceipt] = useState<{
    result: SubmitResult;
    payload: HomeworkSubmissionPayload;
  } | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const playerTopRef = useRef<HTMLDivElement | null>(null);

  // Auto-save progress to localStorage so 1교시 → 2교시 persists seamlessly across sessions!
  useEffect(() => {
    try {
      const data: SavedHomeworkProgress = {
        studentName,
        classCode,
        heardLineIds: Array.from(heardLineIds),
        maxWatchedSec,
        session1CertifiedAt,
        session1CrossDevice,
        quizAnswers,
        quizSubmitted,
        session2CertifiedAt,
      };
      localStorage.setItem(getProgressKey(lesson.youtubeId), JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
  }, [
    lesson.youtubeId,
    studentName,
    classCode,
    heardLineIds,
    maxWatchedSec,
    session1CertifiedAt,
    session1CrossDevice,
    quizAnswers,
    quizSubmitted,
    session2CertifiedAt,
  ]);

  const coreLines = useMemo(() => {
    const core = lesson.transcript.filter((l) => l.isCoreGrammar);
    return core.length > 0 ? core : lesson.transcript.slice(0, 4);
  }, [lesson.transcript]);

  const homeworkQuizzes = useMemo(
    () => buildCoreGrammarQuizzes(lesson, coreLines),
    [lesson, coreLines]
  );

  const selectedLine = useMemo(
    () =>
      lesson.transcript.find((l) => l.id === selectedLineId) ??
      lesson.transcript[0] ??
      null,
    [lesson.transcript, selectedLineId]
  );

  const player = useYouTubePlayer({
    videoId: lesson.youtubeId,
    loopRange: selectedLine
      ? { start: selectedLine.start, end: selectedLine.end }
      : null,
    loopEnabled: playbackMode === 'loop-line',
    playbackSpeed,
    muted: false,
    volume: 100,
  });

  const liveSyncedLine = useMemo(
    () => findLineByTime(lesson.transcript, player.currentTime),
    [lesson.transcript, player.currentTime]
  );

  const activeLine =
    playbackMode === 'loop-line'
      ? selectedLine
      : player.isPlaying || player.currentTime > 0
      ? liveSyncedLine ?? selectedLine
      : selectedLine;

  useEffect(() => {
    if (!player.isPlaying) return;
    if (player.currentTime > maxWatchedSec) {
      setMaxWatchedSec(player.currentTime);
    }
    if (liveSyncedLine) {
      setHeardLineIds((prev) => {
        if (prev.has(liveSyncedLine.id)) return prev;
        const next = new Set(prev);
        next.add(liveSyncedLine.id);
        return next;
      });
    }
  }, [player.isPlaying, player.currentTime, liveSyncedLine, maxWatchedSec]);

  const handleSelectLine = useCallback(
    (line: TranscriptLine) => {
      setSelectedLineId(line.id);
      setHeardLineIds((prev) => {
        if (prev.has(line.id)) return prev;
        const next = new Set(prev);
        next.add(line.id);
        return next;
      });
      player.seekTo(line.start, true);
    },
    [player]
  );

  const handleListenLineFromStep = useCallback(
    (lineId: string) => {
      const target = lesson.transcript.find((l) => l.id === lineId);
      if (!target) return;
      setSelectedLineId(target.id);
      setPlaybackMode('loop-line');
      player.seekTo(target.start, true);
      playerTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [lesson.transcript, player]
  );

  // Step 1 Listening Criteria
  const heardCoreCount = useMemo(
    () => coreLines.filter((l) => heardLineIds.has(l.id)).length,
    [coreLines, heardLineIds]
  );

  const lastLineEnd =
    lesson.transcript.length > 0
      ? lesson.transcript[lesson.transcript.length - 1].end
      : 1;
  const effectiveTotalSec = Math.max(player.duration || 0, lastLineEnd, 1);
  const videoProgressPercent = Math.min(
    100,
    Math.round((maxWatchedSec / effectiveTotalSec) * 100)
  );

  const listeningCriteriaMet =
    (coreLines.length > 0 && heardCoreCount >= coreLines.length) ||
    videoProgressPercent >= 85;

  // Step 2 unlocks once Session 1 is certified (either on this device or via cross-device continuation)
  const session1Done = Boolean(session1CertifiedAt) || session1CrossDevice;
  const step2Unlocked = session1Done;
  const step3Unlocked = session1Done && quizSubmitted;

  // 1교시 인증 제출 (1단계 집중 듣기)
  const handleCertifySession1 = async () => {
    if (!studentName.trim() || !listeningCriteriaMet) return;
    setSubmittingStage('session1');

    const nowIso = new Date().toISOString();
    const payload: HomeworkSubmissionPayload = {
      submittedAt: nowIso,
      certificationStage: 'session1_listening',
      sessionLabel: '1교시 · 1단계 집중 듣기 인증',
      classCode: classCode.trim() || 'M2',
      studentName: studentName.trim(),
      lessonTitle: lesson.title,
      youtubeId: lesson.youtubeId,
      listeningCompleted: true,
      heardCoreCount,
      totalCoreCount: coreLines.length,
      videoProgressPercent,
      session1CertifiedAt: nowIso,
      quizScore: null,
      quizTotal: homeworkQuizzes.length,
      quizAccuracyPercent: null,
      wrongQuizDetails: '-',
      recordedCount: null,
      totalRecordTargets: coreLines.length,
      avgSpeechMatchPercent: null,
      studentNote: '1교시 집중 듣기 인증 완료',
    };

    const result = await submitHomeworkToGoogleSheet(
      lesson.homeworkConfig?.googleSheetWebhookUrl,
      payload
    );

    setSession1CertifiedAt(nowIso);
    setSession1CrossDevice(false);
    setLatestReceipt({ result, payload });
    setSubmittingStage(null);
  };

  // 2교시 인증 제출 (2단계 퀴즈 + 3단계 목소리 녹음)
  const handleCertifySession2 = async () => {
    if (!studentName.trim()) return;
    setSubmittingStage('session2');

    const nowIso = new Date().toISOString();
    const quizScore = homeworkQuizzes.reduce(
      (acc, q) => acc + (quizAnswers[q.id] === q.answerIndex ? 1 : 0),
      0
    );
    const quizTotal = homeworkQuizzes.length;
    const quizAccuracyPercent =
      quizTotal > 0 ? Math.round((quizScore / quizTotal) * 100) : 0;

    const wrongDetails = homeworkQuizzes
      .map((q, idx) =>
        quizAnswers[q.id] !== q.answerIndex ? `Q${idx + 1}` : null
      )
      .filter(Boolean)
      .join(', ');

    const recordedList = coreLines
      .map((l) => recordings[l.id])
      .filter(Boolean) as LineRecording[];
    const matchValues = recordedList
      .map((r) => r.matchPercent)
      .filter((v): v is number => typeof v === 'number');
    const avgSpeechMatchPercent =
      matchValues.length > 0
        ? Math.round(
            matchValues.reduce((a, b) => a + b, 0) / matchValues.length
          )
        : null;

    const noteParts: string[] = [];
    if (session1CrossDevice) {
      noteParts.push('[1교시 타 기기 인증 후 2교시 이어하기]');
    } else if (session1CertifiedAt) {
      noteParts.push(`[1교시 인증: ${formatKoreanTimestamp(session1CertifiedAt)}]`);
    }
    if (studentNote.trim()) {
      noteParts.push(studentNote.trim());
    }

    const payload: HomeworkSubmissionPayload = {
      submittedAt: nowIso,
      certificationStage: 'session2_quiz_recording',
      sessionLabel: '2교시 · 2·3단계 퀴즈·녹음 인증',
      classCode: classCode.trim() || 'M2',
      studentName: studentName.trim(),
      lessonTitle: lesson.title,
      youtubeId: lesson.youtubeId,
      listeningCompleted: true,
      heardCoreCount,
      totalCoreCount: coreLines.length,
      videoProgressPercent,
      session1CertifiedAt: session1CertifiedAt ?? undefined,
      quizScore,
      quizTotal,
      quizAccuracyPercent,
      wrongQuizDetails: wrongDetails || '없음',
      recordedCount: recordedList.length,
      totalRecordTargets: coreLines.length,
      avgSpeechMatchPercent,
      studentNote: noteParts.join(' '),
    };

    const result = await submitHomeworkToGoogleSheet(
      lesson.homeworkConfig?.googleSheetWebhookUrl,
      payload
    );

    setSession2CertifiedAt(nowIso);
    setLatestReceipt({ result, payload });
    setSubmittingStage(null);
  };

  const handleResetProgress = () => {
    try {
      localStorage.removeItem(getProgressKey(lesson.youtubeId));
    } catch {
      // Ignore
    }
    setStudentName('');
    setHeardLineIds(new Set());
    setMaxWatchedSec(0);
    setSession1CertifiedAt(null);
    setSession1CrossDevice(false);
    setSession2CertifiedAt(null);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setRecordings({});
    setLatestReceipt(null);
    setStep(1);
  };

  const handleCopySummary = async () => {
    if (!latestReceipt) return;
    const { payload } = latestReceipt;
    const isS1 = payload.certificationStage === 'session1_listening';
    const text = isS1
      ? `[유튜브 리스닝 1교시 인증]
- 이름: ${payload.studentName} (${payload.classCode})
- 수업: ${payload.lessonTitle}
- 인증 구분: ${payload.sessionLabel}
- 1단계 집중 듣기: 핵심 문장 ${payload.heardCoreCount}/${payload.totalCoreCount} · 시청률 ${payload.videoProgressPercent}%`
      : `[유튜브 리스닝 2교시 인증]
- 이름: ${payload.studentName} (${payload.classCode})
- 수업: ${payload.lessonTitle}
- 인증 구분: ${payload.sessionLabel}
- 2단계 핵심 문법 퀴즈: ${payload.quizScore}/${payload.quizTotal} (${payload.quizAccuracyPercent}%) · 오답: ${payload.wrongQuizDetails}
- 3단계 목소리 녹음: ${payload.recordedCount}/${payload.totalRecordTargets}문장 완료${
          payload.avgSpeechMatchPercent !== null
            ? ` (발음 일치도 ${payload.avgSpeechMatchPercent}%)`
            : ''
        }`;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      // Ignore
    }
  };

  const STEPS: Array<{
    id: HomeworkStep;
    sessionTag: string;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    unlocked: boolean;
    done: boolean;
  }> = [
    {
      id: 1,
      sessionTag: '1교시 인증',
      title: '1단계 · 집중 듣기',
      subtitle: session1CertifiedAt
        ? `인증 완료 (${formatKoreanTimestamp(session1CertifiedAt)})`
        : session1CrossDevice
        ? '타 기기 1교시 완료 확인'
        : '청취 후 1교시 인증 제출',
      icon: <Headphones className="w-4 h-4 md:w-5 md:h-5" />,
      unlocked: true,
      done: session1Done,
    },
    {
      id: 2,
      sessionTag: '2교시 인증',
      title: '2단계 · 핵심 문법 퀴즈',
      subtitle: `${homeworkQuizzes.length}문항 자동 추출`,
      icon: <ListChecks className="w-4 h-4 md:w-5 md:h-5" />,
      unlocked: step2Unlocked,
      done: quizSubmitted,
    },
    {
      id: 3,
      sessionTag: '2교시 인증',
      title: '3단계 · 목소리 녹음',
      subtitle: session2CertifiedAt
        ? `인증 완료 (${formatKoreanTimestamp(session2CertifiedAt)})`
        : `핵심 ${coreLines.length}문장 녹음 후 제출`,
      icon: <Mic className="w-4 h-4 md:w-5 md:h-5" />,
      unlocked: step3Unlocked,
      done: Boolean(session2CertifiedAt),
    },
  ];

  return (
    <div
      ref={playerTopRef}
      className="max-w-[1520px] mx-auto px-4 md:px-8 py-6 space-y-6"
    >
      {/* Top Student Profile + 2-Session Certification Status Bar */}
      <section className="rounded-3xl bg-slate-900/95 border border-slate-800 p-5 md:p-6 shadow-xl space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-400/40 text-violet-200 text-xs font-extrabold">
                2회차 분할 인증 과제 (1교시 · 2교시)
              </span>
              {lesson.homeworkConfig?.dueDate && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold">
                  <Calendar className="w-3.5 h-3.5" />
                  마감일: {lesson.homeworkConfig.dueDate}
                </span>
              )}
              {lesson.homeworkConfig?.googleSheetWebhookUrl ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
                  ● 구글 시트 단계별 기록 연결됨
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-800 text-slate-400 text-xs font-semibold">
                  로컬 기기 인증 기록 모드
                </span>
              )}
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              {lesson.title}
            </h1>
          </div>

          {/* Student Name & Class Code & Reset */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2">
              <User className="w-4 h-4 text-sky-400 shrink-0" />
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="학생 이름 (필수)"
                className="bg-transparent text-sm font-bold text-white placeholder:text-slate-500 outline-none w-32 md:w-36"
              />
            </div>
            <input
              type="text"
              value={classCode}
              onChange={(e) => setClassCode(e.target.value)}
              placeholder="반 코드"
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm font-mono font-bold text-sky-300 placeholder:text-slate-500 outline-none w-28 md:w-36"
            />
            {(session1Done || session2CertifiedAt || heardLineIds.size > 0) && (
              <button
                type="button"
                onClick={handleResetProgress}
                title="다른 학생이 사용할 때 이 기기의 진행 기록 초기화"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-rose-300 text-xs font-semibold transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>초기화</span>
              </button>
            )}
          </div>
        </div>

        {/* Primary Student View Switcher: 중요 단어 학습·퀴즈 vs 1·2교시 과제 미션 */}
        <div className="grid grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-slate-950 border border-slate-800">
          <button
            type="button"
            onClick={() => {
              player.pause();
              setHomeworkView('vocab');
            }}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-extrabold text-sm md:text-base transition ${
              homeworkView === 'vocab'
                ? 'bg-emerald-500 text-slate-950 shadow-lg'
                : 'text-slate-300 hover:text-white hover:bg-slate-900'
            }`}
          >
            <BookOpen className="w-5 h-5 shrink-0" />
            <span>중요 단어 학습 · 퀴즈 ({lesson.vocabulary.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setHomeworkView('mission')}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-extrabold text-sm md:text-base transition ${
              homeworkView === 'mission'
                ? 'bg-violet-500 text-white shadow-lg'
                : 'text-slate-300 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Headphones className="w-5 h-5 shrink-0" />
            <span>1·2교시 과제 미션 (듣기·퀴즈·녹음)</span>
          </button>
        </div>

        {/* 2-Session Certification Badges (1교시 / 2교시) */}
        {homeworkView === 'mission' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div
            className={`rounded-2xl px-4 py-3 border flex items-center justify-between gap-3 ${
              session1Done
                ? 'bg-sky-500/15 border-sky-400/45 text-sky-100'
                : 'bg-slate-950/80 border-slate-800 text-slate-400'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Award
                className={`w-5 h-5 shrink-0 ${
                  session1Done ? 'text-sky-400' : 'text-slate-600'
                }`}
              />
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wide text-sky-300">
                  1교시 인증 (1단계 집중 듣기)
                </div>
                <div className="text-xs text-slate-300">
                  {session1CertifiedAt
                    ? `인증 완료 · ${formatKoreanTimestamp(session1CertifiedAt)}`
                    : session1CrossDevice
                    ? '다른 기기에서 1교시 인증 완료로 표시됨'
                    : '아직 인증 전 · 1단계 듣기 완료 후 인증 제출'}
                </div>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-extrabold shrink-0 ${
                session1Done
                  ? 'bg-sky-400 text-slate-950'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {session1Done ? '인증 완료' : '미인증'}
            </span>
          </div>

          <div
            className={`rounded-2xl px-4 py-3 border flex items-center justify-between gap-3 ${
              session2CertifiedAt
                ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-100'
                : 'bg-slate-950/80 border-slate-800 text-slate-400'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Award
                className={`w-5 h-5 shrink-0 ${
                  session2CertifiedAt ? 'text-emerald-400' : 'text-slate-600'
                }`}
              />
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wide text-emerald-300">
                  2교시 인증 (2·3단계 퀴즈·녹음)
                </div>
                <div className="text-xs text-slate-300">
                  {session2CertifiedAt
                    ? `인증 완료 · ${formatKoreanTimestamp(session2CertifiedAt)}`
                    : '아직 인증 전 · 2단계 퀴즈 & 3단계 녹음 후 인증 제출'}
                </div>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-extrabold shrink-0 ${
                session2CertifiedAt
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {session2CertifiedAt ? '인증 완료' : '미인증'}
            </span>
          </div>
        </div>

        {/* 3-Step Mission Stepper */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {STEPS.map((item) => {
            const active = step === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.unlocked}
                onClick={() => item.unlocked && setStep(item.id)}
                className={`flex items-center justify-between gap-3 p-4 rounded-2xl border-2 text-left transition ${
                  active
                    ? 'bg-sky-500/15 border-sky-400 text-white shadow-glow'
                    : item.done
                    ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-100 hover:bg-emerald-500/15'
                    : item.unlocked
                    ? 'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-600'
                    : 'bg-slate-950/60 border-slate-800/70 text-slate-500 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-sky-400 text-slate-950'
                        : item.done
                        ? 'bg-emerald-400 text-slate-950'
                        : item.unlocked
                        ? 'bg-slate-800 text-slate-200'
                        : 'bg-slate-900 text-slate-600'
                    }`}
                  >
                    {item.unlocked ? item.icon : <Lock className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                          item.id === 1
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-violet-500/20 text-violet-300'
                        }`}
                      >
                        {item.sessionTag}
                      </span>
                    </div>
                    <div className="font-extrabold text-sm md:text-base truncate">
                      {item.title}
                    </div>
                    <div className="text-xs opacity-80 truncate">
                      {item.unlocked
                        ? item.subtitle
                        : '1교시 인증 완료 후 열립니다'}
                    </div>
                  </div>
                </div>

                {item.done && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
          </>
        )}
      </section>

      {/* ==================== VOCABULARY VIEW INSIDE HOMEWORK ==================== */}
      {homeworkView === 'vocab' && (
        <VocabMode
          lesson={lesson}
          studentName={studentName}
          onChangeStudentName={setStudentName}
          onGoToHomework={() => setHomeworkView('mission')}
          embedded
        />
      )}

      {/* ==================== MISSION VIEW (1·2교시) ==================== */}
      {homeworkView === 'mission' && (
        <>
          {/* Latest Certification Receipt Banner (Session 1 or Session 2) */}
      {latestReceipt && (
        <section
          className={`rounded-3xl border-2 p-5 md:p-6 space-y-4 shadow-2xl ${
            latestReceipt.payload.certificationStage === 'session1_listening'
              ? 'bg-sky-500/10 border-sky-400/50'
              : 'bg-emerald-500/10 border-emerald-400/50'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-2xl text-slate-950 flex items-center justify-center shrink-0 ${
                  latestReceipt.payload.certificationStage ===
                  'session1_listening'
                    ? 'bg-sky-400'
                    : 'bg-emerald-400'
                }`}
              >
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-lg md:text-2xl font-extrabold text-white">
                  {latestReceipt.payload.studentName} 학생 ·{' '}
                  {latestReceipt.payload.sessionLabel} 완료!
                </h2>
                <p className="text-xs md:text-sm text-slate-200">
                  {latestReceipt.result.message}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs md:text-sm transition"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>인증 요약 복사됨!</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="w-4 h-4 text-sky-400" />
                    <span>인증 요약 복사</span>
                  </>
                )}
              </button>

              {latestReceipt.payload.certificationStage ===
                'session1_listening' &&
                step === 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      player.pause();
                      setStep(2);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-extrabold text-xs md:text-sm transition"
                  >
                    <span>2교시(2단계 퀴즈) 바로 시작</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
            </div>
          </div>

          {latestReceipt.payload.certificationStage ===
            'session2_quiz_recording' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5">
                <div className="text-xs text-slate-400 font-bold mb-1">
                  1교시 집중 듣기
                </div>
                <div className="text-base font-extrabold text-sky-300">
                  인증 완료
                </div>
              </div>
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5">
                <div className="text-xs text-slate-400 font-bold mb-1">
                  2단계 핵심 문법 퀴즈
                </div>
                <div className="text-base font-extrabold text-violet-300">
                  {latestReceipt.payload.quizScore} /{' '}
                  {latestReceipt.payload.quizTotal} (
                  {latestReceipt.payload.quizAccuracyPercent}%)
                </div>
              </div>
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5">
                <div className="text-xs text-slate-400 font-bold mb-1">
                  3단계 목소리 녹음
                </div>
                <div className="text-base font-extrabold text-amber-300">
                  {latestReceipt.payload.recordedCount} /{' '}
                  {latestReceipt.payload.totalRecordTargets}문장 완료
                  {latestReceipt.payload.avgSpeechMatchPercent !== null &&
                    ` (${latestReceipt.payload.avgSpeechMatchPercent}%)`}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Persistent YouTube Player Stage */}
      <div
        className={
          step === 1
            ? 'grid grid-cols-1 xl:grid-cols-12 gap-6 items-start'
            : 'space-y-6'
        }
      >
        <div
          className={
            step === 1
              ? 'xl:col-span-6 xl:sticky xl:top-24 space-y-3.5'
              : 'max-w-3xl mx-auto w-full space-y-3'
          }
        >
          {step === 1 && (
            <CurrentLineBanner
              line={activeLine}
              subtitleStage={subtitleStage}
              isPlaying={player.isPlaying}
              playbackMode={playbackMode}
              onToggleLoopLine={() => {
                if (playbackMode === 'continuous') {
                  if (activeLine) setSelectedLineId(activeLine.id);
                  setPlaybackMode('loop-line');
                } else {
                  setPlaybackMode('continuous');
                }
              }}
              onReplayLine={() => {
                const target = activeLine ?? selectedLine;
                if (target) {
                  setSelectedLineId(target.id);
                  player.seekTo(target.start, true);
                }
              }}
            />
          )}

          <YouTubeStage
            containerRef={player.containerRef}
            videoId={lesson.youtubeId}
            isReady={player.isReady}
            isPlaying={player.isPlaying}
            currentTime={player.currentTime}
            duration={player.duration}
            loopRange={
              selectedLine
                ? { start: selectedLine.start, end: selectedLine.end }
                : null
            }
            loopEnabled={playbackMode === 'loop-line'}
            loopCount={player.loopCount}
            muted={false}
            playerError={player.playerError}
            onSeek={player.seekTo}
            compact={step !== 1}
          />

          {/* Compact Student Player Controls */}
          <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={player.togglePlay}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm transition"
              >
                {player.isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    <span>일시정지</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>재생</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = activeLine ?? selectedLine;
                  if (target) player.seekTo(target.start, true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs md:text-sm border border-slate-700 transition"
              >
                <RotateCcw className="w-4 h-4 text-sky-400" />
                <span>이 문장 다시</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setPlaybackMode('continuous')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                    playbackMode === 'continuous'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ListVideo className="w-3.5 h-3.5" />
                  연속
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeLine) setSelectedLineId(activeLine.id);
                    setPlaybackMode('loop-line');
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                    playbackMode === 'loop-line'
                      ? 'bg-cyan-400 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  반복
                </button>
              </div>

              <div className="inline-flex items-center rounded-xl bg-slate-950 p-1 border border-slate-800">
                <Gauge className="w-3.5 h-3.5 text-slate-400 mx-1.5 hidden sm:block" />
                {([0.75, 1] as PlaybackSpeed[]).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setPlaybackSpeed(sp)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                      playbackSpeed === sp
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {sp === 1 ? '1.0x' : '0.75x'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Step 1: 1교시 Certification Progress & Submit Card */}
          {step === 1 && (
            <div
              className={`rounded-2xl p-4 md:p-5 border-2 space-y-3.5 transition ${
                session1Done
                  ? 'bg-sky-500/10 border-sky-400/50'
                  : listeningCriteriaMet
                  ? 'bg-emerald-500/10 border-emerald-400/50'
                  : 'bg-slate-900/95 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Sparkles
                    className={`w-4 h-4 ${
                      session1Done || listeningCriteriaMet
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }`}
                  />
                  {session1Done
                    ? '1교시 집중 듣기 인증 완료! 다음 2교시(2·3단계)로 진행하세요'
                    : listeningCriteriaMet
                    ? '청취 달성! 아래 버튼을 눌러 [1교시 인증]을 기록하세요'
                    : '1교시 인증 조건 (둘 중 하나 달성)'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-3 space-y-1.5">
                  <div className="flex justify-between font-bold">
                    <span className="text-amber-300">★ 필수 핵심 문장 청취</span>
                    <span className="font-mono text-white">
                      {heardCoreCount} / {coreLines.length}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-amber-400 transition-all"
                      style={{
                        width: `${
                          coreLines.length > 0
                            ? Math.round(
                                (heardCoreCount / coreLines.length) * 100
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-3 space-y-1.5">
                  <div className="flex justify-between font-bold">
                    <span className="text-sky-300">전체 영상 시청률 (목표 85%)</span>
                    <span className="font-mono text-white">
                      {videoProgressPercent}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-sky-400 transition-all"
                      style={{ width: `${videoProgressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* 1교시 Certification Submit Button */}
              {!session1Done ? (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={
                      !listeningCriteriaMet ||
                      !studentName.trim() ||
                      submittingStage === 'session1'
                    }
                    onClick={handleCertifySession1}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-extrabold text-sm md:text-base transition shadow-lg"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {submittingStage === 'session1'
                        ? '1교시 인증 전송 중...'
                        : !listeningCriteriaMet
                        ? '청취 조건 달성 후 1교시 인증 가능'
                        : !studentName.trim()
                        ? '상단에 학생 이름을 입력해 주세요'
                        : '1교시 · 1단계 집중 듣기 인증 제출하기'}
                    </span>
                  </button>

                  {/* Cross-device Session 2 continuation helper */}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (!studentName.trim()) {
                          window.alert(
                            '먼저 상단에 학생 이름을 입력한 뒤 눌러주세요.'
                          );
                          return;
                        }
                        setSession1CrossDevice(true);
                        player.pause();
                        setStep(2);
                      }}
                      className="text-xs text-slate-400 hover:text-sky-300 underline underline-offset-2 transition"
                    >
                      다른 기기에서 이미 1교시 인증을 마쳤어요 → 2교시 바로 이어하기
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      player.pause();
                      setStep(2);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-extrabold text-sm md:text-base transition shadow-lg"
                  >
                    <span>2교시 · 2단계 핵심 문법 퀴즈로 이동</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                  {listeningCriteriaMet && studentName.trim() && (
                    <button
                      type="button"
                      disabled={submittingStage === 'session1'}
                      onClick={handleCertifySession1}
                      className="px-4 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold text-xs border border-slate-700 transition"
                    >
                      1교시 재인증
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step 1 Right Column: Shared Blurred Synchronized Full Transcript */}
        {step === 1 && (
          <div className="xl:col-span-6">
            <InteractiveTranscriptList
              lines={lesson.transcript}
              activeLineId={activeLine?.id ?? null}
              isPlaying={player.isPlaying}
              subtitleStage={subtitleStage}
              playbackMode={playbackMode}
              onChangeStage={setSubtitleStage}
              onSelectLine={handleSelectLine}
              largeScreen={false}
              heardLineIds={heardLineIds}
              homeworkListeningMode
            />
          </div>
        )}
      </div>

      {/* Step 2: 2교시 Core Grammar Quizzes */}
      {step === 2 && (
        <HomeworkQuizStep
          quizzes={homeworkQuizzes}
          coreLines={coreLines}
          answers={quizAnswers}
          submitted={quizSubmitted}
          onSelectAnswer={(qId, optIdx) =>
            setQuizAnswers((prev) => ({ ...prev, [qId]: optIdx }))
          }
          onSubmitQuiz={() => setQuizSubmitted(true)}
          onRetryQuiz={() => {
            setQuizAnswers({});
            setQuizSubmitted(false);
          }}
          onListenLine={handleListenLineFromStep}
          onGoToRecording={() => {
            player.pause();
            setStep(3);
          }}
        />
      )}

      {/* Step 3: 2교시 Core Grammar Voice Recording & Session 2 Certification */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex flex-wrap items-center gap-3">
            <label className="text-xs font-bold text-slate-400 shrink-0">
              선생님께 남길 한마디 (선택):
            </label>
            <input
              type="text"
              value={studentNote}
              onChange={(e) => setStudentNote(e.target.value)}
              placeholder="예: 연음 부분이 처음엔 어려웠는데 3번 따라 읽으니 잘 들려요!"
              className="flex-1 min-w-[200px] rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>

          <HomeworkRecordingStep
            coreLines={coreLines}
            recordings={recordings}
            onSaveRecording={(rec) =>
              setRecordings((prev) => ({ ...prev, [rec.lineId]: rec }))
            }
            onListenNative={(line) => handleListenLineFromStep(line.id)}
            onFinalSubmit={handleCertifySession2}
            submitting={submittingStage === 'session2'}
            studentName={studentName}
          />
        </div>
      )}
        </>
      )}
    </div>
  );
};
