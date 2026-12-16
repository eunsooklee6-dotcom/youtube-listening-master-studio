import { FRIENDS_HALLOWEEN_PRESET } from '../data/friendsHalloweenPreset';
import { FRIENDS_KATIE_PRESET } from '../data/friendsKatiePreset';
import type {
  GrammarHighlight,
  LessonData,
  QuizItem,
  TranscriptLine,
  VocabItem,
} from '../types/lesson';
import { extractYouTubeId } from './youtube';

/**
 * Lightweight zero-dependency LZ-based URI-safe compression
 * (based on standard LZ-String URI encoding) so custom full-transcript lessons
 * compress 60-75% synchronously across every browser (including Safari/KakaoTalk WebView).
 */
const KEY_STR_URI =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-$';

const baseReverseDic: Record<string, Record<string, number>> = {};

function getBaseValue(alphabet: string, character: string): number {
  if (!baseReverseDic[alphabet]) {
    baseReverseDic[alphabet] = {};
    for (let i = 0; i < alphabet.length; i += 1) {
      baseReverseDic[alphabet][alphabet.charAt(i)] = i;
    }
  }
  return baseReverseDic[alphabet][character];
}

function lzCompress(
  uncompressed: string,
  bitsPerChar: number,
  getCharFromInt: (a: number) => string
): string {
  if (uncompressed == null) return '';
  let i: number;
  let value: number;
  const contextDictionary: Record<string, number> = {};
  const contextDictionaryToCreate: Record<string, boolean> = {};
  let contextC = '';
  let contextWC = '';
  let contextW = '';
  let contextEnlargeIn = 2;
  let contextDictSize = 3;
  let contextNumBits = 2;
  const contextData: string[] = [];
  let contextDataVal = 0;
  let contextDataPosition = 0;

  for (let ii = 0; ii < uncompressed.length; ii += 1) {
    contextC = uncompressed.charAt(ii);
    if (!Object.prototype.hasOwnProperty.call(contextDictionary, contextC)) {
      contextDictionary[contextC] = contextDictSize++;
      contextDictionaryToCreate[contextC] = true;
    }

    contextWC = contextW + contextC;
    if (Object.prototype.hasOwnProperty.call(contextDictionary, contextWC)) {
      contextW = contextWC;
    } else {
      if (
        Object.prototype.hasOwnProperty.call(
          contextDictionaryToCreate,
          contextW
        )
      ) {
        if (contextW.charCodeAt(0) < 256) {
          for (i = 0; i < contextNumBits; i += 1) {
            contextDataVal = contextDataVal << 1;
            if (contextDataPosition === bitsPerChar - 1) {
              contextDataPosition = 0;
              contextData.push(getCharFromInt(contextDataVal));
              contextDataVal = 0;
            } else {
              contextDataPosition += 1;
            }
          }
          value = contextW.charCodeAt(0);
          for (i = 0; i < 8; i += 1) {
            contextDataVal = (contextDataVal << 1) | (value & 1);
            if (contextDataPosition === bitsPerChar - 1) {
              contextDataPosition = 0;
              contextData.push(getCharFromInt(contextDataVal));
              contextDataVal = 0;
            } else {
              contextDataPosition += 1;
            }
            value = value >> 1;
          }
        } else {
          value = 1;
          for (i = 0; i < contextNumBits; i += 1) {
            contextDataVal = (contextDataVal << 1) | value;
            if (contextDataPosition === bitsPerChar - 1) {
              contextDataPosition = 0;
              contextData.push(getCharFromInt(contextDataVal));
              contextDataVal = 0;
            } else {
              contextDataPosition += 1;
            }
            value = 0;
          }
          value = contextW.charCodeAt(0);
          for (i = 0; i < 16; i += 1) {
            contextDataVal = (contextDataVal << 1) | (value & 1);
            if (contextDataPosition === bitsPerChar - 1) {
              contextDataPosition = 0;
              contextData.push(getCharFromInt(contextDataVal));
              contextDataVal = 0;
            } else {
              contextDataPosition += 1;
            }
            value = value >> 1;
          }
        }
        contextEnlargeIn -= 1;
        if (contextEnlargeIn === 0) {
          contextEnlargeIn = Math.pow(2, contextNumBits);
          contextNumBits += 1;
        }
        delete contextDictionaryToCreate[contextW];
      } else {
        value = contextDictionary[contextW];
        for (i = 0; i < contextNumBits; i += 1) {
          contextDataVal = (contextDataVal << 1) | (value & 1);
          if (contextDataPosition === bitsPerChar - 1) {
            contextDataPosition = 0;
            contextData.push(getCharFromInt(contextDataVal));
            contextDataVal = 0;
          } else {
            contextDataPosition += 1;
          }
          value = value >> 1;
        }
      }
      contextEnlargeIn -= 1;
      if (contextEnlargeIn === 0) {
        contextEnlargeIn = Math.pow(2, contextNumBits);
        contextNumBits += 1;
      }
      contextDictionary[contextWC] = contextDictSize++;
      contextW = String(contextC);
    }
  }

  if (contextW !== '') {
    if (
      Object.prototype.hasOwnProperty.call(contextDictionaryToCreate, contextW)
    ) {
      if (contextW.charCodeAt(0) < 256) {
        for (i = 0; i < contextNumBits; i += 1) {
          contextDataVal = contextDataVal << 1;
          if (contextDataPosition === bitsPerChar - 1) {
            contextDataPosition = 0;
            contextData.push(getCharFromInt(contextDataVal));
            contextDataVal = 0;
          } else {
            contextDataPosition += 1;
          }
        }
        value = contextW.charCodeAt(0);
        for (i = 0; i < 8; i += 1) {
          contextDataVal = (contextDataVal << 1) | (value & 1);
          if (contextDataPosition === bitsPerChar - 1) {
            contextDataPosition = 0;
            contextData.push(getCharFromInt(contextDataVal));
            contextDataVal = 0;
          } else {
            contextDataPosition += 1;
          }
          value = value >> 1;
        }
      } else {
        value = 1;
        for (i = 0; i < contextNumBits; i += 1) {
          contextDataVal = (contextDataVal << 1) | value;
          if (contextDataPosition === bitsPerChar - 1) {
            contextDataPosition = 0;
            contextData.push(getCharFromInt(contextDataVal));
            contextDataVal = 0;
          } else {
            contextDataPosition += 1;
          }
          value = 0;
        }
        value = contextW.charCodeAt(0);
        for (i = 0; i < 16; i += 1) {
          contextDataVal = (contextDataVal << 1) | (value & 1);
          if (contextDataPosition === bitsPerChar - 1) {
            contextDataPosition = 0;
            contextData.push(getCharFromInt(contextDataVal));
            contextDataVal = 0;
          } else {
            contextDataPosition += 1;
          }
          value = value >> 1;
        }
      }
      contextEnlargeIn -= 1;
      if (contextEnlargeIn === 0) {
        contextEnlargeIn = Math.pow(2, contextNumBits);
        contextNumBits += 1;
      }
      delete contextDictionaryToCreate[contextW];
    } else {
      value = contextDictionary[contextW];
      for (i = 0; i < contextNumBits; i += 1) {
        contextDataVal = (contextDataVal << 1) | (value & 1);
        if (contextDataPosition === bitsPerChar - 1) {
          contextDataPosition = 0;
          contextData.push(getCharFromInt(contextDataVal));
          contextDataVal = 0;
        } else {
          contextDataPosition += 1;
        }
        value = value >> 1;
      }
    }
    contextEnlargeIn -= 1;
    if (contextEnlargeIn === 0) {
      contextEnlargeIn = Math.pow(2, contextNumBits);
      contextNumBits += 1;
    }
  }

  value = 2;
  for (i = 0; i < contextNumBits; i += 1) {
    contextDataVal = (contextDataVal << 1) | (value & 1);
    if (contextDataPosition === bitsPerChar - 1) {
      contextDataPosition = 0;
      contextData.push(getCharFromInt(contextDataVal));
      contextDataVal = 0;
    } else {
      contextDataPosition += 1;
    }
    value = value >> 1;
  }

  while (true) {
    contextDataVal = contextDataVal << 1;
    if (contextDataPosition === bitsPerChar - 1) {
      contextData.push(getCharFromInt(contextDataVal));
      break;
    } else {
      contextDataPosition += 1;
    }
  }
  return contextData.join('');
}

