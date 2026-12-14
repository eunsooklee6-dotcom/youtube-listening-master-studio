export function buildAiAnalysisPrompt(params: {
  youtubeUrl: string;
  transcript: string;
  targetGrade?: string;
}): string {
  const grade = params.targetGrade?.trim() || '한국 중학교 2학년';
  const urlLine =
    params.youtubeUrl.trim() || '(유튜브 URL 미입력 — 그대로 유지)';
  const transcriptText =
    params.transcript.trim() ||
    '[여기에 유튜브 영상 전체 자막(스크립트)을 붙여넣어 주세요]';

  return `너는 20년 경력의 한국 중학교 영어 교육 전문가이자 리스닝 교재 저자야.
아래 유튜브 영상의 **전체 자막을 빠짐없이 처음부터 끝까지 문장 단위(\`transcript\` 배열)**로 시간 순서대로 정리하고, 그중 **${grade} 핵심 문법이 포함된 문장에만** 문법 태그·공식·하이라이트·해설을 달아줘.
또한 영상 내용과 핵심 문법을 점검할 수 있는 **빈칸 리스닝/문법 퀴즈 6문항(\`quizzes\`)**도 함께 만들어줘.

[대상 영상 정보]
- YouTube URL: ${urlLine}
- 학습 대상: ${grade} (자막 없이 영화/미드 전체 대본 리스닝 수업용)

[작성 규칙]
1. **전체 대본 빠짐없이 정리 (\`transcript\` 배열)**:
   - 특정 구간만 자르지 말고, 자막의 처음부터 끝까지 모든 대사를 자연스러운 문장(또는 한 화자의 발화) 단위로 빠짐없이 배열에 담을 것.
   - 각 원소는 \`id\`, \`start\`(시작 초, 숫자), \`end\`(종료 초, 숫자), \`speaker\`(화자명), \`english\`(원문 영어 대사), \`korean\`(자연스러운 한국어 의역), \`isCoreGrammar\`(boolean)를 반드시 포함할 것.
   - 자막에 타임스탬프가 있으면 정확한 초(number)로 변환하고, 없으면 대화 흐름과 말 속도에 맞춰 합리적인 시작/종료 초를 순서대로 배치할 것(\`end > start\`).
2. **핵심 문법 태깅 (\`isCoreGrammar: true\`)**:
   - 일반 대화 문장은 \`isCoreGrammar: false\`로 두고, 문법 관련 필드는 생략할 것.
   - 중등 핵심 문법(주격/목적격 관계대명사, 상관접속사 either/neither/both, 현재완료 경험/계속/완료, 최상급/비교급, be supposed to, 수동태, to부정사/동명사, 접속사 when/if/that, 부정문 either 등)이 명확히 드러나는 문장(보통 4~10문장 내외)에만 \`isCoreGrammar: true\`를 지정하고 아래 필드를 채울 것:
     * \`grammarTag\`: 핵심 문법명 (예: "주격 관계대명사")
     * \`grammarFormula\`: 한눈에 보는 문법 공식
     * \`grammarExplanation\`: 중학생 눈높이의 명쾌한 한국어 해설 1~2문장
     * \`grammarHighlights\`: \`english\` 문장 안에 **토씨 하나 틀리지 않고 정확히 일치하는** 하이라이트 구문 배열 (\`phrase\`, \`label\`, \`color\`)
   - \`linkingPoints\`는 핵심 문법 문장이든 일반 문장이든 원어민의 연음(Linking), 탈락(Elision), 약화(Reduction), Flap T 때문에 한국 중학생이 못 알아듣기 쉬운 대사에 자유롭게 추가할 것.
3. **중요 단어·숙어 20~25개 (\`vocabulary\` 배열)**:
   - 영상 대사에 실제로 나오는 중등 핵심 단어·숙어 20~25개를 넉넉히 뽑아 \`word\`, \`phonetic\`(발음기호 + 한글 발음), \`partOfSpeech\`(품사), \`meaning\`(핵심 한국어 뜻), \`example\`(영상 속 실제 대사), \`exampleKorean\`(해석), \`lineId\`로 구성할 것.
4. **확인 퀴즈 6문항 (\`quizzes\` 배열)**:
   - \`type\`은 \`"blank"\`(리스닝 빈칸/표현) 3문항 + \`"grammar"\`(핵심 문법) 3문항으로 구성.
   - 각 문항의 \`lineId\`를 해당 대사의 \`transcript[].id\`와 연결하고, 4지선다(\`options\` 4개, \`answerIndex\` 0~3)와 친절한 해설을 작성할 것.
5. **출력 형식**: 다른 설명 없이 아래 JSON 스키마 규격에 100% 일치하는 **순수 JSON 코드블록 하나만** 출력할 것.

\`\`\`json
{
  "schemaVersion": "2.0",
  "title": "수업 제목",
  "subtitle": "에피소드 또는 영상 부제",
  "targetGrade": "${grade} 핵심 문법 · 전체 대본 리스닝",
  "youtubeUrl": "${params.youtubeUrl.trim() || 'https://www.youtube.com/watch?v=VIDEO_ID'}",
  "transcript": [
    {
      "id": "line-01",
      "start": 2,
      "end": 6,
      "speaker": "Monica",
      "english": "You were supposed to wear a costume.",
      "korean": "너 코스튬 입기로 되어 있었잖아.",
      "isCoreGrammar": true,
      "grammarTag": "be supposed to",
      "grammarFormula": "be supposed to + 동사원형 (~하기로 되어 있다)",
      "grammarExplanation": "과거형 were supposed to는 원래 ~하기로 되어 있었는데 하지 않았을 때 씁니다.",
      "grammarHighlights": [
        {
          "phrase": "were supposed to wear",
          "label": "be supposed to",
          "color": "rose"
        }
      ],
      "linkingPoints": [
        {
          "written": "supposed to",
          "spoken": "서포스투 [sə-poʊs-tə]",
          "tip": "d와 t가 겹치며 d가 탈락해 '서포스투'로 이어집니다."
        }
      ]
    },
    {
      "id": "line-02",
      "start": 6,
      "end": 9,
      "speaker": "Rachel",
      "english": "Oh, really?",
      "korean": "어, 정말?",
      "isCoreGrammar": false
    }
  ],
  "vocabulary": [
    {
      "id": "vocab-01",
      "word": "costume",
      "phonetic": "[ˈkɑːstuːm] 코스튬",
      "partOfSpeech": "명사",
      "meaning": "의상, 분장복",
      "example": "You were supposed to wear a costume.",
      "exampleKorean": "너 코스튬 입기로 되어 있었잖아.",
      "lineId": "line-01"
    }
  ],
  "quizzes": [
    {
      "id": "quiz-1",
      "type": "grammar",
      "lineId": "line-01",
      "question": "[문법] 질문 문장",
      "sentence": "빈칸 포함 예문 ( _____ )",
      "options": ["보기1", "보기2", "보기3", "보기4"],
      "answerIndex": 0,
      "explanation": "정답 해설"
    }
  ]
}
\`\`\`
(참고: grammarHighlights.color는 "sky" | "amber" | "emerald" | "rose" | "violet" 중 하나를 사용하세요.)

[유튜브 전체 자막 원문]
${transcriptText}`;
}
