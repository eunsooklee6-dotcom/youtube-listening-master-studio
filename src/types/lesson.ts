export type AppMode = 'classroom' | 'studio' | 'homework';

/**
 * 1: 자막 가리기 (Blur + 개별 눈 아이콘으로 한 줄만 확인)
 * 2: 영어 대본 보기 (전체 영어 대사 선명하게 표시)
 * 3: 문법 & 해석 보기 (핵심 문법 배지·형광펜 + 한국어 해석 + 연음 팁)
 */
export type SubtitleStage = 1 | 2 | 3;

/**
 * continuous: 클릭한 문장부터 끝까지 이어서 듣기 (자동 하이라이트 + 자동 스크롤)
 * loop-line: 클릭/선택한 한 문장만 끝나면 시작 시간으로 무한 반복
 */
export type PlaybackMode = 'continuous' | 'loop-line';

export type PlaybackSpeed = 0.75 | 1;

export type QuizType = 'blank' | 'grammar';

export interface GrammarHighlight {
  /** Exact substring inside `english` to highlight in Stage 3 */
  phrase: string;
  /** Short grammar label badge, e.g. "주격 관계대명사" */
  label: string;
  /** Optional accent color key */
  color?: 'sky' | 'amber' | 'emerald' | 'rose' | 'violet';
}

export interface LinkingPoint {
  /** Original written phrase, e.g. "spent a lot of" */
  written: string;
  /** Spoken phonetic / Korean intuitive pronunciation tip */
  spoken: string;
  /** Short tip explaining the sound rule (연음, 탈락, 약화 등) */
  tip: string;
}

export interface TranscriptLine {
  id: string;
  /** Start time in seconds (supports decimals like 12.5) */
  start: number;
  /** End time in seconds */
  end: number;
  /** Speaker name, e.g. "Rachel", "Monica", "Chandler" */
  speaker: string;
  /** English dialogue line */
  english: string;
  /** Natural Korean translation */
  korean: string;
  /** Whether this line contains a Middle School core grammar target */
  isCoreGrammar: boolean;
  /** Core grammar tag (when isCoreGrammar is true) */
  grammarTag?: string;
  /** Concise grammar formula */
  grammarFormula?: string;
  /** Student-friendly Korean grammar explanation */
  grammarExplanation?: string;
  /** Exact substrings to highlight in Stage 3 */
  grammarHighlights?: GrammarHighlight[];
  /** Native connected speech / linking listening points */
  linkingPoints?: LinkingPoint[];
}

export interface VocabItem {
  id: string;
  /** Target English word or idiom from the video */
  word: string;
  /** Optional phonetic / intuitive pronunciation hint */
  phonetic?: string;
  /** Part of speech in Korean, e.g. "명사", "동사", "동사구", "형용사", "숙어" */
  partOfSpeech: string;
  /** Korean meaning */
  meaning: string;
  /** Real dialogue sentence from the video using the word */
  example: string;
  /** Korean translation of the example sentence */
  exampleKorean: string;
  /** Optional linked transcript line ID */
  lineId?: string;
}

export interface QuizItem {
  id: string;
  type: QuizType;
  /** Related transcript line ID */
  lineId?: string;
  /** Question prompt shown to students */
  question: string;
  /** Sentence with blank (_____) or target sentence */
  sentence: string;
  /** 4 multiple choice options */
  options: string[];
  /** 0-based index of the correct option */
  answerIndex: number;
  /** Detailed Korean explanation for middle school students */
  explanation: string;
}

/**
 * Reserved for Phase 2 (과제 모드 & 구글 시트 연동)
 */
export interface HomeworkPhase2Config {
  enabled: boolean;
  googleSheetWebhookUrl?: string;
  classCode?: string;
  dueDate?: string;
  requireDictation?: boolean;
}

export interface LessonData {
  schemaVersion: '2.0';
  id: string;
  title: string;
  subtitle: string;
  targetGrade: string;
  youtubeUrl: string;
  youtubeId: string;
  /** Full chronological dialogue transcript from start to finish */
  transcript: TranscriptLine[];
  /** Key vocabulary & idioms extracted from the video */
  vocabulary: VocabItem[];
  quizzes: QuizItem[];
  /** Reserved structure for Phase 2 extension */
  homeworkConfig?: HomeworkPhase2Config;
  updatedAt: string;
}