function lzDecompress(
  length: number,
  resetValue: number,
  getNextValue: (index: number) => number
): string | null {
  const dictionary: Array<string | number> = [];
  let enlargeIn = 4;
  let dictSize = 4;
  let numBits = 3;
  let entry = '';
  const result: string[] = [];
  let i: number;
  let w: string;
  let bits = 0;
  let resb: number;
  let maxpower = Math.pow(2, 2);
  let power = 1;
  let c: string | number;
  const data = { val: getNextValue(0), position: resetValue, index: 1 };

  for (i = 0; i < 3; i += 1) {
    dictionary[i] = i;
  }

  while (power !== maxpower) {
    resb = data.val & data.position;
    data.position >>= 1;
    if (data.position === 0) {
      data.position = resetValue;
      data.val = getNextValue(data.index++);
    }
    bits |= (resb > 0 ? 1 : 0) * power;
    power <<= 1;
  }

  const next = bits;
  switch (next) {
    case 0:
      bits = 0;
      maxpower = Math.pow(2, 8);
      power = 1;
      while (power !== maxpower) {
        resb = data.val & data.position;
        data.position >>= 1;
        if (data.position === 0) {
          data.position = resetValue;
          data.val = getNextValue(data.index++);
        }
        bits |= (resb > 0 ? 1 : 0) * power;
        power <<= 1;
      }
      c = String.fromCharCode(bits);
      break;
    case 1:
      bits = 0;
      maxpower = Math.pow(2, 16);
      power = 1;
      while (power !== maxpower) {
        resb = data.val & data.position;
        data.position >>= 1;
        if (data.position === 0) {
          data.position = resetValue;
          data.val = getNextValue(data.index++);
        }
        bits |= (resb > 0 ? 1 : 0) * power;
        power <<= 1;
      }
      c = String.fromCharCode(bits);
      break;
    case 2:
      return '';
    default:
      return null;
  }

  dictionary[3] = c;
  w = c;
  result.push(c);

  while (true) {
    if (data.index > length) return '';

    bits = 0;
    maxpower = Math.pow(2, numBits);
    power = 1;
    while (power !== maxpower) {
      resb = data.val & data.position;
      data.position >>= 1;
      if (data.position === 0) {
        data.position = resetValue;
        data.val = getNextValue(data.index++);
      }
      bits |= (resb > 0 ? 1 : 0) * power;
      power <<= 1;
    }

    let cc: number | string = bits;
    switch (cc) {
      case 0:
        bits = 0;
        maxpower = Math.pow(2, 8);
        power = 1;
        while (power !== maxpower) {
          resb = data.val & data.position;
          data.position >>= 1;
          if (data.position === 0) {
            data.position = resetValue;
            data.val = getNextValue(data.index++);
          }
          bits |= (resb > 0 ? 1 : 0) * power;
          power <<= 1;
        }
        dictionary[dictSize++] = String.fromCharCode(bits);
        cc = dictSize - 1;
        enlargeIn -= 1;
        break;
      case 1:
        bits = 0;
        maxpower = Math.pow(2, 16);
        power = 1;
        while (power !== maxpower) {
          resb = data.val & data.position;
          data.position >>= 1;
          if (data.position === 0) {
            data.position = resetValue;
            data.val = getNextValue(data.index++);
          }
          bits |= (resb > 0 ? 1 : 0) * power;
          power <<= 1;
        }
        dictionary[dictSize++] = String.fromCharCode(bits);
        cc = dictSize - 1;
        enlargeIn -= 1;
        break;
      case 2:
        return result.join('');
    }

    if (enlargeIn === 0) {
      enlargeIn = Math.pow(2, numBits);
      numBits += 1;
    }

    if (dictionary[cc as number]) {
      entry = String(dictionary[cc as number]);
    } else if (cc === dictSize) {
      entry = w + w.charAt(0);
    } else {
      return null;
    }
    result.push(entry);

    dictionary[dictSize++] = w + entry.charAt(0);
    enlargeIn -= 1;
    w = entry;

    if (enlargeIn === 0) {
      enlargeIn = Math.pow(2, numBits);
      numBits += 1;
    }
  }
}

