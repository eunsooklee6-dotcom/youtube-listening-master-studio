import { FRIENDS_HALLOWEEN_PRESET } from '../data/friendsHalloweenPreset';
import { FRIENDS_KATIE_PRESET } from '../data/friendsKatiePreset';
import type {
  GrammarHighlight,
  LessonData,
  LinkingPoint,
  QuizItem,
  TranscriptLine,
  VocabItem,
} from '../types/lesson';
import { extractYouTubeId } from './youtube';

const STORAGE_KEY = 'ylms_lesson_v2_synced';

const VALID_COLORS = new Set(['sky', 'amber', 'emerald', 'rose', 'violet']);

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function normalizeHighlights(input: unknown): GrammarHighlight[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === 'object')
    )
    .map((item) => {
      const colorRaw = typeof item.color === 'string' ? item.color : 'sky';
      return {
        phrase: String(item.phrase ?? '').trim(),
        label: String(item.label ?? '핵심 문법').trim(),
        color: (VALID_COLORS.has(colorRaw)
          ? colorRaw
          : 'sky') as GrammarHighlight['color'],
      };
    })
    .filter((h) => h.phrase.length > 0);
}

function normalizeLinkingPoints(input: unknown): LinkingPoint[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === 'object')
    )
    .map((item) => ({
      written: String(item.written ?? '').trim(),
      spoken: String(item.spoken ?? '').trim(),
      tip: String(item.tip ?? '').trim(),
    }))
    .filter((lp) => lp.written.length > 0 || lp.spoken.length > 0);
}

function normalizeTranscript(
  input: unknown,
  legacySegments?: unknown
): TranscriptLine[] {
  const source =
    Array.isArray(input) && input.length > 0
      ? input
      : Array.isArray(legacySegments)
      ? legacySegments
      : [];

  const isLegacy = !(Array.isArray(input) && input.length > 0) && Array.isArray(legacySegments);

  return source
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === 'object')
    )
    .map((item, idx) => {
      const startNum = Number(item.start ?? idx * 4);
      const endNum = Number(item.end ?? startNum + 4);
      const safeStart = Number.isFinite(startNum) && startNum >= 0 ? startNum : 0;
      const safeEnd =
        Number.isFinite(endNum) && endNum > safeStart ? endNum : safeStart + 4;

      const grammarTag = String(item.grammarTag ?? '').trim();
      const grammarFormula = String(item.grammarFormula ?? '').trim();
      const grammarExplanation = String(item.grammarExplanation ?? '').trim();
      const grammarHighlights = normalizeHighlights(item.grammarHighlights);
      const linkingPoints = normalizeLinkingPoints(item.linkingPoints);

      const isCoreGrammar =
        typeof item.isCoreGrammar === 'boolean'
          ? item.isCoreGrammar
          : isLegacy || Boolean(grammarTag || grammarHighlights.length > 0);

      const line: TranscriptLine = {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id.trim()
            : `line-${String(idx + 1).padStart(2, '0')}`,
        start: Number(safeStart.toFixed(1)),
        end: Number(safeEnd.toFixed(1)),
        speaker: String(item.speaker ?? 'Speaker').trim() || 'Speaker',
        english: String(item.english ?? '').trim(),
        korean: String(item.korean ?? '').trim(),
        isCoreGrammar,
      };

      if (grammarTag) line.grammarTag = grammarTag;
      if (grammarFormula) line.grammarFormula = grammarFormula;
      if (grammarExplanation) line.grammarExplanation = grammarExplanation;
      if (grammarHighlights.length > 0) line.grammarHighlights = grammarHighlights;
      if (linkingPoints.length > 0) line.linkingPoints = linkingPoints;

      return line;
    })
    .sort((a, b) => a.start - b.start);
}

function normalizeVocabulary(input: unknown): VocabItem[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === 'object')
    )
    .map((item, idx) => ({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : `vocab-${String(idx + 1).padStart(2, '0')}`,
      word: String(item.word ?? '').trim(),
      phonetic: item.phonetic ? String(item.phonetic).trim() : undefined,
      partOfSpeech: String(item.partOfSpeech ?? '표현').trim() || '표현',
      meaning: String(item.meaning ?? '').trim(),
      example: String(item.example ?? '').trim(),
      exampleKorean: String(item.exampleKorean ?? '').trim(),
      lineId:
        typeof item.lineId === 'string' && item.lineId.trim()
          ? item.lineId.trim()
          : undefined,
    }))
    .filter((v) => v.word.length > 0 && v.meaning.length > 0);
}

function normalizeQuizzes(input: unknown): QuizItem[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === 'object')
    )
    .map((item, idx) => {
      const rawOptions = Array.isArray(item.options)
        ? item.options.map((o) => String(o ?? '').trim())
        : ['보기 1', '보기 2', '보기 3', '보기 4'];
      while (rawOptions.length < 4) {
        rawOptions.push(`보기 ${rawOptions.length + 1}`);
      }
      const rawAns = Number(item.answerIndex ?? 0);
      const answerIndex =
        Number.isInteger(rawAns) && rawAns >= 0 && rawAns < rawOptions.length
          ? rawAns
          : 0;

      const linkedId =
        typeof item.lineId === 'string' && item.lineId.trim()
          ? item.lineId.trim()
          : typeof item.segmentId === 'string' && item.segmentId.trim()
          ? item.segmentId.trim()
          : undefined;

      return {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id.trim()
            : `quiz-${idx + 1}`,
        type: item.type === 'blank' ? 'blank' : 'grammar',
        lineId: linkedId,
        question: String(item.question ?? `문제 ${idx + 1}`).trim(),
        sentence: String(item.sentence ?? '').trim(),
        options: rawOptions.slice(0, 4),
        answerIndex,
        explanation: String(item.explanation ?? '').trim(),
      };
    });
}

