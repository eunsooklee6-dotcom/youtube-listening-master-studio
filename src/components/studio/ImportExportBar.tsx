import React, { useRef } from 'react';
import { Download, FileText, RotateCcw, Upload } from 'lucide-react';
import type { LessonData } from '../../types/lesson';
import {
  exportEnglishTranscriptAsTxt,
  exportLessonAsJsonFile,
  parseLessonJson,
} from '../../utils/lessonStorage';
import { FRIENDS_KATIE_PRESET } from '../../data/friendsKatiePreset';

interface ImportExportBarProps {
  lesson: LessonData;
  onLoadLesson: (lesson: LessonData, notice: string) => void;
  onResetPreset: () => void;
  onError: (message: string) => void;
}

export const ImportExportBar: React.FC<ImportExportBarProps> = ({
  lesson,
  onLoadLesson,
  onResetPreset,
  onError,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseLessonJson(text, lesson);
      if (result.ok) {
        const coreCount = result.lesson.transcript.filter(
          (l) => l.isCoreGrammar
        ).length;
        onLoadLesson(
          result.lesson,
          `"${file.name}" 파일에서 전체 대본 ${result.lesson.transcript.length}문장(핵심 문법 ${coreCount}문장)·퀴즈 ${result.lesson.quizzes.length}문항을 불러왔습니다.`
        );
      } else {
        onError(result.error);
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.onerror = () => {
      onError('파일을 읽는 중 오류가 발생했습니다.');
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={() => exportLessonAsJsonFile(lesson)}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition shadow"
      >
        <Download className="w-4 h-4" />
        <span>JSON 내보내기</span>
      </button>

      <button
        type="button"
        onClick={() => exportEnglishTranscriptAsTxt(lesson)}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm transition shadow"
        title="영어 대사만 깔끔한 텍스트(.txt) 파일로 다운로드"
      >
        <FileText className="w-4 h-4" />
        <span>영어 대사 (.txt) 다운</span>
      </button>

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-sm border border-slate-700 transition"
      >
        <Upload className="w-4 h-4 text-sky-400" />
        <span>JSON 불러오기</span>
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        className="hidden"
      />

      <button
        type="button"
        onClick={onResetPreset}
        className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold text-sm border border-slate-700 transition"
        title="프렌즈 할로윈 기본 프리셋 데이터로 되돌리기"
      >
        <RotateCcw className="w-4 h-4 text-amber-400" />
        <span>프렌즈 할로윈</span>
      </button>

      <button
        type="button"
        onClick={() =>
          onLoadLesson(
            { ...FRIENDS_KATIE_PRESET, updatedAt: new Date().toISOString() },
            '프렌즈 케이티 편(The Girl Who Hits Joey) 프리셋을 불러왔습니다!'
          )
        }
        className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold text-sm border border-slate-700 transition"
        title="프렌즈 케이티(조이를 때리는 여자친구) 프리셋 불러오기"
      >
        <RotateCcw className="w-4 h-4 text-sky-400" />
        <span>프렌즈 케이티</span>
      </button>
    </div>
  );
};
