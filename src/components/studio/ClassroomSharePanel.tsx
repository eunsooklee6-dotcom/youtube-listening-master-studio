import React, { useMemo, useState } from 'react';
import {
  Check,
  ClipboardCopy,
  ExternalLink,
  Link2,
  MonitorPlay,
  Share2,
} from 'lucide-react';
import type { LessonData } from '../../types/lesson';
import { buildClassroomShareLink } from '../../utils/shareLink';

interface ClassroomSharePanelProps {
  lesson: LessonData;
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

export const ClassroomSharePanel: React.FC<ClassroomSharePanelProps> = ({
  lesson,
  onNotify,
}) => {
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const shareInfo = useMemo(() => buildClassroomShareLink(lesson), [lesson]);

  const handleGenerateAndCopy = async () => {
    setGeneratedUrl(shareInfo.url);
    const ok = await copyToClipboard(shareInfo.url);
    if (ok) {
      setCopied(true);
      onNotify(
        'success',
        shareInfo.strategy === 'preset-id'
          ? '초단축 프리셋 수업 모드 링크가 제작되어 클립보드에 복사되었습니다!'
          : '데이터 압축 수업 모드 링크가 제작되어 클립보드에 복사되었습니다!'
      );
      window.setTimeout(() => setCopied(false), 2600);
    } else {
      onNotify(
        'success',
        '수업 모드 링크가 제작되었습니다. 아래 입력칸에서 복사해 학생들에게 전달하세요.'
      );
    }
  };

  const handleCopyOnly = async () => {
    const targetUrl = generatedUrl || shareInfo.url;
    const ok = await copyToClipboard(targetUrl);
    if (ok) {
      setCopied(true);
      onNotify('success', '수업 모드 링크가 복사되었습니다!');
      window.setTimeout(() => setCopied(false), 2400);
    } else {
      onNotify('error', '링크 복사에 실패했습니다. 아래 입력칸에서 직접 복사해 주세요.');
    }
  };

  const activeUrl = generatedUrl ? shareInfo.url : null;

  return (
    <section className="rounded-3xl bg-slate-900/95 border border-sky-500/35 p-5 md:p-6 space-y-4 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
            <Share2 className="w-5 h-5 text-sky-300" />
          </div>
          <div>
            <h2 className="text-lg md:text-xl font-extrabold text-white">
              학생 공유용 수업 모드 링크 제작
            </h2>
            <p className="text-xs md:text-sm text-slate-400">
              학생에게 이 링크를 보내면{' '}
              <strong className="text-sky-300">수업 모드 화면만</strong> 바로 열려
              영상·전체 대사·자막 단계별 연습을 할 수 있습니다.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGenerateAndCopy}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm md:text-base shadow-lg transition shrink-0"
        >
          <MonitorPlay className="w-5 h-5" />
          <span>수업 모드 링크 제작</span>
        </button>
      </div>

      {activeUrl && (
        <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-sky-300">
              <Link2 className="w-4 h-4" />
              생성된 학생 공유용 수업 모드 링크
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 font-bold">
              {shareInfo.strategy === 'preset-id'
                ? `초단축 프리셋 링크 (${shareInfo.length}자)`
                : `LZ 압축 링크 (${shareInfo.length}자)`}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              readOnly
              value={activeUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 text-xs md:text-sm font-mono text-sky-200 outline-none"
            />
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyOnly}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-extrabold text-xs md:text-sm transition ${
                  copied
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>복사됨!</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="w-4 h-4" />
                    <span>링크 복사</span>
                  </>
                )}
              </button>

              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs md:text-sm border border-slate-700 transition"
              >
                <ExternalLink className="w-4 h-4" />
                <span>미리보기</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