export function compressToUri(input: string): string {
  if (!input) return '';
  return lzCompress(input, 6, (a) => KEY_STR_URI.charAt(a));
}

export function decompressFromUri(input: string): string | null {
  if (!input) return null;
  const normalized = input.replace(/ /g, '+');
  return lzDecompress(normalized.length, 32, (idx) =>
    getBaseValue(KEY_STR_URI, normalized.charAt(idx))
  );
}

/**
 * Built-in preset registry for ultra-short preset ID links
 */
export const BUILTIN_PRESETS: Record<string, LessonData> = {
  'friends-halloween': FRIENDS_HALLOWEEN_PRESET,
  'friends-katie': FRIENDS_KATIE_PRESET,
};

/**
 * Check whether the current lesson's content matches a built-in preset
 * (ignoring homeworkConfig metadata like webhookUrl / classCode / dueDate).
 */
export function matchBuiltinPresetKey(lesson: LessonData): string | null {
  for (const [key, preset] of Object.entries(BUILTIN_PRESETS)) {
    if (
      lesson.youtubeId === preset.youtubeId &&
      lesson.transcript.length === preset.transcript.length &&
      lesson.vocabulary.length === preset.vocabulary.length &&
      lesson.quizzes.length === preset.quizzes.length &&
      JSON.stringify(lesson.transcript) === JSON.stringify(preset.transcript) &&
      JSON.stringify(lesson.vocabulary) === JSON.stringify(preset.vocabulary) &&
      JSON.stringify(lesson.quizzes) === JSON.stringify(preset.quizzes)
    ) {
      return key;
    }
  }
  return null;
}

