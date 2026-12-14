import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  FileJson,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { LessonData } from '../../types/lesson';
import { buildAiAnalysisPrompt } from '../../utils/promptBuilder';
import { parseLessonJson } from '../../utils/lessonStorage';

interface AiPromptPanelProps {
  lesson: LessonData;
  onApplyLesson: (lesson: LessonData, notice: string) => void;
  onError: (message: string) => void;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back below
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

export const AiPromptPanel: React.FC<AiPromptPanelProps> = ({
  lesson,
  onApplyLesson,
  onError,
}) => {
  const [transcript, setTranscript] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);

  const generatedPrompt = buildAiAnalysisPrompt({
    youtubeUrl: lesson.youtubeUrl,
    transcript,
    targetGrade: lesson.targetGrade,
  });

  const handleCopyPrompt = async () => {
    const ok = await copyTextToClipboard(generatedPrompt);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } else {
      onError('클립보드 복사에 실패했습니다. 프롬프트 미리보기에서 직접 복사해 주세요.');
      setShowPromptPreview(true);
    }
  };

  const handleApplyJson = () => {
    if (!jsonInput.trim()) {
      onError('적용할 JSON 코드를 먼저 붙여넣어 주세요.');
      return;
    }
    const result = parseLessonJson(jsonInput, lesson);
    if (result.ok) {
      const coreCount = result.lesson.transcript.filter(
        (l) => l.isCoreGrammar
      ).length;
      onApplyLesson(
        result.lesson,
        `AI JSON 일괄 적용 완료! 전체 대본 ${result.lesson.transcript.length}문장(핵심 문법 ${coreCount}문장)과 퀴즈 ${result.lesson.quizzes.length}문항이 채워졌습니다.`
      );
      setJsonInput('');
    } else {
      onError(result.error);
    }
  };

  return (
    <section className="rounded-3xl bg-slate-900/95 border border-slate-800 p-5 md:p-6 space-y-6 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h2 className="text-lg md:text-xl font-extrabold text-white">
              AI 반자동 세팅 & JSON 일괄 적용
            </h2>
            <p className="text-xs md:text-sm text-slate-400">
              전체 유튜브 자막 붙여넣기 → 문장별 정리·핵심 문법 태깅 프롬프트 복사 → 결과 JSON 일괄 적용
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Step 1: Paste Transcript & Copy AI Prompt */}
        <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 md:p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-extrabold text-sky-300">
              <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs">
                1
              </span>
              유튜브 자막 붙여넣기
            </span>
            <span className="text-xs text-slate-500">
              타임스탬프 포함 자막 권장
            </span>
          </div>

          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            rows={7}
            placeholder={`예)\n0:08 You were supposed to wear a costume.\n0:10 I am. I'm a woman who spent a lot of money on a dress...\n\n유튜브 [스크립트 표시]에서 복사한 영어 자막을 그대로 붙여넣으세요.`}
            className="w-full rounded-xl bg-slate-900 border border-slate-700 focus:border-sky-400 focus:ring-1 focus:ring-sky-400 p-3.5 text-sm text-slate-100 placeholder:text-slate-500 font-mono leading-relaxed outline-none resize-y"
          />

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCopyPrompt}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl font-extrabold text-sm transition shadow-lg ${
                copied
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>프롬프트 복사 완료!</span>
                </>
              ) : (
                <>
                  <ClipboardCopy className="w-4 h-4" />
                  <span>AI 분석 프롬프트 복사</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowPromptPreview((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-200 px-3 py-2 rounded-lg hover:bg-slate-800 transition"
            >
              <span>프롬프트 미리보기</span>
              {showPromptPreview ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>

          {showPromptPreview && (
            <pre className="mt-1 max-h-56 overflow-auto rounded-xl bg-slate-900 border border-slate-800 p-3 text-xs text-slate-300 font-mono whitespace-pre-wrap">
              {generatedPrompt}
            </pre>
          )}
        </div>

        {/* Step 2: Paste AI JSON & Batch Apply */}
        <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 md:p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-extrabold text-amber-300">
              <span className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center text-xs">
                2
              </span>
              AI 결과 JSON 일괄 적용
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <FileJson className="w-3.5 h-3.5" />
              코드블록(```json) 포함 가능
            </span>
          </div>

          <textarea
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            rows={7}
            placeholder={`외부 AI가 출력한 전체 스크립트 JSON 코드를 그대로 붙여넣고 아래 [적용] 버튼을 누르세요.\n전체 문장 타임스탬프·대사·해석·핵심 문법 태그·연음 팁·퀴즈 6문항이 한 번에 채워집니다.`}
            className="w-full rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 p-3.5 text-sm text-slate-100 placeholder:text-slate-500 font-mono leading-relaxed outline-none resize-y"
          />

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleApplyJson}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition shadow-lg"
            >
              <Wand2 className="w-4 h-4" />
              <span>JSON 일괄 적용</span>
            </button>

            {jsonInput.trim() && (
              <button
                type="button"
                onClick={() => setJsonInput('')}
                className="text-xs font-semibold text-slate-400 hover:text-slate-200 px-3 py-2 rounded-lg hover:bg-slate-800 transition"
              >
                입력 비우기
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