export function parseLessonJson(
  rawText: string,
  fallbackLesson: LessonData
): { ok: true; lesson: LessonData } | { ok: false; error: string } {
  try {
    const cleaned = stripCodeFences(rawText);
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        ok: false,
        error: 'JSON 최상위 구조가 객체({ ... }) 형태가 아닙니다.',
      };
    }

    const transcript = normalizeTranscript(parsed.transcript, parsed.segments);
    const vocabulary = normalizeVocabulary(parsed.vocabulary);
    const quizzes = normalizeQuizzes(parsed.quizzes);

    if (transcript.length === 0 && quizzes.length === 0 && vocabulary.length === 0) {
      return {
        ok: false,
        error:
          '유효한 대본(transcript) 또는 퀴즈(quizzes) 데이터가 없습니다. AI 프롬프트 JSON 규격을 확인해 주세요.',
      };
    }

    const incomingUrl =
      typeof parsed.youtubeUrl === 'string' && parsed.youtubeUrl.trim()
        ? parsed.youtubeUrl.trim()
        : fallbackLesson.youtubeUrl;
    const incomingId =
      (typeof parsed.youtubeId === 'string' &&
        extractYouTubeId(parsed.youtubeId)) ||
      extractYouTubeId(incomingUrl) ||
      fallbackLesson.youtubeId;

    const lesson: LessonData = {
      schemaVersion: '2.0',
      id:
        typeof parsed.id === 'string' && parsed.id.trim()
          ? parsed.id.trim()
          : `lesson-${Date.now()}`,
      title:
        typeof parsed.title === 'string' && parsed.title.trim()
          ? parsed.title.trim()
          : fallbackLesson.title,
      subtitle:
        typeof parsed.subtitle === 'string' && parsed.subtitle.trim()
          ? parsed.subtitle.trim()
          : fallbackLesson.subtitle,
      targetGrade:
        typeof parsed.targetGrade === 'string' && parsed.targetGrade.trim()
          ? parsed.targetGrade.trim()
          : fallbackLesson.targetGrade,
      youtubeUrl: incomingUrl,
      youtubeId: incomingId,
      transcript: transcript.length > 0 ? transcript : fallbackLesson.transcript,
      vocabulary: vocabulary.length > 0 ? vocabulary : fallbackLesson.vocabulary,
      quizzes: quizzes.length > 0 ? quizzes : fallbackLesson.quizzes,
      homeworkConfig:
        parsed.homeworkConfig && typeof parsed.homeworkConfig === 'object'
          ? {
              ...fallbackLesson.homeworkConfig,
              ...(parsed.homeworkConfig as LessonData['homeworkConfig']),
              enabled: Boolean(
                (parsed.homeworkConfig as Record<string, unknown>).enabled
              ),
            }
          : fallbackLesson.homeworkConfig,
      updatedAt: new Date().toISOString(),
    };

    return { ok: true, lesson };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '알 수 없는 파싱 오류';
    return {
      ok: false,
      error: `JSON 문법 오류가 있습니다: ${msg}`,
    };
  }
}

export function saveLessonToStorage(lesson: LessonData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lesson));
  } catch {
    // Ignore quota errors
  }
}

export function loadLessonFromStorage(): LessonData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return FRIENDS_HALLOWEEN_PRESET;
    const result = parseLessonJson(raw, FRIENDS_HALLOWEEN_PRESET);
    if (!result.ok) return FRIENDS_HALLOWEEN_PRESET;
    // Auto-upgrade old unsynced Friends presets if present
    if (
      result.lesson.id === 'friends-s08e06-halloween' ||
      result.lesson.id === 'friends-s08e06-halloween-full'
    ) {
      return FRIENDS_HALLOWEEN_PRESET;
    }
    // Auto-fill 25 vocabulary items if cached default preset predates vocabulary upgrade
    if (
      result.lesson.id === FRIENDS_HALLOWEEN_PRESET.id &&
      (!result.lesson.vocabulary || result.lesson.vocabulary.length < 25)
    ) {
      return {
        ...result.lesson,
        vocabulary: FRIENDS_HALLOWEEN_PRESET.vocabulary,
      };
    }
    // Auto-upgrade cached Friends Katie preset when updated in repo
    if (
      result.lesson.id === FRIENDS_KATIE_PRESET.id &&
      result.lesson.updatedAt !== FRIENDS_KATIE_PRESET.updatedAt
    ) {
      return FRIENDS_KATIE_PRESET;
    }
    return result.lesson;
  } catch {
    return FRIENDS_HALLOWEEN_PRESET;
  }
}

export function exportLessonAsJsonFile(lesson: LessonData): void {
  const safeName =
    lesson.title
      .replace(/[^\w가-힣\s-]/g, '')
      .trim()
      .replace(/\s+/g, '_') || 'youtube-listening-lesson';
  const payload = JSON.stringify(
    { ...lesson, updatedAt: new Date().toISOString() },
    null,
    2
  );
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${safeName}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportEnglishTranscriptAsTxt(lesson: LessonData): void {
  const safeName =
    lesson.title
      .replace(/[^\w가-힣\s-]/g, '')
      .trim()
      .replace(/\s+/g, '_') || 'youtube-english-script';

  const header = [
    lesson.title,
    lesson.subtitle ? lesson.subtitle : '',
    `YouTube: ${lesson.youtubeUrl}`,
    '='.repeat(50),
    '',
  ]
    .filter((line, idx) => idx !== 1 || line.length > 0)
    .join('\n');

  const body = lesson.transcript
    .map((line) => `${line.speaker}: ${line.english}`)
    .join('\n\n');

  const content = `${header}${body}\n`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${safeName}_영어대사.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