// Ultra-compact tuple representation to minimize URL payload size for custom lessons
interface CompactPayload {
  v: 2;
  t: string;
  st: string;
  g: string;
  y: string;
  /** [id, start, end, speaker, english, korean, isCore(0|1), tag?, formula?, expl?, highlights?, linking?] */
  tr: Array<unknown[]>;
  /** [id, type('g'|'b'), lineId, question, sentence, options, answerIndex, explanation] */
  q: Array<unknown[]>;
  /** [id, word, phonetic, partOfSpeech, meaning, example, exampleKorean, lineId] */
  vc?: Array<unknown[]>;
  hc?: {
    w?: string;
    c?: string;
    d?: string;
  };
}

function packLesson(lesson: LessonData): CompactPayload {
  return {
    v: 2,
    t: lesson.title,
    st: lesson.subtitle,
    g: lesson.targetGrade,
    y: lesson.youtubeId,
    tr: lesson.transcript.map((l) => {
      const base: unknown[] = [
        l.id,
        l.start,
        l.end,
        l.speaker,
        l.english,
        l.korean,
        l.isCoreGrammar ? 1 : 0,
      ];
      if (
        l.isCoreGrammar ||
        (l.linkingPoints && l.linkingPoints.length > 0)
      ) {
        base.push(
          l.grammarTag || '',
          l.grammarFormula || '',
          l.grammarExplanation || '',
          (l.grammarHighlights || []).map((h) => [
            h.phrase,
            h.label,
            h.color || 'sky',
          ]),
          (l.linkingPoints || []).map((lp) => [lp.written, lp.spoken, lp.tip])
        );
      }
      return base;
    }),
    q: lesson.quizzes.map((q) => [
      q.id,
      q.type === 'blank' ? 'b' : 'g',
      q.lineId || '',
      q.question,
      q.sentence,
      q.options,
      q.answerIndex,
      q.explanation,
    ]),
    vc: lesson.vocabulary.map((v) => [
      v.id,
      v.word,
      v.phonetic || '',
      v.partOfSpeech,
      v.meaning,
      v.example,
      v.exampleKorean,
      v.lineId || '',
    ]),
    hc: lesson.homeworkConfig
      ? {
          w: lesson.homeworkConfig.googleSheetWebhookUrl || undefined,
          c: lesson.homeworkConfig.classCode || undefined,
          d: lesson.homeworkConfig.dueDate || undefined,
        }
      : undefined,
  };
}

