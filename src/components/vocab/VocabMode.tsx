import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Eye,
  Grid,
  Keyboard,
  Layers,
  RotateCcw,
  Send,
  Shuffle,
  Sparkles,
  Trophy,
  User,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { LessonData, VocabItem } from '../../types/lesson';
import {
  submitHomeworkToGoogleSheet,
  type SubmitResult,
} from '../../utils/googleSheets';

interface VocabModeProps {
  lesson: LessonData;
  studentName?: string;
  onChangeStudentName?: (name: string) => void;
  onGoToHomework?: () => void;
  embedded?: boolean;
}

type VocabTab = 'study' | 'quiz';
type StudyView = 'flashcard' | 'grid';
type QuizMode = 'en-to-ko' | 'ko-to-en-choice' | 'ko-to-en-typing';

interface QuizQuestion {
  vocab: VocabItem;
  options: string[];
  correctAnswer: string;
  blankedExample: string;
}

function speakEnglish(text: string, rate = 0.88): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang === 'en-US' && /Samantha|Google US|Natural/i.test(v.name)) ||
      voices.find((v) => v.lang.startsWith('en-US')) ||
      voices.find((v) => v.lang.startsWith('en'));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors
  }
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeBlankedExample(example: string, word: string): string {
  if (!example) return '';
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escaped, 'i');
  if (regex.test(example)) {
    return example.replace(regex, ' ( _____ ) ');
  }
  // Fallback: match first significant token (e.g. "be supposed to" -> "supposed to")
  const tokens = word.split(/\s+/).filter((t) => t.length > 2);
  for (const tok of tokens) {
    const tokRe = new RegExp(`\\b${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\w*\\b`, 'i');
    if (tokRe.test(example)) {
      return example.replace(tokRe, ' ( _____ ) ');
    }
  }
  return example;
}

function buildQuizQuestions(
  pool: VocabItem[],
  allVocab: VocabItem[],
  mode: QuizMode
): QuizQuestion[] {
  const shuffledPool = shuffleArray(pool);
  return shuffledPool.map((item) => {
    const correctAnswer = mode === 'en-to-ko' ? item.meaning : item.word;
    const others = shuffleArray(allVocab.filter((v) => v.id !== item.id))
      .slice(0, 3)
      .map((v) => (mode === 'en-to-ko' ? v.meaning : v.word));
    const options = shuffleArray([correctAnswer, ...others]);
    return {
      vocab: item,
      options,
      correctAnswer,
      blankedExample: makeBlankedExample(item.example, item.word),
    };
  });
}

function getMasteryKey(youtubeId: string): string {
  return `ylms_vocab_mastered_${youtubeId || 'default'}`;
}

