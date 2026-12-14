export type CertificationStage =
  | 'session1_listening'
  | 'session2_quiz_recording'
  | 'vocab_quiz';

export interface HomeworkSubmissionPayload {
  submittedAt: string;
  certificationStage: CertificationStage;
  sessionLabel: string;
  classCode: string;
  studentName: string;
  lessonTitle: string;
  youtubeId: string;
  listeningCompleted: boolean;
  heardCoreCount: number;
  totalCoreCount: number;
  videoProgressPercent: number;
  session1CertifiedAt?: string;
  quizScore: number | null;
  quizTotal: number;
  quizAccuracyPercent: number | null;
  wrongQuizDetails: string;
  recordedCount: number | null;
  totalRecordTargets: number;
  avgSpeechMatchPercent: number | null;
  studentNote?: string;
}

export interface SubmitResult {
  ok: boolean;
  mode: 'google-sheet' | 'local-only';
  message: string;
}

/**
 * Submits student homework certification (Session 1 or Session 2) to Google Apps Script Web App.
 * Uses `mode: 'no-cors'` + `text/plain` so Google Apps Script `doPost(e)` receives
 * the JSON body cleanly without browser CORS preflight issues.
 */
export async function submitHomeworkToGoogleSheet(
  webhookUrl: string | undefined,
  payload: HomeworkSubmissionPayload
): Promise<SubmitResult> {
  const url = webhookUrl?.trim();
  const stageText =
    payload.certificationStage === 'session1_listening'
      ? '1교시 (1단계 집중 듣기)'
      : payload.certificationStage === 'vocab_quiz'
      ? '중요 단어 퀴즈'
      : '2교시 (2·3단계 퀴즈·녹음)';

  if (!url) {
    return {
      ok: true,
      mode: 'local-only',
      message: `${stageText} 인증이 이 기기에 기록되었습니다. (구글 시트 웹훅 미연결 상태 — 아래 요약 복사로 선생님께 제출할 수 있습니다.)`,
    };
  }

  try {
    const parsed = new URL(url);
    if (!['https:', 'http:'].includes(parsed.protocol)) {
      return {
        ok: false,
        mode: 'google-sheet',
        message: '올바른 https:// 구글 Apps Script 웹 앱 URL이 아닙니다.',
      };
    }

    await fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });

    return {
      ok: true,
      mode: 'google-sheet',
      message: `${stageText} 인증 기록이 선생님 구글 시트로 전송되었습니다!`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '네트워크 오류';
    return {
      ok: false,
      mode: 'google-sheet',
      message: `구글 시트 전송 중 오류가 발생했습니다: ${msg}`,
    };
  }
}

/**
 * Ready-to-paste Google Apps Script (`Code.gs`) supporting 2-session certification
 * (1교시: 1단계 집중 듣기 인증 / 2교시: 2·3단계 퀴즈·녹음 인증).
 */
export const GOOGLE_APPS_SCRIPT_TEMPLATE = `/**
 * [유튜브 리스닝 마스터 스튜디오] 2회차 단계별 인증 수집 스크립트 (1교시 / 2교시)
 * 설치 방법:
 * 1. Google Sheets 새 시트 열기 → 상단 메뉴 [확장 프로그램] → [Apps Script]
 * 2. 기존 코드를 모두 지우고 아래 코드를 붙여넣기 후 저장(Ctrl+S / Cmd+S)
 * 3. 우측 상단 [배포] → [새 배포] → 유형: [웹 앱]
 *    - 다음 사용자 권한으로 실행: 나(본인)
 *    - 액세스 권한이 있는 사용자: 모든 사용자
 * 4. 생성된 웹 앱 URL(https://script.google.com/macros/s/.../exec)을
 *    스튜디오의 [구글 시트 웹 앱 URL] 칸에 붙여넣으면 연동 완료!
 */

function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();

    // 첫 행 헤더 자동 생성 (14개 열)
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        '제출시각',
        '인증구분',
        '반코드',
        '학생이름',
        '수업제목',
        '1단계_청취완료',
        '핵심문장_청취',
        '영상시청률(%)',
        '2단계_퀴즈점수',
        '퀴즈정답률(%)',
        '오답문항',
        '3단계_녹음완료',
        '발음일치도(%)',
        '비고/메모'
      ]);
      sheet.getRange(1, 1, 1, 14).setFontWeight('bold').setBackground('#cbd5e1');
    }

    var data = JSON.parse(e.postData.contents || '{}');
    var kstTime = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss');
    var isSession1 = data.certificationStage === 'session1_listening';

    var quizScoreText =
      data.quizScore !== null && data.quizScore !== undefined
        ? data.quizScore + ' / ' + (data.quizTotal || 0)
        : '-';
    var quizAccText =
      data.quizAccuracyPercent !== null && data.quizAccuracyPercent !== undefined
        ? data.quizAccuracyPercent
        : '-';
    var recText =
      data.recordedCount !== null && data.recordedCount !== undefined
        ? data.recordedCount + ' / ' + (data.totalRecordTargets || 0)
        : '-';
    var speechText =
      data.avgSpeechMatchPercent !== null && data.avgSpeechMatchPercent !== undefined
        ? data.avgSpeechMatchPercent
        : '-';

    sheet.appendRow([
      kstTime,
      data.sessionLabel || (isSession1 ? '1교시 · 1단계 집중 듣기 인증' : '2교시 · 2·3단계 퀴즈·녹음 인증'),
      data.classCode || '',
      data.studentName || '',
      data.lessonTitle || '',
      data.listeningCompleted ? '완료' : '미완료',
      (data.heardCoreCount || 0) + ' / ' + (data.totalCoreCount || 0),
      data.videoProgressPercent || 0,
      quizScoreText,
      quizAccText,
      data.wrongQuizDetails || '-',
      recText,
      speechText,
      data.studentNote || ''
    ]);

    // 1교시 인증은 하늘색, 단어 퀴즈는 노란색, 2교시 인증은 초록색으로 시각 구분
    var newRow = sheet.getLastRow();
    var rowColor = isSession1
      ? '#e0f2fe'
      : data.certificationStage === 'vocab_quiz'
      ? '#fef9c3'
      : '#dcfce7';
    sheet.getRange(newRow, 1, 1, 14).setBackground(rowColor);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok', stage: data.certificationStage }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService
    .createTextOutput('YouTube Listening Master Studio 2-Session Webhook is active.')
    .setMimeType(ContentService.MimeType.TEXT);
}
`;