function unpackLesson(payload: CompactPayload): LessonData {
  const transcript: TranscriptLine[] = (payload.tr || []).map((row, idx) => {
    const isCore = Boolean(row[6]);
    const highlightsRaw = Array.isArray(row[10]) ? (row[10] as string[][]) : [];
    const linkingRaw = Array.isArray(row[11]) ? (row[11] as string[][]) : [];

    const line: TranscriptLine = {
      id: String(row[0] || `line-${idx + 1}`),
      start: Number(row[1] ?? 0),
      end: Number(row[2] ?? 4),
      speaker: String(row[3] || 'Speaker'),
      english: String(row[4] || ''),
      korean: String(row[5] || ''),
      isCoreGrammar: isCore,
    };
    if (row[7]) line.grammarTag = String(row[7]);
    if (row[8]) line.grammarFormula = String(row[8]);
    if (row[9]) line.grammarExplanation = String(row[9]);
    if (highlightsRaw.length > 0) {
      line.grammarHighlights = highlightsRaw.map((h) => ({
        phrase: String(h[0] || ''),
        label: String(h[1] || '핵심 문법'),
        color: (h[2] || 'sky') as GrammarHighlight['color'],
      }));
    }
    if (linkingRaw.length > 0) {
      line.linkingPoints = linkingRaw.map((lp) => ({
        written: String(lp[0] || ''),
        spoken: String(lp[1] || ''),
        tip: String(lp[2] || ''),
      }));
    }
    return line;
  });

  const quizzes: QuizItem[] = (payload.q || []).map((row, idx) => ({
    id: String(row[0] || `quiz-${idx + 1}`),
    type: row[1] === 'b' ? 'blank' : 'grammar',
    lineId: row[2] ? String(row[2]) : undefined,
    question: String(row[3] || ''),
    sentence: String(row[4] || ''),
    options: Array.isArray(row[5]) ? (row[5] as string[]) : ['', '', '', ''],
    answerIndex: Number(row[6] ?? 0),
    explanation: String(row[7] || ''),
  }));

  const vocabulary: VocabItem[] = (payload.vc || []).map((row, idx) => ({
    id: String(row[0] || `vocab-${idx + 1}`),
    word: String(row[1] || ''),
    phonetic: row[2] ? String(row[2]) : undefined,
    partOfSpeech: String(row[3] || '표현'),
    meaning: String(row[4] || ''),
    example: String(row[5] || ''),
    exampleKorean: String(row[6] || ''),
    lineId: row[7] ? String(row[7]) : undefined,
  }));

  const ytId = extractYouTubeId(payload.y) || payload.y;
  return {
    schemaVersion: '2.0',
    id: `shared-${ytId}-${Date.now()}`,
    title: payload.t || '공유된 리스닝 과제',
    subtitle: payload.st || '',
    targetGrade: payload.g || '중학교 2학년 핵심 문법 · 전체 대본 리스닝',
    youtubeUrl: `https://www.youtube.com/watch?v=${ytId}`,
    youtubeId: ytId,
    transcript,
    vocabulary,
    quizzes,
    homeworkConfig: {
      enabled: true,
      googleSheetWebhookUrl: payload.hc?.w || '',
      classCode: payload.hc?.c || '',
      dueDate: payload.hc?.d || '',
    },
    updatedAt: new Date().toISOString(),
  };
}