export const VocabMode: React.FC<VocabModeProps> = ({
  lesson,
  studentName: externalStudentName,
  onChangeStudentName,
  onGoToHomework,
  embedded = false,
}) => {
  const vocabulary = lesson.vocabulary ?? [];

  const [tab, setTab] = useState<VocabTab>('study');
  const [studyView, setStudyView] = useState<StudyView>('flashcard');
  const [unmasteredOnly, setUnmasteredOnly] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [masteredIds, setMasteredIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(getMasteryKey(lesson.youtubeId));
      if (raw) return new Set(JSON.parse(raw) as string[]);
    } catch {
      // Ignore
    }
    return new Set();
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        getMasteryKey(lesson.youtubeId),
        JSON.stringify(Array.from(masteredIds))
      );
    } catch {
      // Ignore
    }
  }, [masteredIds, lesson.youtubeId]);

  const studyList = useMemo(
    () =>
      unmasteredOnly
        ? vocabulary.filter((v) => !masteredIds.has(v.id))
        : vocabulary,
    [vocabulary, unmasteredOnly, masteredIds]
  );

  useEffect(() => {
    if (cardIndex >= studyList.length) {
      setCardIndex(0);
      setFlipped(false);
    }
  }, [studyList.length, cardIndex]);

  const currentCard = studyList[cardIndex] ?? null;

  const toggleMastered = (id: string) => {
    setMasteredIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // --- Quiz State ---
  const [quizMode, setQuizMode] = useState<QuizMode>('en-to-ko');
  const [quizCountOption, setQuizCountOption] = useState<'all' | '10'>('all');
  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    buildQuizQuestions(vocabulary, vocabulary, 'en-to-ko')
  );
  const [qIndex, setQIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [typingInput, setTypingInput] = useState('');
  const [answeredCurrent, setAnsweredCurrent] = useState(false);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongVocabs, setWrongVocabs] = useState<VocabItem[]>([]);
  const [quizFinished, setQuizFinished] = useState(false);

  // Google Sheet Certification for Vocab Quiz (shares student name with HomeworkMode when embedded)
  const [localStudentName, setLocalStudentName] = useState('');
  const studentName =
    externalStudentName !== undefined ? externalStudentName : localStudentName;
  const setStudentName = (val: string) => {
    if (onChangeStudentName) onChangeStudentName(val);
    else setLocalStudentName(val);
  };
  const [submittingSheet, setSubmittingSheet] = useState(false);
  const [sheetResult, setSheetResult] = useState<SubmitResult | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const startQuiz = (
    nextMode: QuizMode,
    customPool?: VocabItem[],
    nextCountOpt: 'all' | '10' = quizCountOption
  ) => {
    const rawPool =
      customPool && customPool.length > 0 ? customPool : vocabulary;
    const built = buildQuizQuestions(rawPool, vocabulary, nextMode);
    const sliced =
      !customPool && nextCountOpt === '10' && built.length > 10
        ? built.slice(0, 10)
        : built;
    setQuizMode(nextMode);
    setQuizCountOption(nextCountOpt);
    setQuestions(sliced);
    setQIndex(0);
    setSelectedChoice(null);
    setTypingInput('');
    setAnsweredCurrent(false);
    setIsCurrentCorrect(false);
    setShowHint(false);
    setCorrectCount(0);
    setWrongVocabs([]);
    setQuizFinished(false);
    setSheetResult(null);
    setTab('quiz');
  };

  const currentQuestion = questions[qIndex] ?? null;

  const handleSelectOption = (option: string) => {
    if (answeredCurrent || !currentQuestion) return;
    setSelectedChoice(option);
    const ok = option === currentQuestion.correctAnswer;
    setIsCurrentCorrect(ok);
    setAnsweredCurrent(true);
    if (ok) {
      setCorrectCount((c) => c + 1);
    } else {
      setWrongVocabs((prev) => [...prev, currentQuestion.vocab]);
    }
    speakEnglish(currentQuestion.vocab.word, 0.9);
  };

  const handleSubmitTyping = (e: React.FormEvent) => {
    e.preventDefault();
    if (answeredCurrent || !currentQuestion || !typingInput.trim()) return;
    const norm = (s: string) =>
      s.trim().toLowerCase().replace(/\s+/g, ' ');
    const ok = norm(typingInput) === norm(currentQuestion.correctAnswer);
    setIsCurrentCorrect(ok);
    setAnsweredCurrent(true);
    if (ok) {
      setCorrectCount((c) => c + 1);
    } else {
      setWrongVocabs((prev) => [...prev, currentQuestion.vocab]);
    }
    speakEnglish(currentQuestion.vocab.word, 0.9);
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 >= questions.length) {
      setQuizFinished(true);
    } else {
      setQIndex((i) => i + 1);
      setSelectedChoice(null);
      setTypingInput('');
      setAnsweredCurrent(false);
      setIsCurrentCorrect(false);
      setShowHint(false);
    }
  };

  const accuracy =
    questions.length > 0
      ? Math.round((correctCount / questions.length) * 100)
      : 0;

  const handleSubmitVocabScore = async () => {
    if (!studentName.trim()) return;
    setSubmittingSheet(true);
    const wrongWords =
      wrongVocabs.length > 0
        ? wrongVocabs.map((v) => v.word).join(', ')
        : '없음';
    const modeLabel =
      quizMode === 'en-to-ko'
        ? '뜻 4지선다'
        : quizMode === 'ko-to-en-choice'
        ? '영어 4지선다'
        : '스펠링 직접 입력';

    const res = await submitHomeworkToGoogleSheet(
      lesson.homeworkConfig?.googleSheetWebhookUrl,
      {
        submittedAt: new Date().toISOString(),
        certificationStage: 'vocab_quiz',
        sessionLabel: `중요 단어 퀴즈 인증 (${modeLabel})`,
        classCode: lesson.homeworkConfig?.classCode || 'M2',
        studentName: studentName.trim(),
        lessonTitle: lesson.title,
        youtubeId: lesson.youtubeId,
        listeningCompleted: false,
        heardCoreCount: masteredIds.size,
        totalCoreCount: vocabulary.length,
        videoProgressPercent:
          vocabulary.length > 0
            ? Math.round((masteredIds.size / vocabulary.length) * 100)
            : 0,
        quizScore: correctCount,
        quizTotal: questions.length,
        quizAccuracyPercent: accuracy,
        wrongQuizDetails: wrongWords,
        recordedCount: null,
        totalRecordTargets: 0,
        avgSpeechMatchPercent: null,
        studentNote: `단어 퀴즈 (${modeLabel}) · 암기 체크 ${masteredIds.size}/${vocabulary.length}`,
      }
    );
    setSheetResult(res);
    setSubmittingSheet(false);
  };

  const handleCopyVocabSummary = async () => {
    const wrongWords =
      wrongVocabs.length > 0
        ? wrongVocabs.map((v) => v.word).join(', ')
        : '없음';
    const text = `[유튜브 리스닝 단어 퀴즈 결과]
- 이름: ${studentName.trim() || '(이름 미입력)'}
- 수업: ${lesson.title}
- 점수: ${correctCount} / ${questions.length} (${accuracy}%)
- 틀린 단어: ${wrongWords}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      // Ignore
    }
  };

  if (vocabulary.length === 0) {
    return (
      <div className="max-w-3xl mx-auto my-16 p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-3">
        <h2 className="text-2xl font-bold text-white">등록된 중요 단어가 없습니다</h2>
        <p className="text-slate-400">
          상단의 [제작 모드] → [중요 단어 편집]에서 영상 핵심 단어를 추가해 주세요.
        </p>
      </div>
    );
  }

  return (
    <div
      className={
        embedded
          ? 'space-y-6'
          : 'max-w-5xl mx-auto px-4 md:px-8 py-6 md:py-8 space-y-6'
      }
    >
      {/* Top Banner & Mode Switcher */}
      <section className="rounded-3xl bg-slate-900/95 border border-emerald-500/30 p-5 md:p-6 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5" />
              영상 필수 어휘 {vocabulary.length}개 · 암기 완료{' '}
              {masteredIds.size}/{vocabulary.length}
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              중요 단어 학습 & 단어 퀴즈
            </h1>
            <p className="text-xs md:text-sm text-slate-400">
              {lesson.title} 속 꼭 알아야 할 중2 핵심 단어와 숙어를 먼저 익히고 퀴즈로 점검하세요!
            </p>
          </div>

          <div className="inline-flex p-1.5 rounded-2xl bg-slate-950 border border-slate-800 gap-1">
            <button
              type="button"
              onClick={() => setTab('study')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-extrabold text-sm transition ${
                tab === 'study'
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>단어 암기장</span>
            </button>
            <button
              type="button"
              onClick={() => startQuiz(quizMode)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-extrabold text-sm transition ${
                tab === 'quiz'
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Trophy className="w-4 h-4" />
              <span>단어 퀴즈</span>
            </button>
          </div>
        </div>

        {/* Mastery Progress Bar */}
        <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-300"
            style={{
              width: `${Math.round(
                (masteredIds.size / vocabulary.length) * 100
              )}%`,
            }}
          />
        </div>
      </section>

      {/* ==================== TAB 1: STUDY (FLASHCARDS / GRID) ==================== */}
      {tab === 'study' && (
        <div className="space-y-5">
          {/* Study Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800 gap-1">
              <button
                type="button"
                onClick={() => setStudyView('flashcard')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs md:text-sm font-bold transition ${
                  studyView === 'flashcard'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Layers className="w-4 h-4" />
                플래시카드
              </button>
              <button
                type="button"
                onClick={() => setStudyView('grid')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs md:text-sm font-bold transition ${
                  studyView === 'grid'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Grid className="w-4 h-4" />
                전체 한눈에 보기
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setUnmasteredOnly((v) => !v);
                  setCardIndex(0);
                  setFlipped(false);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs md:text-sm font-bold border transition ${
                  unmasteredOnly
                    ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {unmasteredOnly
                  ? `모르는 단어만 보는 중 (${studyList.length})`
                  : `모르는 단어만 보기 (${vocabulary.length - masteredIds.size})`}
              </button>

              <button
                type="button"
                onClick={() => startQuiz('en-to-ko')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs md:text-sm transition shadow"
              >
                <span>바로 단어 퀴즈 도전</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {studyList.length === 0 ? (
            <div className="rounded-3xl bg-emerald-500/10 border border-emerald-400/40 p-10 text-center space-y-4">
              <div className="text-2xl font-extrabold text-emerald-300">
                🎉 모든 단어를 다 외웠어요!
              </div>
              <p className="text-slate-300">
                이제 단어 퀴즈로 실력을 테스트해 볼까요?
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setUnmasteredOnly(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm"
                >
                  전체 단어 다시 보기
                </button>
                <button
                  type="button"
                  onClick={() => startQuiz('en-to-ko')}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm"
                >
                  단어 퀴즈 시작하기 →
                </button>
              </div>
            </div>
          ) : studyView === 'flashcard' && currentCard ? (
            <div className="space-y-5">
              {/* Large Interactive Flip Flashcard */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setFlipped((f) => !f)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setFlipped((f) => !f);
                  }
                }}
                className={`rounded-3xl border-2 p-7 md:p-12 min-h-[340px] flex flex-col justify-between cursor-pointer transition-all shadow-2xl select-none ${
                  flipped
                    ? 'bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/60 border-emerald-400/70'
                    : 'bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/50 border-sky-400/50 hover:border-sky-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-slate-950/80 border border-slate-700 text-xs font-mono font-bold text-slate-300">
                      {cardIndex + 1} / {studyList.length}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-sky-500/20 text-sky-200 text-xs font-extrabold">
                      {currentCard.partOfSpeech}
                    </span>
                    {masteredIds.has(currentCard.id) && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-extrabold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        외웠어요
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakEnglish(currentCard.word, 0.85);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs md:text-sm transition shadow"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>발음 듣기</span>
                  </button>
                </div>

                {/* Card Center Content */}
                <div className="my-6 text-center space-y-4">
                  <div className="text-4xl md:text-6xl font-extrabold text-white tracking-tight">
                    {currentCard.word}
                  </div>
                  {currentCard.phonetic && (
                    <div className="text-base md:text-xl text-sky-300 font-medium">
                      {currentCard.phonetic}
                    </div>
                  )}

                  {flipped ? (
                    <div className="pt-4 space-y-4 border-t border-slate-800/80 max-w-2xl mx-auto">
                      <div className="text-2xl md:text-4xl font-extrabold text-emerald-300">
                        {currentCard.meaning}
                      </div>
                      {currentCard.example && (
                        <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 text-left space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-amber-300">
                              🎬 영상 속 실제 대사
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                speakEnglish(currentCard.example, 0.85);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-bold"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              예문 듣기
                            </button>
                          </div>
                          <p className="text-base md:text-lg font-bold text-white">
                            “{currentCard.example}”
                          </p>
                          <p className="text-sm text-slate-400">
                            {currentCard.exampleKorean}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="pt-4 text-sm md:text-base text-slate-400">
                      👆 카드를 클릭하면 뜻과 영상 속 실제 대사가 나타납니다
                    </p>
                  )}
                </div>

                <div className="text-center text-xs text-slate-500">
                  {flipped ? '다시 클릭하면 앞면(영어만)으로' : '앞면 · 영어 단어'}
                </div>
              </div>

              {/* Flashcard Navigation & Mastery Button */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setCardIndex(
                      (i) => (i - 1 + studyList.length) % studyList.length
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-sm transition"
                >
                  <ChevronLeft className="w-5 h-5" />
                  이전 단어
                </button>

                <button
                  type="button"
                  onClick={() => toggleMastered(currentCard.id)}
                  className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl font-extrabold text-sm md:text-base border-2 transition ${
                    masteredIds.has(currentCard.id)
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-emerald-400'
                  }`}
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>
                    {masteredIds.has(currentCard.id)
                      ? '✓ 외웠어요 (클릭 시 해제)'
                      : '이 단어 외웠어요 체크'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setCardIndex((i) => (i + 1) % studyList.length);
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm transition"
                >
                  다음 단어
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          ) : (
            /* Grid View */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {studyList.map((item, idx) => {
                const mastered = masteredIds.has(item.id);
                return (
                  <article
                    key={item.id}
                    className={`rounded-2xl bg-slate-900/95 border-2 p-5 space-y-3 transition ${
                      mastered
                        ? 'border-emerald-400/50 bg-emerald-500/[0.04]'
                        : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-mono text-slate-500">
                            #{idx + 1}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 text-xs font-bold">
                            {item.partOfSpeech}
                          </span>
                        </div>
                        <h3 className="text-2xl font-extrabold text-white">
                          {item.word}
                        </h3>
                        {item.phonetic && (
                          <div className="text-xs text-slate-400 mt-0.5">
                            {item.phonetic}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => speakEnglish(item.word, 0.85)}
                          className="p-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 transition"
                          title="단어 발음 듣기"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleMastered(item.id)}
                          className={`p-2 rounded-xl border transition ${
                            mastered
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                              : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-emerald-300'
                          }`}
                          title="암기 완료 체크"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="text-lg font-extrabold text-emerald-300">
                      {item.meaning}
                    </div>

                    {item.example && (
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1">
                        <p className="text-sm font-semibold text-slate-100">
                          “{item.example}”
                        </p>
                        <p className="text-xs text-slate-400">
                          {item.exampleKorean}
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: VOCAB QUIZ ==================== */}
      {tab === 'quiz' && (
        <div className="space-y-5">
          {/* Quiz Type Switcher */}
          <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => startQuiz('en-to-ko')}
                className={`px-3.5 py-2 rounded-xl text-xs md:text-sm font-extrabold transition ${
                  quizMode === 'en-to-ko'
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                뜻 맞추기 (4지선다)
              </button>
              <button
                type="button"
                onClick={() => startQuiz('ko-to-en-choice')}
                className={`px-3.5 py-2 rounded-xl text-xs md:text-sm font-extrabold transition ${
                  quizMode === 'ko-to-en-choice'
                    ? 'bg-sky-500 text-slate-950 shadow'
                    : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                영어 단어 맞추기 (4지선다)
              </button>
              <button
                type="button"
                onClick={() => startQuiz('ko-to-en-typing')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs md:text-sm font-extrabold transition ${
                  quizMode === 'ko-to-en-typing'
                    ? 'bg-violet-500 text-white shadow'
                    : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                <Keyboard className="w-4 h-4" />
                스펠링 직접 입력
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {vocabulary.length > 10 && (
                <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => startQuiz(quizMode, undefined, '10')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                      quizCountOption === '10'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    10문항 빠르게
                  </button>
                  <button
                    type="button"
                    onClick={() => startQuiz(quizMode, undefined, 'all')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                      quizCountOption === 'all'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    전체 {vocabulary.length}문항
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => startQuiz(quizMode)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition"
              >
                <Shuffle className="w-3.5 h-3.5 text-sky-400" />
                새로 섞기
              </button>
            </div>
          </div>

          {!quizFinished && currentQuestion ? (
            <div className="rounded-3xl bg-slate-900/95 border border-slate-800 p-6 md:p-8 space-y-6 shadow-2xl">
              {/* Progress Header */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs md:text-sm font-bold">
                  <span className="text-amber-300">
                    단어 퀴즈 {qIndex + 1} / {questions.length}
                  </span>
                  <span className="text-emerald-300 font-mono">
                    현재 정답 {correctCount}개
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-950 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{
                      width: `${Math.round(
                        ((qIndex + (answeredCurrent ? 1 : 0)) /
                          questions.length) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Question Prompt */}
              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-6 md:p-8 text-center space-y-4">
                <div className="flex items-center justify-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-slate-800 text-sky-300 text-xs font-extrabold">
                    {currentQuestion.vocab.partOfSpeech}
                  </span>
                  {quizMode === 'en-to-ko' && (
                    <button
                      type="button"
                      onClick={() =>
                        speakEnglish(currentQuestion.vocab.word, 0.85)
                      }
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 text-xs font-bold transition"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      발음 듣기
                    </button>
                  )}
                </div>

                {quizMode === 'en-to-ko' ? (
                  <>
                    <div className="text-4xl md:text-5xl font-extrabold text-white tracking-tight">
                      {currentQuestion.vocab.word}
                    </div>
                    {currentQuestion.vocab.phonetic && (
                      <div className="text-sm md:text-base text-slate-400">
                        {currentQuestion.vocab.phonetic}
                      </div>
                    )}
                    {!showHint && currentQuestion.vocab.example ? (
                      <button
                        type="button"
                        onClick={() => setShowHint(true)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-slate-400 hover:text-amber-300 transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        영상 대사 힌트 보기
                      </button>
                    ) : (
                      currentQuestion.vocab.example && (
                        <p className="text-sm md:text-base text-amber-200/90 italic">
                          “{currentQuestion.vocab.example}”
                        </p>
                      )
                    )}
                  </>
                ) : (
                  <>
                    <div className="text-2xl md:text-4xl font-extrabold text-emerald-300">
                      {currentQuestion.vocab.meaning}
                    </div>
                    {currentQuestion.blankedExample && (
                      <div className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 text-sm md:text-lg font-bold text-slate-200">
                        “{currentQuestion.blankedExample}”
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Answer Input Area */}
              {quizMode === 'ko-to-en-typing' ? (
                <form onSubmit={handleSubmitTyping} className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      disabled={answeredCurrent}
                      value={typingInput}
                      onChange={(e) => setTypingInput(e.target.value)}
                      placeholder="영어 단어 또는 숙어를 입력하세요..."
                      autoFocus
                      className="flex-1 rounded-2xl bg-slate-950 border-2 border-slate-700 focus:border-violet-400 px-5 py-4 text-lg md:text-xl font-bold text-white outline-none disabled:opacity-70"
                    />
                    {!answeredCurrent && (
                      <button
                        type="submit"
                        disabled={!typingInput.trim()}
                        className="px-6 py-4 rounded-2xl bg-violet-500 hover:bg-violet-400 disabled:opacity-40 text-white font-extrabold text-base transition"
                      >
                        정답 확인
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = selectedChoice === opt;
                    const isCorrectOpt = opt === currentQuestion.correctAnswer;

                    let style =
                      'bg-slate-950 border-slate-800 text-slate-100 hover:border-sky-400 hover:bg-slate-800/80';
                    if (answeredCurrent) {
                      if (isCorrectOpt) {
                        style =
                          'bg-emerald-500/20 border-emerald-400 text-emerald-100 shadow-lg';
                      } else if (isSelected && !isCorrectOpt) {
                        style = 'bg-rose-500/20 border-rose-400 text-rose-200';
                      } else {
                        style =
                          'bg-slate-950/50 border-slate-800/60 text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={answeredCurrent}
                        onClick={() => handleSelectOption(opt)}
                        className={`flex items-center justify-between gap-3 p-4 md:p-5 rounded-2xl border-2 text-left font-bold text-base md:text-xl transition ${style}`}
                      >
                        <span>{opt}</span>
                        {answeredCurrent && isCorrectOpt && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        )}
                        {answeredCurrent && isSelected && !isCorrectOpt && (
                          <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Feedback & Next Button */}
              {answeredCurrent && (
                <div
                  className={`rounded-2xl p-4 md:p-5 border flex flex-wrap items-center justify-between gap-4 ${
                    isCurrentCorrect
                      ? 'bg-emerald-500/10 border-emerald-400/40'
                      : 'bg-rose-500/10 border-rose-400/40'
                  }`}
                >
                  <div className="space-y-1">
                    <div
                      className={`font-extrabold text-base md:text-lg ${
                        isCurrentCorrect ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {isCurrentCorrect
                        ? '🎉 정답입니다!'
                        : `✗ 아쉽네요! 정답은 "${currentQuestion.correctAnswer}"입니다.`}
                    </div>
                    <p className="text-xs md:text-sm text-slate-300">
                      {currentQuestion.vocab.word} ={' '}
                      {currentQuestion.vocab.meaning} (
                      {currentQuestion.vocab.exampleKorean})
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm md:text-base transition"
                  >
                    <span>
                      {qIndex + 1 >= questions.length
                        ? '결과 보기'
                        : '다음 문제'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Quiz Finished Summary + Wrong Words Retry + Google Sheets Cert */
            <div className="rounded-3xl bg-slate-900/95 border border-emerald-400/40 p-6 md:p-8 space-y-6 shadow-2xl">
              <div className="text-center space-y-2">
                <div className="w-16 h-16 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center mx-auto shadow-lg">
                  <Trophy className="w-9 h-9" />
                </div>
                <h2 className="text-2xl md:text-3xl font-extrabold text-white">
                  단어 퀴즈 완료! {correctCount} / {questions.length} ({accuracy}%)
                </h2>
                <p className="text-sm md:text-base text-slate-300">
                  {accuracy === 100
                    ? '완벽해요! 이제 영상 리스닝이 훨씬 잘 들릴 거예요!'
                    : accuracy >= 80
                    ? '아주 잘했어요! 틀린 단어만 한 번 더 복습해 볼까요?'
                    : '좋아요! 틀린 단어를 다시 시험 보며 완전히 내 것으로 만들어요!'}
                </p>
              </div>

              {/* Wrong Words Review List */}
              {wrongVocabs.length > 0 && (
                <div className="rounded-2xl bg-rose-500/10 border border-rose-400/30 p-4 md:p-5 space-y-3">
                  <div className="text-sm font-extrabold text-rose-300">
                    📌 꼭 복습할 틀린 단어 ({wrongVocabs.length}개)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {wrongVocabs.map((v) => (
                      <div
                        key={v.id}
                        className="rounded-xl bg-slate-950/90 border border-slate-800 p-3 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-extrabold text-white">
                            {v.word}
                          </div>
                          <div className="text-xs text-emerald-300">
                            {v.meaning}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => speakEnglish(v.word, 0.85)}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Retry & Move to Homework Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                {wrongVocabs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => startQuiz(quizMode, wrongVocabs)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-sm transition shadow"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>틀린 단어만 다시 시험 ({wrongVocabs.length}개)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startQuiz(quizMode)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-700 transition"
                >
                  <Shuffle className="w-4 h-4 text-sky-400" />
                  <span>전체 다시 도전</span>
                </button>
                {onGoToHomework && (
                  <button
                    type="button"
                    onClick={onGoToHomework}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-extrabold text-sm transition shadow"
                  >
                    <span>과제 미션으로 이동</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Optional Google Sheets Certification */}
              <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 md:p-5 space-y-3">
                <div className="text-xs md:text-sm font-extrabold text-sky-300">
                  선생님께 단어 퀴즈 점수 인증하기
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2.5">
                    <User className="w-4 h-4 text-sky-400" />
                    <input
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="학생 이름 입력"
                      className="bg-transparent text-sm font-bold text-white outline-none w-36"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!studentName.trim() || submittingSheet}
                    onClick={handleSubmitVocabScore}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-extrabold text-sm transition"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {submittingSheet ? '전송 중...' : '단어 퀴즈 인증 제출'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyVocabSummary}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs md:text-sm border border-slate-700 transition"
                  >
                    {copiedSummary ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span>복사됨!</span>
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="w-4 h-4 text-sky-400" />
                        <span>결과 요약 복사</span>
                      </>
                    )}
                  </button>
                </div>
                {sheetResult && (
                  <p className="text-xs font-bold text-emerald-300">
                    ✓ {sheetResult.message}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
