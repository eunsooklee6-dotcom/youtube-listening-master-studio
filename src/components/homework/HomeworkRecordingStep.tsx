import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Mic,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import type { TranscriptLine } from '../../types/lesson';

export interface LineRecording {
  lineId: string;
  audioUrl: string;
  durationSec: number;
  recognizedText?: string;
  matchPercent?: number;
}

interface HomeworkRecordingStepProps {
  coreLines: TranscriptLine[];
  recordings: Record<string, LineRecording>;
  onSaveRecording: (rec: LineRecording) => void;
  onListenNative: (line: TranscriptLine) => void;
  onFinalSubmit: () => void;
  submitting: boolean;
  studentName: string;
}

interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
  isFinal: boolean;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResult>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function computeWordMatchPercent(target: string, spoken: string): number {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  const targetWords = clean(target);
  const spokenSet = new Set(clean(spoken));
  if (targetWords.length === 0) return 0;
  let hits = 0;
  for (const w of targetWords) {
    if (spokenSet.has(w)) hits += 1;
  }
  return Math.min(100, Math.round((hits / targetWords.length) * 100));
}

export const HomeworkRecordingStep: React.FC<HomeworkRecordingStepProps> = ({
  coreLines,
  recordings,
  onSaveRecording,
  onListenNative,
  onFinalSubmit,
  submitting,
  studentName,
}) => {
  const [recordingLineId, setRecordingLineId] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recognizedBufferRef = useRef<string>('');

  const stopResources = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopResources();
    };
  }, []);

  const startRecording = async (line: TranscriptLine) => {
    setMicError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError(
        '현재 브라우저는 마이크 녹음을 지원하지 않습니다. Chrome 또는 Safari에서 열어주세요.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      recognizedBufferRef.current = '';

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        const audioUrl = URL.createObjectURL(blob);
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - startedAtRef.current) / 1000)
        );
        const recognizedText = recognizedBufferRef.current.trim();
        const matchPercent = recognizedText
          ? computeWordMatchPercent(line.english, recognizedText)
          : undefined;

        onSaveRecording({
          lineId: line.id,
          audioUrl,
          durationSec,
          recognizedText: recognizedText || undefined,
          matchPercent,
        });
        stopResources();
        setRecordingLineId(null);
        setElapsedSec(0);
      };

      // Optional parallel Web Speech API recognition for instant pronunciation match feedback
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.lang = 'en-US';
          rec.continuous = true;
          rec.interimResults = true;
          rec.onresult = (event) => {
            const parts: string[] = [];
            for (let i = 0; i < event.results.length; i += 1) {
              const t = event.results[i]?.[0]?.transcript;
              if (t) parts.push(t);
            }
            recognizedBufferRef.current = parts.join(' ');
          };
          rec.onerror = () => {
            // Silently fallback to pure MediaRecorder audio
          };
          rec.start();
          recognitionRef.current = rec;
        } catch {
          // SpeechRecognition optional
        }
      }

      startedAtRef.current = Date.now();
      setRecordingLineId(line.id);
      setElapsedSec(0);
      timerRef.current = window.setInterval(() => {
        setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }, 250);

      recorder.start();
    } catch {
      setMicError(
        '마이크 권한이 거부되었거나 마이크를 찾을 수 없습니다. 브라우저 주소창 왼쪽의 마이크 권한을 허용해 주세요.'
      );
      stopResources();
      setRecordingLineId(null);
    }
  };

  const stopRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      stopResources();
      setRecordingLineId(null);
    }
  };

  const recordedCount = coreLines.filter((l) => Boolean(recordings[l.id])).length;
  const allRecorded = coreLines.length > 0 && recordedCount === coreLines.length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-slate-900/95 border border-amber-400/35 p-5 md:p-6 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-200 text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5" />
            과제 3단계 · 핵심 문법 문장 목소리 녹음 ({coreLines.length}문장)
          </span>
          <h2 className="text-xl md:text-2xl font-extrabold text-white">
            원어민처럼 핵심 문법 문장을 소리 내어 녹음해 보세요
          </h2>
          <p className="text-xs md:text-sm text-slate-400">
            전체 대본 중 핵심 문법 태그가 붙은 {coreLines.length}문장만 추려 녹음합니다. 원어민 발음을 먼저 듣고 따라 말하며 녹음하세요.
          </p>
        </div>

        <div className="px-4 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-center">
          <div className="text-xs text-slate-400 font-bold">녹음 완료</div>
          <div className="text-xl md:text-2xl font-extrabold text-amber-300 font-mono">
            {recordedCount} / {coreLines.length}
          </div>
        </div>
      </div>

      {micError && (
        <div className="rounded-2xl bg-rose-500/15 border border-rose-400/40 px-4 py-3.5 flex items-center gap-3 text-sm font-bold text-rose-200">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{micError}</span>
        </div>
      )}

      {/* Core Grammar Recording Cards */}
      <div className="space-y-4">
        {coreLines.map((line, idx) => {
          const rec = recordings[line.id];
          const isThisRecording = recordingLineId === line.id;
          const isAnotherRecording =
            recordingLineId !== null && recordingLineId !== line.id;

          return (
            <article
              key={line.id}
              className={`rounded-3xl bg-slate-900/95 border-2 p-5 md:p-6 space-y-4 transition ${
                isThisRecording
                  ? 'border-rose-400 shadow-lg'
                  : rec
                  ? 'border-emerald-400/50'
                  : 'border-slate-800'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-extrabold text-xs">
                    녹음 {idx + 1} / {coreLines.length}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-sky-300 font-bold text-xs">
                    {line.speaker}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-200 font-bold text-xs">
                    ★ {line.grammarTag || '핵심 문법'}
                  </span>
                  {rec && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-extrabold text-xs">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      녹음 완료 ({rec.durationSec}초)
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onListenNative(line)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 font-bold text-xs md:text-sm border border-sky-400/30 transition"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>원어민 들어보기</span>
                </button>
              </div>

              {/* Sentence & Korean & Linking hints */}
              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 md:p-5 space-y-2.5">
                <p className="text-xl md:text-2xl font-extrabold text-white leading-snug">
                  {line.english}
                </p>
                {line.korean && (
                  <p className="text-sm md:text-base text-slate-400">
                    {line.korean}
                  </p>
                )}
                {line.linkingPoints && line.linkingPoints.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {line.linkingPoints.map((lp, lIdx) => (
                      <span
                        key={lIdx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-400/25 text-xs text-amber-200"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                        <span>{lp.written}</span>
                        <span>→</span>
                        <strong className="text-amber-300">{lp.spoken}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Mic Controls + Audio Playback */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  {isThisRecording ? (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-sm md:text-base transition shadow-lg animate-pulse"
                    >
                      <Square className="w-4 h-4 fill-current" />
                      <span>녹음 중지 ({elapsedSec}초)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isAnotherRecording}
                      onClick={() => startRecording(line)}
                      className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl font-extrabold text-sm md:text-base transition shadow ${
                        rec
                          ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
                          : 'bg-rose-500 hover:bg-rose-400 text-white'
                      } disabled:opacity-40`}
                    >
                      {rec ? (
                        <>
                          <RotateCcw className="w-4 h-4" />
                          <span>다시 녹음</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-4 h-4" />
                          <span>내 목소리 녹음 시작</span>
                        </>
                      )}
                    </button>
                  )}

                  {rec && !isThisRecording && (
                    <a
                      href={rec.audioUrl}
                      download={`recording_${idx + 1}_${line.id}.webm`}
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-slate-700 transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>파일 저장</span>
                    </a>
                  )}
                </div>

                {rec && !isThisRecording && (
                  <div className="flex flex-wrap items-center gap-3 flex-1 justify-end">
                    <audio
                      controls
                      src={rec.audioUrl}
                      className="h-10 max-w-xs w-full"
                    />
                    {rec.matchPercent !== undefined && (
                      <span
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                          rec.matchPercent >= 70
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                            : 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                        }`}
                      >
                        발음 일치도 {rec.matchPercent}%
                      </span>
                    )}
                  </div>
                )}
              </div>

              {rec?.recognizedText && (
                <div className="text-xs text-slate-400 bg-slate-950/70 rounded-xl px-3.5 py-2 border border-slate-800">
                  인식된 영어 발음:{' '}
                  <span className="text-slate-200 font-medium">
                    “{rec.recognizedText}”
                  </span>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Final Submission Footer */}
      <div className="rounded-3xl bg-slate-900/95 border border-emerald-500/30 p-5 md:p-6 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <div className="text-base md:text-lg font-extrabold text-white">
            {allRecorded
              ? '🎉 2교시 핵심 문법 문장 녹음이 모두 완료되었습니다!'
              : `2교시 핵심 문장 녹음 진행 중 (${recordedCount} / ${coreLines.length})`}
          </div>
          <p className="text-xs md:text-sm text-slate-400">
            {!studentName.trim()
              ? '상단에 학생 이름을 먼저 입력한 뒤 2교시 인증을 제출해 주세요.'
              : allRecorded
              ? '아래 버튼을 누르면 2교시(2·3단계 퀴즈·녹음) 인증 기록이 선생님 구글 시트로 전송됩니다.'
              : '모든 핵심 문장을 녹음하면 2교시 인증 제출 버튼이 활성화됩니다.'}
          </p>
        </div>

        <button
          type="button"
          disabled={!allRecorded || !studentName.trim() || submitting}
          onClick={onFinalSubmit}
          className="inline-flex items-center gap-2 px-7 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-extrabold text-base md:text-lg transition shadow-xl"
        >
          <Send className="w-5 h-5" />
          <span>
            {submitting
              ? '2교시 인증 전송 중...'
              : '2교시 · 2·3단계 인증 제출하기'}
          </span>
        </button>
      </div>
    </div>
  );
};