export interface ShareLinkResult {
  url: string;
  strategy: 'preset-id' | 'compressed-hash';
  length: number;
  rawJsonBytes: number;
  compressedBytes: number;
}

/**
 * Generates an optimized student homework share link:
 * - Uses an ultra-short Preset ID query link when matching a built-in preset
 * - Uses compact tuple + LZ-URI compression inside `location.hash` (#hw=...) for custom lessons
 *   so it never hits server HTTP URL length limits.
 */
export function buildHomeworkShareLink(
  lesson: LessonData,
  baseOriginPath?: string
): ShareLinkResult {
  const base =
    baseOriginPath ||
    `${window.location.origin}${window.location.pathname}`;
  const rawJson = JSON.stringify(lesson);

  const presetKey = matchBuiltinPresetKey(lesson);
  if (presetKey) {
    const params = new URLSearchParams();
    params.set('mode', 'homework');
    params.set('preset', presetKey);
    if (lesson.homeworkConfig?.classCode?.trim()) {
      params.set('cls', lesson.homeworkConfig.classCode.trim());
    }
    if (lesson.homeworkConfig?.dueDate?.trim()) {
      params.set('due', lesson.homeworkConfig.dueDate.trim());
    }
    if (lesson.homeworkConfig?.googleSheetWebhookUrl?.trim()) {
      params.set('wh', lesson.homeworkConfig.googleSheetWebhookUrl.trim());
    }
    const url = `${base}?${params.toString()}`;
    return {
      url,
      strategy: 'preset-id',
      length: url.length,
      rawJsonBytes: rawJson.length,
      compressedBytes: url.length,
    };
  }

  const compactJson = JSON.stringify(packLesson(lesson));
  const compressed = compressToUri(compactJson);
  const url = `${base}?mode=homework#hw=${compressed}`;
  return {
    url,
    strategy: 'compressed-hash',
    length: url.length,
    rawJsonBytes: rawJson.length,
    compressedBytes: compressed.length,
  };
}

/**
 * Parse a student share link on app boot (returns null if no shared homework params exist).
 */
export function parseSharedHomeworkFromUrl(): {
  lesson: LessonData;
  isStudentEntry: boolean;
} | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash || '';

    // 1. Compressed hash payload (#hw=...)
    if (hash.startsWith('#hw=')) {
      const encoded = hash.slice(4);
      const decompressed = decompressFromUri(encoded);
      if (decompressed) {
        const compact = JSON.parse(decompressed) as CompactPayload;
        if (compact && compact.v === 2 && Array.isArray(compact.tr)) {
          return {
            lesson: unpackLesson(compact),
            isStudentEntry: true,
          };
        }
      }
    }

    // 2. Ultra-short Preset ID link (?mode=homework&preset=...)
    const presetKey = params.get('preset');
    if (presetKey && BUILTIN_PRESETS[presetKey]) {
      const basePreset = BUILTIN_PRESETS[presetKey];
      return {
        lesson: {
          ...basePreset,
          homeworkConfig: {
            ...basePreset.homeworkConfig,
            enabled: true,
            classCode:
              params.get('cls') ?? basePreset.homeworkConfig?.classCode ?? '',
            dueDate:
              params.get('due') ?? basePreset.homeworkConfig?.dueDate ?? '',
            googleSheetWebhookUrl:
              params.get('wh') ??
              basePreset.homeworkConfig?.googleSheetWebhookUrl ??
              '',
          },
        },
        isStudentEntry: params.get('mode') === 'homework',
      };
    }

    return null;
  } catch {
    return null;
  }
}
