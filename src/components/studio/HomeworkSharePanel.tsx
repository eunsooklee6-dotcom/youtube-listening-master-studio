import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Code2,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  Send,
  Share2,
} from 'lucide-react';
import type { HomeworkPhase2Config, LessonData } from '../../types/lesson';
import { buildHomeworkShareLink } from '../../utils/shareLink';
import {
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  submitHomeworkToGoogleSheet,
} from '../../utils/googleSheets';

interface HomeworkSharePanelProps {
  lesson: LessonData;
  onChangeHomeworkConfig: (config: HomeworkPhase2Config) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.focus();
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export const HomeworkSharePanel: React.FC<HomeworkSharePanelProps> = ({
  lesson,
  onChangeHomeworkConfig,
  onNotify,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [showScriptCode, setShowScriptCode] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);

  const config: HomeworkPhase2Config = lesson.homeworkConfig ?? {
    enabled: true,
    googleSheetWebhookUrl: '',
    classCode: '',
    dueDate: '',
  };

  const updateField = (patch: Partial<HomeworkPhase2Config>) => {
    onChangeHomeworkConfig({
      ...config,
      enabled: true,
      ...patch,
    });
  };

  const shareInfo = useMemo(() => buildHomeworkShareLink(lesson), [lesson]);

  const compressionRatio =
    shareInfo.rawJsonBytes > 0
      ? Math.max(
          0,
          Math.round(
            (1 - shareInfo.compressedBytes / shareInfo.rawJsonBytes) * 100
          )
        )
      : 0;

  const coreCount = lesson.transcript.filter((l) => l.isCoreGrammar).length;

  const handleCopyShareLink = async () => {
    const ok = await copyToClipboard(shareInfo.url);
    if (ok) {
      setCopiedLink(true);
      onNotify(
        'success',
        shareInfo.strategy === 'preset-id'
          ? '초단축 프리셋 ID 학생 과제 링크가 복사되었습니다!'
          : '데이터 압축 최적화 학생 과제 링크가 복사되었습니다!'
      );
      window.setTimeout(() => setCopiedLink(false), 2400);
    } else {
      onNotify('error', '링크 복사에 실패했습니다. 아래 입력칸에서 직접 복사해 주세요.');
    }
  };

  const handleCopyAppsScript = async () => {
    const ok = await copyToClipboard(GOOGLE_APPS_SCRIPT_TEMPLATE);
    if (ok) {
      setCopiedScript(true);
      onNotify(
        'success',
        '구글 시트 Apps Script 코드가 복사되었습니다. 시트의 [확장 프로그램 > Apps Script]에 붙여넣어 배포하세요.'
      );
      window.setTimeout(() => setCopiedScript(false), 2400);
    } else {
      onNotify('error', '스크립트 복사에 실패했습니다.');
    }
  };

  const handleTestWebhook = async () => {
    const url = config.googleSheetWebhookUrl?.trim();
    if (!url) {
      onNotify('error', '먼저 구글 Apps Script 웹 앱 URL을 입력해 주세요.');
      return;
    }
    setTestingWebhook(true);
    const res = await submitHomeworkToGoogleSheet(url, {
      submittedAt: new Date().toISOString(),
      certificationStage: 'session1_listening',
      sessionLabel: '1교시 · 1단계 집중 듣기 인증 (테스트)',
      classCode: config.classCode?.trim() || 'TEST-CLASS',
      studentName: '[연동 테스트] 홍길동',
      lessonTitle: lesson.title,
      youtubeId: lesson.youtubeId,
      listeningCompleted: true,
      heardCoreCount: coreCount,
      totalCoreCount: coreCount,
      videoProgressPercent: 100,
      quizScore: null,
      quizTotal: lesson.quizzes.length,
      quizAccuracyPercent: null,
      wrongQuizDetails: '-',
      recordedCount: null,
      totalRecordTargets: coreCount,
      avgSpeechMatchPercent: null,
      studentNote: '선생님 스튜디오 1교시/2교시 인증 연동 테스트입니다.',
    });
    setTestingWebhook(false);
    onNotify(res.ok ? 'success' : 'error', res.message);
  };

  return (
    <section className="rounded-3xl bg-slate-900/95 border border-violet-500/35 p-5 md:p-6 space-y-6 shadow-xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-violet-500/20 border border-violet-400/40 flex items-center justify-center">
            <Share2 className="w-5 h-5 text-violet-300" />
          </div>
          <div>
            <h2 className="text-lg md:text-xl font-extrabold text-white">
              학생 과제 링크 배포 & 구글 시트 연동 (Phase 2)
            </h2>
            <p className="text-xs md:text-sm text-slate-400">
              1교시(1단계 집중 듣기)와 2교시(2·3단계 핵심 문법{' '}
              <strong className="text-amber-300">{coreCount}문장</strong> 퀴즈·녹음)가 구글 시트에 각각 단계별 인증 행으로 기록됩니다.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Left: Google Sheets Webhook Setup */}
        <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 md:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-extrabold text-emerald-300">
              <FileSpreadsheet className="w-4 h-4" />
              1. 구글 시트 자동 채점 연동
            </span>
            <button
              type="button"
              onClick={handleCopyAppsScript}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                copiedScript
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              {copiedScript ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>코드 복사됨!</span>
                </>
              ) : (
                <>
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Apps Script 코드 복사</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">
                반 코드 (시트 분류용)
              </label>
              <input
                type="text"
                value={config.classCode ?? ''}
                onChange={(e) => updateField({ classCode: e.target.value })}
                placeholder="예: 중2-월수금A"
                className="w-full rounded-xl bg-slate-900 border border-slate-700 focus:border-emerald-400 px-3 py-2 text-sm text-white outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">
                과제 마감일 (선택)
              </label>
              <input
                type="date"
                value={config.dueDate ?? ''}
                onChange={(e) => updateField({ dueDate: e.target.value })}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 focus:border-emerald-400 px-3 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-400">
              Google Apps Script 웹 앱 URL
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={config.googleSheetWebhookUrl ?? ''}
                onChange={(e) =>
                  updateField({ googleSheetWebhookUrl: e.target.value })
                }
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 rounded-xl bg-slate-900 border border-slate-700 focus:border-emerald-400 px-3 py-2 text-xs md:text-sm font-mono text-white outline-none"
              />
              <button
                type="button"
                disabled={testingWebhook}
                onClick={handleTestWebhook}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{testingWebhook ? '전송 중' : '테스트 전송'}</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowScriptCode((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-slate-200"
          >
            <span>구글 시트 연동 스크립트(Code.gs) 및 4단계 설치법 보기</span>
            {showScriptCode ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {showScriptCode && (
            <pre className="max-h-56 overflow-auto rounded-xl bg-slate-900 border border-slate-800 p-3 text-[11px] text-slate-300 font-mono whitespace-pre-wrap">
              {GOOGLE_APPS_SCRIPT_TEMPLATE}
            </pre>
          )}
        </div>

        {/* Right: Optimized Student Share Link */}
        <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 md:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-extrabold text-violet-300">
                <Link2 className="w-4 h-4" />
                2. 학생 전용 과제 링크 생성
              </span>

              {shareInfo.strategy === 'preset-id' ? (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-extrabold">
                  프리셋 ID 초단축 ({shareInfo.length}자)
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[11px] font-extrabold">
                  LZ 해시 압축 ({compressionRatio}% 절감 · {shareInfo.length}자)
                </span>
              )}
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              {shareInfo.strategy === 'preset-id'
                ? '기본 프리셋과 동일한 대본이므로 프리셋 ID 기반 초단축 링크가 자동 생성되었습니다. 카카오톡/문자 전송에 최적화되어 있습니다.'
                : '커스텀 편집된 전체 대본을 짧은 튜플 + LZ 압축으로 줄여 URL 해시(#hw=)에 담았습니다. 서버 URL 길이 제한에 걸리지 않고 안전하게 열립니다.'}
            </p>

            <input
              type="text"
              readOnly
              value={shareInfo.url}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2.5 text-xs font-mono text-sky-200 outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl font-extrabold text-sm transition shadow-lg ${
                copiedLink
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-violet-500 hover:bg-violet-400 text-white'
              }`}
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>과제 링크 복사 완료!</span>
                </>
              ) : (
                <>
                  <ClipboardCopy className="w-4 h-4" />
                  <span>학생 과제 링크 복사</span>
                </>
              )}
            </button>

            <a
              href={shareInfo.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs md:text-sm border border-slate-700 transition"
            >
              <ExternalLink className="w-4 h-4 text-sky-400" />
              <span>새 탭에서 학생 화면 미리보기</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
