/**
 * Extract an 11-character YouTube Video ID from virtually any YouTube URL or raw ID.
 */
export function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Direct 11-char video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const normalized = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      const parts = url.pathname.split('/').filter(Boolean);
      const markerIndex = parts.findIndex((p) =>
        ['embed', 'shorts', 'live', 'v', 'e'].includes(p)
      );
      if (markerIndex !== -1 && parts[markerIndex + 1]) {
        const candidate = parts[markerIndex + 1];
        return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    // Fallback regex for messy strings
  }

  const regexMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return regexMatch ? regexMatch[1] : null;
}

export function formatTime(seconds: number, showTenths = false): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return showTenths ? '0:00.0' : '0:00';
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const base = `${mins}:${secs.toString().padStart(2, '0')}`;
  if (!showTenths) return base;
  const tenths = Math.floor((seconds % 1) * 10);
  return `${base}.${tenths}`;
}

export function parseTimeInput(raw: string): number | null {
  const value = raw.trim();
  if (!value) return null;

  if (/^\d+(\.\d+)?$/.test(value)) {
    return Number(value);
  }

  const parts = value.split(':').map((p) => Number(p.trim()));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;

  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return null;
}

export function getYouTubeErrorMessage(errorCode: number): {
  title: string;
  detail: string;
  isEmbedRestricted: boolean;
} {
  switch (errorCode) {
    case 101:
    case 150:
      return {
        title: '임베드 재생이 제한된 유튜브 영상입니다',
        detail:
          '영상 저작권자(업로더)가 외부 웹사이트 재생(임베드)을 차단해 둔 영상입니다. 동일 장면의 다른 공식/클립 유튜브 URL을 입력하거나, 유튜브 사이트에서 직접 확인해 주세요.',
        isEmbedRestricted: true,
      };
    case 100:
      return {
        title: '영상을 찾을 수 없습니다 (삭제 또는 비공개)',
        detail:
          '유튜브 영상 ID가 삭제되었거나 비공개로 전환되었습니다. URL을 다시 확인해 주세요.',
        isEmbedRestricted: false,
      };
    case 2:
      return {
        title: '유효하지 않은 유튜브 영상 ID입니다',
        detail: '올바른 유튜브 URL 또는 11자리 영상 ID인지 확인해 주세요.',
        isEmbedRestricted: false,
      };
    case 5:
      return {
        title: '브라우저 HTML5 플레이어 오류',
        detail: '네트워크 상태를 확인하거나 페이지를 새로고침 후 다시 시도해 주세요.',
        isEmbedRestricted: false,
      };
    default:
      return {
        title: `유튜브 플레이어 오류 (코드 ${errorCode})`,
        detail: '임시 재생 오류가 발생했습니다. 다른 URL을 시도하거나 새로고침해 주세요.',
        isEmbedRestricted: false,
      };
  }
}
