import type { LessonData } from '../types/lesson';

/**
 * Friends Season 5, Episode 15 — "The One With The Girl Who Hits Joey"
 * YouTube ID: 3kQ_lHu0Ue4 (Duration 3:47)
 * Full chronological transcript synced with YouTube timestamps (0:00–3:45).
 */
export const FRIENDS_KATIE_PRESET: LessonData = {
  schemaVersion: '2.0',
  id: 'friends-s05e15-girl-who-hits-joey',
  title: 'Friends 조이를 때리는 여자친구 (Katie 편)',
  subtitle: 'The One With The Girl Who Hits Joey (S5 E15)',
  targetGrade: '중학교 2학년 핵심 문법 · 전체 대본 리스닝',
  youtubeUrl: 'https://www.youtube.com/watch?v=3kQ_lHu0Ue4',
  youtubeId: '3kQ_lHu0Ue4',
  transcript: [
    // 0:00–0:20 Intro: Katie meets everyone
    {
      id: 'k-line-01',
      start: 0.0,
      end: 7.0,
      speaker: 'Joey & Katie',
      english:
        'Oh, hey Katie! Everyone, this is Katie. — Hi! — So, are you ready to go? — Yeah, I just gotta run to the bathroom. — Oh, sure, right back there.',
      korean:
        '오, 안녕 케이티! 다들, 여기는 케이티야. — 안녕! — 자, 갈 준비됐어? — 응, 화장실만 잠깐 다녀올게. — 아 물론이지, 바로 저 뒤쪽이야.',
      isCoreGrammar: false,
    },
    {
      id: 'k-line-02',
      start: 7.0,
      end: 15.5,
      speaker: 'Katie & Joey',
      english:
        'Hey, where are we going to lunch? — I was thinking maybe Chinese food? — Oh, I love Chinese! How did you know I love Chinese?!',
      korean:
        '저기, 우리 점심 어디로 먹으러 가? — 중식 어떨까 생각 중이었는데? — 우와, 나 중식 완전 좋아해! 내가 중식 좋아하는 거 어떻게 알았어?!',
      isCoreGrammar: false,
      linkingPoints: [
        {
          written: 'where are we going to',
          spoken: '웨얼위 거너 [wɛər-ər wi ɡʌ-nə]',
          tip: 'where are가 빠르게 이어지고 going to가 축약되어 "거너"처럼 들립니다.',
        },
      ],
    },
    {
      id: 'k-line-03',
      start: 15.5,
      end: 22.0,
      speaker: 'Rachel',
      english:
        'She is so cute! You could fit her right in your little pocket.',
      korean:
        '그녀 진짜 귀엽다! 네 작은 주머니 속에 쏙 들어갈 수 있겠어.',
      isCoreGrammar: false,
      linkingPoints: [
        {
          written: 'fit her',
          spoken: '피러 [fɪ-ɾər]',
          tip: 'her의 h가 약화되어 탈락하고, fit의 t가 모음 사이에서 부드럽게 굴러 "피러"처럼 들립니다.',
        },
      ],
    },
    {
      id: 'k-line-04',
      start: 22.0,
      end: 30.5,
      speaker: 'Joey & Monica',
      english:
        "I don't know. I mean, I like her a lot, and she's really nice, but... — But what?",
      korean:
        '글쎄, 내 말은 나도 케이티를 엄청 좋아하고 정말 착하긴 한데... — 뭐가?',
      isCoreGrammar: false,
    },
    {
      id: 'k-line-05',
      start: 30.5,
      end: 39.5,
      speaker: 'Joey & Monica',
      english:
        "She keeps punching me! — In that cute, little, sweet way she just did! — It's a lot harder than it looks!",
      korean:
        '그녀가 나를 자꾸 때려! — 방금 했던 것처럼 귀엽고 작고 사랑스러운 방식으로? — 보기보다 훨씬 세다고!',
      isCoreGrammar: true,
      grammarTag: 'keep + -ing & 비교급 강조 (a lot)',
      grammarFormula: 'keep + 동사원형-ing (계속 ~하다) / a lot + 비교급 (훨씬 더 ~한)',
      grammarExplanation:
        '동사 keep 뒤에 동명사(-ing)가 오면 "계속해서 ~하다"라는 뜻이 됩니다. 또한 비교급(harder) 앞의 a lot은 "훨씬"이라고 비교급을 강조해 줍니다(very는 불가).',
      grammarHighlights: [
        {
          phrase: 'keeps punching',
          label: 'keep + -ing (계속 ~하다)',
          color: 'sky',
        },
        {
          phrase: 'a lot harder than it looks',
          label: '비교급 강조 a lot',
          color: 'amber',
        },
      ],
      linkingPoints: [
        {
          written: 'than it looks',
          spoken: '대닛 룩스 [ðə-nɪt lʊks]',
          tip: 'than과 it이 자연스럽게 연음되어 "대닛"처럼 한 단어처럼 들립니다.',
        },
      ],
    },
    {
      id: 'k-line-06',
      start: 39.5,
      end: 46.5,
      speaker: 'Joey & Monica',
      english:
        "She's hurting me! — I know what you need. You need a bodyguard!",
      korean:
        '진짜 아프다고! — 네게 뭐가 필요한지 알겠다. 넌 보디가드가 필요해!',
      isCoreGrammar: true,
      grammarTag: '관계대명사 what (~하는 것)',
      grammarFormula: 'what + 주어 + 동사 (~하는 것)',
      grammarExplanation:
        '선행사를 포함한 관계대명사 what은 "~하는 것"이라는 명사절을 이끌며, 여기서는 동사 know의 목적어로 쓰였습니다("네가 필요로 하는 것").',
      grammarHighlights: [
        {
          phrase: 'what you need',
          label: '관계대명사 what (~하는 것)',
          color: 'violet',
        },
      ],
      linkingPoints: [
        {
          written: 'what you need',
          spoken: '와츄 니드 [wʌ-tʃu niːd]',
          tip: 'what의 t와 you의 y가 만나 구개음화되며 "와츄"로 발음됩니다.',
        },
      ],
    },
    {
      id: 'k-line-07',
      start: 46.5,
      end: 54.5,
      speaker: 'Monica & Chandler',
      english:
        "Hey, Ross, what is Ben doing after preschool? — Joey is having a problem with a little girl who's beating him up.",
      korean:
        '야 로스, 벤이 유치원 끝나고 뭐 해? — 조이가 자기보다 작은 여자애한테 두들겨 맞는 중이거든.',
      isCoreGrammar: true,
      grammarTag: '주격 관계대명사 who & 현재진행형',
      grammarFormula: '선행사(사람) + who + 동사 ~',
      grammarExplanation:
        '"a little girl"이라는 사람 선행사를 주격 관계대명사 who가 받아서 "자기를 때리는 어린 여자아이"로 꾸며주고 있습니다.',
      grammarHighlights: [
        {
          phrase: "a little girl who's beating him up",
          label: '주격 관계대명사 who',
          color: 'sky',
        },
      ],
    },
    {
      id: 'k-line-08',
      start: 54.5,
      end: 62.5,
      speaker: 'Rachel',
      english:
        "Aww, Joey, come here. Look, honey, I know this must be really, really difficult for you, and I— Oh, I'm sorry. Am I hurting you?",
      korean:
        '어구 조이, 이리 와 봐. 자기야, 이게 너한테 정말 많이 힘들 거라는 거 알아, 근데— (조이 팔을 살짝 톡 치며) 어머 미안해. 내가 너 아프게 했니?',
      isCoreGrammar: false,
      linkingPoints: [
        {
          written: 'must be',
          spoken: '머스 비 [mʌs biː]',
          tip: 'must 끝의 t가 뒤의 자음 b 앞에서 탈락해 "머스 비"처럼 들립니다.',
        },
        {
          written: 'hurting you',
          spoken: '허링 유 / 허팅 유',
          tip: '아프게 하고 있는지 장난스럽게 묻는 억양에 집중해 들어보세요.',
        },
      ],
    },

    // 1:01–1:24 Breadstick fangs & laughing
    {
      id: 'k-line-09',
      start: 62.5,
      end: 69.5,
      speaker: 'Katie',
      english: "You were so funny with that waiter! You're such a nut!",
      korean: '방금 웨이터한테 한 거 진짜 웃겼어! 너 완전 엉뚱하구나!',
      isCoreGrammar: false,
    },
    {
      id: 'k-line-10',
      start: 69.5,
      end: 81.0,
      speaker: 'Joey & Katie',
      english:
        "You know, breadstick fangs are always funny. — No, you make them funny. You're the funny one!",
      korean:
        '있잖아, 브레드스틱 송곳니 장난은 언제나 웃기지. — 아니야, 네가 하니까 웃긴 거야. 네가 웃긴 거지!',
      isCoreGrammar: true,
      grammarTag: '사역동사/5형식 make + 목적어 + 형용사',
      grammarFormula: 'make + 목적어 + 형용사 (~을 ...하게 만들다)',
      grammarExplanation:
        '5형식 동사 make 뒤에 목적어(them)와 목적격 보어로 형용사(funny)가 와서 "그것들을 재미있게 만들다"라는 뜻이 됩니다.',
      grammarHighlights: [
        {
          phrase: 'make them funny',
          label: '5형식 make + O + 형용사',
          color: 'rose',
        },
      ],
    },

    // 1:25–1:54 Joey tries to talk to Katie seriously
    {
      id: 'k-line-11',
      start: 84.5,
      end: 92.5,
      speaker: 'Joey',
      english:
        'Look, Katie, listen, we need to talk. Okay? Look, I like you, I really do. I like you a lot.',
      korean:
        '있잖아, 케이티, 들어봐. 우리 얘기 좀 해야 해. 알겠지? 나 너 좋아해, 정말로 엄청 좋아해.',
      isCoreGrammar: false,
      linkingPoints: [
        {
          written: 'need to talk',
          spoken: '니투 토크 [niː-tə tɔːk]',
          tip: 'need의 d와 to의 t가 겹치며 한 번에 연결되어 발음됩니다.',
        },
      ],
    },
    {
      id: 'k-line-12',
      start: 92.5,
      end: 101.0,
      speaker: 'Joey',
      english:
        "Okay, but sometimes when you playfully punch me like that, it feels like someone's hitting me with a very tiny, but very real bat!",
      korean:
        '그런데 가끔 네가 그렇게 장난스럽게 날 때릴 때면, 누군가가 아주 작지만 진짜 야구방망이로 날 때리는 것 같은 느낌이 들어!',
      isCoreGrammar: true,
      grammarTag: '접속사 when & feel like + 절',
      grammarFormula: 'when + 주어 + 동사 (~할 때) / feel like + 주어 + 동사 (~인 것처럼 느껴지다)',
      grammarExplanation:
        '시간 부사절 when(~할 때)과 함께, 회화에서 자주 쓰는 "it feels like + 주어 + 동사(마치 ~한 것처럼 느껴진다)" 구문이 쓰였습니다.',
      grammarHighlights: [
        {
          phrase: 'when you playfully punch me',
          label: '시간 부사절 when',
          color: 'emerald',
        },
        {
          phrase: "it feels like someone's hitting me",
          label: 'feel like + 주어 + 동사',
          color: 'sky',
        },
      ],
    },
    {
      id: 'k-line-13',
      start: 101.0,
      end: 114.0,
      speaker: 'Katie & Joey',
      english:
        "Aww, like I could hurt you! Are you making fun of my size? — No, no! — Don't make fun of me because of my size!",
      korean:
        '어머, 내가 너를 다치게 할 수나 있겠어! 지금 내 키(덩치) 작다고 놀리는 거야? — 아니야, 아니야! — 내 키 작다고 놀리지 마!',
      isCoreGrammar: false,
      linkingPoints: [
        {
          written: 'making fun of',
          spoken: '메이킹 퍼너브 [meɪ-kɪŋ fʌ-nəv]',
          tip: 'fun 끝의 n과 of가 자연스럽게 이어져 "퍼너브(~을 놀리다)"로 들립니다.',
        },
        {
          written: 'because of my size',
          spoken: '비커저브 마이 사이즈',
          tip: '명사구(my size) 앞에서는 접속사 because가 아니라 전치사구 because of를 씁니다.',
        },
      ],
    },

    // 2:07–2:44 Joey wearing 6 sweaters for padding
    {
      id: 'k-line-14',
      start: 127.0,
      end: 136.5,
      speaker: 'Rachel & Joey',
      english:
        "You look... you look big! — Thanks, I've been working out! Hey, listen, is it obvious that I'm wearing six sweaters? — Yeah, but it's not obvious why.",
      korean:
        '너... 덩치가 커 보인다! — 고마워, 요즘 운동 좀 했거든! 야, 근데 나 스웨터 6개 껴입은 거 티 나? — 응, 티 나는데 왜 입었는진 모르겠네.',
      isCoreGrammar: true,
      grammarTag: '현재완료 진행형 (have been + -ing)',
      grammarFormula: 'have been + 동사-ing (과거부터 지금까지 계속 ~하고 있다)',
      grammarExplanation:
        '"I\'ve been working out"은 과거부터 지금까지 계속 운동을 해 오고 있다는 현재완료 진행형입니다.',
      grammarHighlights: [
        {
          phrase: "I've been working out",
          label: '현재완료 진행형',
          color: 'emerald',
        },
      ],
      linkingPoints: [
        {
          written: 'working out',
          spoken: '워킹아웃 [wɜːr-kɪŋ aʊt]',
          tip: 'work out은 "운동하다"라는 뜻의 필수 구동사입니다.',
        },
      ],
    },
    {
      id: 'k-line-15',
      start: 136.5,
      end: 142.0,
      speaker: 'Joey',
      english:
        "Well, look, I'm breaking up with Katie, so I had to put on some extra padding, you know?",
      korean:
        '있잖아, 나 케이티랑 헤어지려고 해서 완충재(보호대)를 좀 더 껴입어야 했어, 알지?',
      isCoreGrammar: false,
      linkingPoints: [
        {
          written: 'breaking up with',
          spoken: '브레이킹 업 윗',
          tip: 'break up with는 "~와 헤어지다"라는 뜻입니다.',
        },
      ],
    },
    {
      id: 'k-line-16',
      start: 142.0,
      end: 152.0,
      speaker: 'Joey',
      english:
        "I mean, if she hits me when she's happy, can you imagine how hard she's gonna hit me when I tell her I'm taking away the Joey love?",
      korean:
        '내 말은, 기분 좋을 때도 날 저렇게 때리는데, 내가 이제 조이의 사랑을 거둬들이겠다고 말하면 대체 얼마나 세게 때릴지 상상이 가?',
      isCoreGrammar: true,
      grammarTag: '간접의문문 (how + 부사 + 주어 + 동사)',
      grammarFormula: '의문사(how + 부사) + 주어 + 동사 (어순 주의!)',
      grammarExplanation:
        '동사 imagine의 목적어로 간접의문문이 왔습니다. "얼마나 세게"를 뜻하는 how hard 뒤에 반드시 [주어(she) + 동사(is gonna hit)]의 평서문 어순이 옵니다!',
      grammarHighlights: [
        {
          phrase: "how hard she's gonna hit me",
          label: '간접의문문 어순',
          color: 'amber',
        },
      ],
      linkingPoints: [
        {
          written: "she's gonna",
          spoken: '쉬즈 거너 [ʃiːz ɡʌ-nə]',
          tip: 'going to가 회화에서 축약되어 "거너"로 발음됩니다.',
        },
      ],
    },

    // 2:32–2:45 Katie arrives & punches Rachel
    {
      id: 'k-line-16b',
      start: 152.0,
      end: 165.0,
      speaker: 'Katie, Joey & Rachel',
      english:
        "Hi! — Hey! Hiya! — Hey! Hey, cute jacket! — Oh, thanks! That's so sweet! — Oh! Ow!",
      korean:
        '안녕! — 어, 안녕! — 어머, 재킷 너무 귀엽다! — 아, 고마워! 너 정말 다정하다! — 어머! 아야!',
      isCoreGrammar: false,
      linkingPoints: [
        {
          written: "That's so sweet",
          spoken: '댓츠 소 스윗 [ðæts soʊ swiːt]',
          tip: '상대방의 칭찬에 고마워하며 "정말 친절하네/다정하네"라고 답할 때 자주 쓰는 표현입니다.',
        },
      ],
    },

    // 2:45–3:45 Katie vs Rachel fight
    {
      id: 'k-line-17',
      start: 165.0,
      end: 172.0,
      speaker: 'Katie',
      english: 'Oh, ow! Did Joey tell you to say that? You guys are too much!',
      korean:
        '어머, 아야! 조이가 너한테 그렇게 말하라고 시켰니? 너희 진짜 너무한다!',
      isCoreGrammar: true,
      grammarTag: '5형식 tell + 목적어 + to부정사',
      grammarFormula: 'tell + 목적어 + to + 동사원형 (~에게 ...하라고 말하다)',
      grammarExplanation:
        'tell이 5형식으로 쓰이면 목적격 보어 자리에 반드시 to부정사(to say)가 와서 "~에게 ...하라고 말하다"라는 뜻이 됩니다.',
      grammarHighlights: [
        {
          phrase: 'tell you to say that',
          label: 'tell + O + to부정사',
          color: 'violet',
        },
      ],
    },
    {
      id: 'k-line-18',
      start: 172.0,
      end: 178.0,
      speaker: 'Rachel',
      english:
        "Whoa! You know what, Katie? I gotta tell you, I think you are the one who is too much!",
      korean:
        '워! 있잖아 케이티? 솔직히 말해서, 내가 보기엔 네가 제일 너무한 것 같은데!',
      isCoreGrammar: true,
      grammarTag: '주격 관계대명사 who',
      grammarFormula: '선행사(the one) + who + 동사 ~',
      grammarExplanation:
        'the one을 선행사로 받는 주격 관계대명사 who가 와서 "너무 심한 사람"이라는 의미를 만듭니다.',
      grammarHighlights: [
        {
          phrase: 'the one who is too much',
          label: '주격 관계대명사 who',
          color: 'sky',
        },
      ],
    },
    {
      id: 'k-line-19',
      start: 178.0,
      end: 184.0,
      speaker: 'Katie & Rachel',
      english:
        'Oh, Joey has the nicest friends! — Oh, and the nicest girlfriend!',
      korean:
        '어머, 조이는 세상에서 제일 착한 친구들을 뒀구나! — 오, 그리고 제일 착한 여자친구도 뒀지!',
      isCoreGrammar: true,
      grammarTag: '최상급 (the + 형용사-est)',
      grammarFormula: 'the + 형용사-est (가장 ~한)',
      grammarExplanation:
        '"nice → the nicest(가장 친절한/착한)" 최상급 표현이 이어지며 서로를 비꼬며 때리는 장면입니다.',
      grammarHighlights: [
        {
          phrase: 'the nicest friends',
          label: '최상급 the -est',
          color: 'emerald',
        },
      ],
    },
    {
      id: 'k-line-20',
      start: 184.0,
      end: 194.5,
      speaker: 'Katie & Rachel',
      english: "You're so sweet! — Oh, you're so sweet!",
      korean: '너 정말 상냥하구나! — 어머, 너야말로 정말 상냥하네!',
      isCoreGrammar: false,
    },
    {
      id: 'k-line-21',
      start: 195.0,
      end: 205.5,
      speaker: 'Katie & Joey',
      english:
        "Ow! Joey, she just kicked me! — Huh. — Well, aren't you gonna do something?",
      korean:
        '아야! 조이, 얘가 방금 나 걷어찼어! — 어. — 저기, 너 뭐라도 좀 안 할 거야?',
      isCoreGrammar: true,
      grammarTag: "부정의문문 (Aren't you ~?)",
      grammarFormula: "Aren't you going to + 동사원형? (~하지 않을 거니?)",
      grammarExplanation:
        '상대방에게 놀라거나 따지듯 물을 때 부정의문문(Aren\'t you ~?)을 사용합니다.',
      grammarHighlights: [
        {
          phrase: "aren't you gonna do something",
          label: '부정의문문',
          color: 'rose',
        },
      ],
      linkingPoints: [
        {
          written: "aren't you",
          spoken: '아른츄 [ɑːrn-tʃu]',
          tip: 't와 you가 만나 "아른츄"처럼 구개음화되어 발음됩니다.',
        },
      ],
    },
    {
      id: 'k-line-22',
      start: 205.5,
      end: 225.0,
      speaker: 'Katie & Joey',
      english:
        "You better do something, or I'm gonna walk out that door right now! — Well, are you gonna?",
      korean:
        '당장 뭐라도 하는 게 좋을 걸, 안 그러면 나 지금 당장 저 문으로 나가버릴 거야! — 음... 진짜 갈 거야?',
      isCoreGrammar: true,
      grammarTag: 'had better + 동사원형 & or (~하지 않으면)',
      grammarFormula:
        'had better + 동사원형 (~하는 편이 낫다) / ~, or ... (그렇지 않으면 ...)',
      grammarExplanation:
        '"(had) better + 동사원형"은 강한 충고·경고("~하는 게 좋을 거야")를 나타내고, 뒤에 쉼표 + or가 이어지면 "그렇지 않으면 ~할 거다"라는 뜻이 됩니다.',
      grammarHighlights: [
        {
          phrase: 'better do something, or',
          label: 'had better ~, or ...',
          color: 'amber',
        },
      ],
      linkingPoints: [
        {
          written: 'walk out',
          spoken: '워카웃 [wɔː-kaʊt]',
          tip: 'walk의 k와 out의 모음이 자연스럽게 이어져 "워카웃"으로 들립니다.',
        },
      ],
    },
  ],
  vocabulary: [
    {
      id: 'kv-01',
      word: 'fit in',
      phonetic: '[fɪt ɪn] 피린',
      partOfSpeech: '동사구',
      meaning: '(공간·주머니에) 쏙 들어가다, 맞다',
      example: 'You could fit her right in your little pocket.',
      exampleKorean: '네 작은 주머니 속에 그녀를 쏙 넣을 수 있겠어.',
      lineId: 'k-line-03',
    },
    {
      id: 'kv-02',
      word: 'pocket',
      phonetic: '[ˈpɑːkɪt] 파킷',
      partOfSpeech: '명사',
      meaning: '주머니, 포켓',
      example: 'You could fit her right in your little pocket.',
      exampleKorean: '네 작은 주머니 속에 그녀가 들어갈 수 있겠어.',
      lineId: 'k-line-03',
    },
    {
      id: 'kv-03',
      word: 'keep -ing',
      phonetic: '[kiːp] 킵 ~잉',
      partOfSpeech: '동사구',
      meaning: '계속 ~하다',
      example: 'She keeps punching me in that cute, little, sweet way!',
      exampleKorean: '그녀가 그 귀엽고 사랑스러운 척하면서 날 계속 때려!',
      lineId: 'k-line-05',
    },
    {
      id: 'kv-04',
      word: 'punch',
      phonetic: '[pʌntʃ] 펀치',
      partOfSpeech: '동사',
      meaning: '주먹으로 세게 치다, 때리다',
      example: 'She keeps punching me!',
      exampleKorean: '그녀가 나를 계속 때려!',
      lineId: 'k-line-05',
    },
    {
      id: 'kv-05',
      word: 'hurt',
      phonetic: '[hɜːrt] 허트',
      partOfSpeech: '동사',
      meaning: '아프게 하다, 다치게 하다',
      example: "She's hurting me!",
      exampleKorean: '진짜 아프다고!',
      lineId: 'k-line-06',
    },
    {
      id: 'kv-06',
      word: 'bodyguard',
      phonetic: '[ˈbɑːdiɡɑːrd] 바디가드',
      partOfSpeech: '명사',
      meaning: '경호원, 보디가드',
      example: 'You need a bodyguard!',
      exampleKorean: '넌 보디가드가 필요해!',
      lineId: 'k-line-06',
    },
    {
      id: 'kv-07',
      word: 'preschool',
      phonetic: '[ˈpriːskuːl] 프리스쿨',
      partOfSpeech: '명사',
      meaning: '유치원, 미취학 아동 보육원',
      example: 'Hey, Ross, what is Ben doing after preschool?',
      exampleKorean: '야 로스, 벤이 유치원 끝나고 뭐 해?',
      lineId: 'k-line-07',
    },
    {
      id: 'kv-08',
      word: 'beat up',
      phonetic: '[biːt ʌp] 비럽',
      partOfSpeech: '동사구',
      meaning: '마구 때리다, 두들겨 패다',
      example: "Joey is having a problem with a little girl who's beating him up.",
      exampleKorean: '조이가 자기를 두들겨 패는 작은 여자애 때문에 골치를 앓고 있어.',
      lineId: 'k-line-07',
    },
    {
      id: 'kv-09',
      word: 'difficult',
      phonetic: '[ˈdɪfɪkəlt] 디피컬트',
      partOfSpeech: '형용사',
      meaning: '어려운, 힘든',
      example: 'I know this must be really, really difficult for you.',
      exampleKorean: '이게 너한테 정말 힘들 거라는 거 알아.',
      lineId: 'k-line-08',
    },
    {
      id: 'kv-10',
      word: 'nut',
      phonetic: '[nʌt] 넛',
      partOfSpeech: '명사',
      meaning: '(회화) 엉뚱한 사람, 괴짜',
      example: "You're such a nut!",
      exampleKorean: '너 정말 엉뚱하고 웃긴 애구나!',
      lineId: 'k-line-09',
    },
    {
      id: 'kv-11',
      word: 'fang',
      phonetic: '[fæŋ] 팽',
      partOfSpeech: '명사',
      meaning: '송곳니',
      example: 'You know, breadstick fangs are always funny.',
      exampleKorean: '브레드스틱 송곳니 장난은 언제나 웃기지.',
      lineId: 'k-line-10',
    },
    {
      id: 'kv-12',
      word: 'playfully',
      phonetic: '[ˈpleɪfəli] 플레이펄리',
      partOfSpeech: '부사',
      meaning: '장난스럽게, 장난삼아',
      example: 'Sometimes when you playfully punch me like that...',
      exampleKorean: '가끔 네가 그렇게 장난스럽게 날 때릴 때면...',
      lineId: 'k-line-12',
    },
    {
      id: 'kv-13',
      word: 'tiny',
      phonetic: '[ˈtaɪni] 타이니',
      partOfSpeech: '형용사',
      meaning: '아주 작은, 자그마한',
      example: "It feels like someone's hit me with a very tiny, but a very real bat.",
      exampleKorean: '아주 작지만 진짜 야구방망이로 맞은 것 같은 기분이야.',
      lineId: 'k-line-12',
    },
    {
      id: 'kv-14',
      word: 'make fun of',
      phonetic: '[meɪk fʌn əv] 메이크 퍼너브',
      partOfSpeech: '동사구',
      meaning: '~을 놀리다, 비웃다',
      example: 'Are you making fun of my size?',
      exampleKorean: '지금 내 덩치 작다고 놀리는 거야?',
      lineId: 'k-line-13',
    },
    {
      id: 'kv-15',
      word: 'work out',
      phonetic: '[wɜːrk aʊt] 워크아웃',
      partOfSpeech: '동사구',
      meaning: '운동하다, 몸을 단련하다',
      example: "Thanks, I've been working out!",
      exampleKorean: '고마워, 요즘 운동 좀 했거든!',
      lineId: 'k-line-14',
    },
    {
      id: 'kv-16',
      word: 'obvious',
      phonetic: '[ˈɑːbviəs] 아비어스',
      partOfSpeech: '형용사',
      meaning: '분명한, 뻔히 보이는, 티가 나는',
      example: "Is it obvious I'm wearing six sweaters?",
      exampleKorean: '나 스웨터 6개 껴입은 거 티 나니?',
      lineId: 'k-line-14',
    },
    {
      id: 'kv-17',
      word: 'break up with',
      phonetic: '[breɪk ʌp wɪð] 브레이크 업 윗',
      partOfSpeech: '동사구',
      meaning: '~와 헤어지다, 결별하다',
      example: "I'm breaking up with Katie.",
      exampleKorean: '나 케이티랑 헤어지려고 해.',
      lineId: 'k-line-15',
    },
    {
      id: 'kv-18',
      word: 'padding',
      phonetic: '[ˈpædɪŋ] 패딩',
      partOfSpeech: '명사',
      meaning: '충전재, 보호대, 완충재',
      example: 'So I had to put on some extra padding.',
      exampleKorean: '그래서 보호대를 좀 더 껴입어야 했어.',
      lineId: 'k-line-15',
    },
    {
      id: 'kv-19',
      word: 'imagine',
      phonetic: '[ɪˈmædʒɪn] 이매진',
      partOfSpeech: '동사',
      meaning: '상상하다',
      example: "Can you imagine how hard she's gonna hit me?",
      exampleKorean: '그녀가 얼마나 세게 때릴지 상상이 가니?',
      lineId: 'k-line-16',
    },
    {
      id: 'kv-20',
      word: 'take away',
      phonetic: '[teɪk əˈweɪ] 테이커웨이',
      partOfSpeech: '동사구',
      meaning: '빼앗다, 거두어들이다, 치우다',
      example: "When I tell her I'm taking away the Joey love...",
      exampleKorean: '내가 이제 조이의 사랑을 거둬들이겠다고 말하면...',
      lineId: 'k-line-16',
    },
    {
      id: 'kv-21',
      word: 'kick',
      phonetic: '[kɪk] 킥',
      partOfSpeech: '동사',
      meaning: '발로 차다, 걷어차다',
      example: 'Ow! Joey, she just kicked me!',
      exampleKorean: '아야! 조이, 얘가 방금 나 걷어찼어!',
      lineId: 'k-line-21',
    },
    {
      id: 'kv-22',
      word: 'had better',
      phonetic: '[hæd ˈbetər] 해드 베러',
      partOfSpeech: '조동사구',
      meaning: '~하는 편이 낫다, ~하는 게 좋을 것이다',
      example: "You better do something, or I'm gonna walk out that door right now!",
      exampleKorean: '뭐라도 하는 게 좋을 걸, 안 그러면 나 지금 당장 나가버릴 거야!',
      lineId: 'k-line-22',
    },
  ],
  quizzes: [
    {
      id: 'kq-1',
      type: 'grammar',
      lineId: 'k-line-05',
      question: '[문법] "그녀는 나를 계속 때린다"와 "보기보다 훨씬 더 세다"가 되도록 알맞은 짝을 고르세요.',
      sentence:
        'She keeps ( _____ ) me! It is ( _____ ) harder than it looks.',
      options: [
        'to punch — very',
        'punching — a lot',
        'punch — many',
        'punched — so',
      ],
      answerIndex: 1,
      explanation:
        '"keep + -ing"는 "계속 ~하다"이고, 비교급 harder를 강조할 때는 very가 아니라 a lot(much, even, far, still)을 써야 합니다.',
    },
    {
      id: 'kq-2',
      type: 'grammar',
      lineId: 'k-line-06',
      question: '[문법] "네가 필요로 하는 것"을 뜻하도록 빈칸에 알맞은 관계대명사를 고르세요.',
      sentence: 'I know ( _____ ) you need. You need a bodyguard!',
      options: ['that', 'which', 'what', 'who'],
      answerIndex: 2,
      explanation:
        '앞에 선행사가 없고 "~하는 것"이라는 뜻을 나타내므로 선행사를 포함한 관계대명사 what이 정답입니다.',
    },
    {
      id: 'kq-3',
      type: 'grammar',
      lineId: 'k-line-16',
      question: '[문법] 간접의문문의 어순이 올바르게 쓰인 빈칸을 고르세요.',
      sentence: "Can you imagine ( _____ ) she's gonna hit me?",
      options: [
        'how hard is',
        'how hard',
        'what hard',
        'how hardly',
      ],
      answerIndex: 1,
      explanation:
        '동사 imagine 뒤의 간접의문문은 [의문사(how hard) + 주어(she) + 동사(is gonna hit)]의 평서문 어순을 따릅니다. "세게"는 부사 hard입니다(hardly는 "거의 ~않다").',
    },
    {
      id: 'kq-4',
      type: 'blank',
      lineId: 'k-line-13',
      question: '[리스닝 빈칸] 케이티가 "지금 내 키 작다고 놀리는 거야?"라고 말할 때 쓴 표현은?',
      sentence: 'Are you ( _____ ) my size?',
      options: [
        'making fun of',
        'taking care of',
        'breaking up with',
        'looking forward to',
      ],
      answerIndex: 0,
      explanation:
        '"make fun of ~"는 "~을 놀리다 / 비웃다"라는 필수 숙어이며, 실제 발음에서는 "메이킹 퍼너브"처럼 연음됩니다.',
    },
    {
      id: 'kq-5',
      type: 'blank',
      lineId: 'k-line-15',
      question: '[리스닝 빈칸] 조이가 스웨터 6개를 껴입은 이유로 "~와 헤어지려고 한다"에 알맞은 말은?',
      sentence: "I'm ( _____ ) Katie, so I had to put on some extra padding.",
      options: [
        'working out with',
        'breaking up with',
        'getting along with',
        'catching up with',
      ],
      answerIndex: 1,
      explanation:
        '"break up with + 사람"은 "(연인과) 헤어지다"라는 뜻입니다.',
    },
    {
      id: 'kq-6',
      type: 'grammar',
      lineId: 'k-line-22',
      question: '[문법] "뭐라도 하는 게 좋을 걸, 안 그러면 나 나갈 거야!"에서 빈칸에 알맞은 말은?',
      sentence:
        "You ( _____ ) do something, ( _____ ) I'm gonna walk out that door right now!",
      options: [
        'rather — and',
        'better — or',
        'like — so',
        'better — and',
      ],
      answerIndex: 1,
      explanation:
        '"had better + 동사원형"은 "~하는 편이 낫다"라는 뜻이고, 뒤에 이어지는 "or"는 "그렇지 않으면"이라는 뜻입니다.',
    },
  ],
  homeworkConfig: {
    enabled: false,
    googleSheetWebhookUrl: '',
    classCode: 'M2-FRIENDS-KATIE',
    requireDictation: true,
  },
  updatedAt: '2026-12-18T03:00:00.000Z',
};
