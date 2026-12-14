import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlaybackSpeed } from '../types/lesson';
import { getYouTubeErrorMessage } from '../utils/youtube';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        config: {
          videoId: string;
          width?: string | number;
          height?: string | number;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
            onError?: (event: { data: number }) => void;
            onPlaybackRateChange?: (event: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  setPlaybackRate: (rate: number) => void;
  getPlaybackRate: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  loadVideoById: (videoId: string | { videoId: string; startSeconds?: number }) => void;
  cueVideoById: (videoId: string | { videoId: string; startSeconds?: number }) => void;
  destroy: () => void;
}

export interface PlayerErrorInfo {
  code: number;
  title: string;
  detail: string;
  isEmbedRestricted: boolean;
}

interface LoopRange {
  start: number;
  end: number;
}

interface UseYouTubePlayerOptions {
  videoId: string;
  loopRange: LoopRange | null;
  loopEnabled: boolean;
  playbackSpeed: PlaybackSpeed;
  muted: boolean;
  volume?: number;
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && window.YT.Player) {
    return Promise.resolve();
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const existingReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (existingReady) existingReady();
      resolve();
    };

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

export function useYouTubePlayer({
  videoId,
  loopRange,
  loopEnabled,
  playbackSpeed,
  muted,
  volume = 100,
}: UseYouTubePlayerOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const currentVideoIdRef = useRef<string>('');
  const loopRangeRef = useRef<LoopRange | null>(loopRange);
  const loopEnabledRef = useRef<boolean>(loopEnabled);
  const playbackSpeedRef = useRef<PlaybackSpeed>(playbackSpeed);
  const mutedRef = useRef<boolean>(muted);
  const volumeRef = useRef<number>(volume);
  const lastLoopSeekMsRef = useRef<number>(0);

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loopCount, setLoopCount] = useState(0);
  const [ytMutedByBrowser, setYtMutedByBrowser] = useState(false);
  const [playerError, setPlayerError] = useState<PlayerErrorInfo | null>(null);

  const ensureAudible = useCallback((player: YTPlayerInstance | null) => {
    if (!player) return;
    try {
      if (mutedRef.current) {
        player.mute();
        setYtMutedByBrowser(false);
      } else {
        player.unMute();
        const targetVol = Math.max(10, Math.min(100, volumeRef.current || 100));
        player.setVolume(targetVol);
        const stillMuted =
          typeof player.isMuted === 'function' ? player.isMuted() : false;
        setYtMutedByBrowser(stillMuted);
      }
    } catch {
      // Ignore if player is transitional
    }
  }, []);

  // Keep refs synced for zero-latency rAF loop checks
  useEffect(() => {
    loopRangeRef.current = loopRange;
    setLoopCount(0);
  }, [loopRange?.start, loopRange?.end]);

  useEffect(() => {
    loopEnabledRef.current = loopEnabled;
  }, [loopEnabled]);

  useEffect(() => {
    playbackSpeedRef.current = playbackSpeed;
    const player = playerRef.current;
    if (player && isReady) {
      try {
        player.setPlaybackRate(playbackSpeed);
      } catch {
        // Ignore if player is transitional
      }
    }
  }, [playbackSpeed, isReady]);

  useEffect(() => {
    mutedRef.current = muted;
    volumeRef.current = volume;
    const player = playerRef.current;
    if (player && isReady) {
      ensureAudible(player);
    }
  }, [muted, volume, isReady, ensureAudible]);

  // Initialize player once, then switch videos smoothly via cueVideoById
  useEffect(() => {
    let cancelled = false;

    if (!videoId) {
      setPlayerError({
        code: 2,
        ...getYouTubeErrorMessage(2),
      });
      return;
    }

    setPlayerError(null);

    if (playerRef.current && isReady) {
      if (currentVideoIdRef.current !== videoId) {
        currentVideoIdRef.current = videoId;
        setCurrentTime(0);
        setDuration(0);
        setIsPlaying(false);
        try {
          playerRef.current.cueVideoById(videoId);
        } catch {
          // Will recreate if broken
        }
      }
      return;
    }

    loadYouTubeIframeAPI().then(() => {
      if (cancelled || !containerRef.current || !window.YT?.Player) return;

      // Mount inside a fresh child div so React's containerRef stays intact
      containerRef.current.innerHTML = '';
      const mountEl = document.createElement('div');
      mountEl.className = 'w-full h-full';
      containerRef.current.appendChild(mountEl);

      currentVideoIdRef.current = videoId;

      const player = new window.YT.Player(mountEl, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 0,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          cc_load_policy: 0, // Hide YouTube built-in captions by default
          iv_load_policy: 3, // Hide video annotations
          fs: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            playerRef.current = event.target;
            setIsReady(true);
            setPlayerError(null);
            try {
              const dur = event.target.getDuration();
              if (Number.isFinite(dur) && dur > 0) setDuration(dur);
              event.target.setPlaybackRate(playbackSpeedRef.current);
              ensureAudible(event.target);
            } catch {
              // Ignore
            }
          },
          onStateChange: (event) => {
            if (cancelled) return;
            const YTState = window.YT?.PlayerState;
            if (!YTState) return;

            if (event.data === YTState.PLAYING) {
              setIsPlaying(true);
              setPlayerError(null);
              try {
                const dur = event.target.getDuration();
                if (Number.isFinite(dur) && dur > 0) setDuration(dur);
                event.target.setPlaybackRate(playbackSpeedRef.current);
                ensureAudible(event.target);
              } catch {
                // Ignore
              }
            } else if (
              event.data === YTState.PAUSED ||
              event.data === YTState.CUED ||
              event.data === YTState.UNSTARTED
            ) {
              setIsPlaying(false);
            } else if (event.data === YTState.ENDED) {
              setIsPlaying(false);
              // If loop is active and video ended at/before loopEnd, immediately rewind to loopStart
              const activeRange = loopRangeRef.current;
              if (loopEnabledRef.current && activeRange) {
                lastLoopSeekMsRef.current = performance.now();
                event.target.seekTo(activeRange.start, true);
                event.target.playVideo();
                setLoopCount((c) => c + 1);
              }
            }
          },
          onError: (event) => {
            if (cancelled) return;
            setIsPlaying(false);
            setPlayerError({
              code: event.data,
              ...getYouTubeErrorMessage(event.data),
            });
          },
        },
      });

      playerRef.current = player;
    });

    return () => {
      cancelled = true;
    };
  }, [videoId]);

  // Destroy player only on unmount
  useEffect(() => {
    return () => {
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore
        }
        playerRef.current = null;
      }
    };
  }, []);

  // High-precision requestAnimationFrame loop monitor (~60Hz)
  useEffect(() => {
    if (!isReady) return;

    let rafId = 0;
    let lastUiSyncMs = 0;

    const tick = (now: number) => {
      const player = playerRef.current;
      if (player) {
        try {
          const state = player.getPlayerState();
          const playing = state === 1;
          const t = player.getCurrentTime();

          if (Number.isFinite(t)) {
            // Precision A-B loop boundary check on every animation frame
            const range = loopRangeRef.current;
            if (
              playing &&
              loopEnabledRef.current &&
              range &&
              range.end > range.start
            ) {
              // Slight look-ahead scaled by playback speed prevents bleeding into next line
              const lookAhead = 0.045 * playbackSpeedRef.current;
              const cooldownPassed = now - lastLoopSeekMsRef.current > 260;

              if (t >= range.end - lookAhead && cooldownPassed) {
                lastLoopSeekMsRef.current = now;
                player.seekTo(range.start, true);
                setCurrentTime(range.start);
                setLoopCount((c) => c + 1);
                lastUiSyncMs = now;
              } else if (now - lastUiSyncMs >= 50) {
                setCurrentTime(t);
                lastUiSyncMs = now;
              }
            } else if (now - lastUiSyncMs >= 100) {
              setCurrentTime(t);
              lastUiSyncMs = now;
            }
          }
        } catch {
          // Player may be rebuilding
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isReady]);

  const play = useCallback(() => {
    const player = playerRef.current;
    if (!player || !isReady) return;
    try {
      ensureAudible(player);
      player.setPlaybackRate(playbackSpeedRef.current);
      player.playVideo();
    } catch {
      // Ignore
    }
  }, [isReady, ensureAudible]);

  const pause = useCallback(() => {
    const player = playerRef.current;
    if (!player || !isReady) return;
    try {
      player.pauseVideo();
    } catch {
      // Ignore
    }
  }, [isReady]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  }, [isPlaying, pause, play]);

  const seekTo = useCallback(
    (seconds: number, autoPlay = true) => {
      const player = playerRef.current;
      if (!player || !isReady) return;
      const safeSec = Math.max(0, seconds);
      try {
        lastLoopSeekMsRef.current = performance.now();
        ensureAudible(player);
        player.seekTo(safeSec, true);
        setCurrentTime(safeSec);
        if (autoPlay) {
          player.setPlaybackRate(playbackSpeedRef.current);
          player.playVideo();
        }
      } catch {
        // Ignore
      }
    },
    [isReady, ensureAudible]
  );

  const forceUnmute = useCallback(() => {
    mutedRef.current = false;
    volumeRef.current = Math.max(50, volumeRef.current || 100);
    const player = playerRef.current;
    if (!player || !isReady) return;
    ensureAudible(player);
  }, [isReady, ensureAudible]);

  const getPreciseTime = useCallback((): number => {
    const player = playerRef.current;
    if (!player || !isReady) return currentTime;
    try {
      const t = player.getCurrentTime();
      return Number.isFinite(t) ? Number(t.toFixed(1)) : currentTime;
    } catch {
      return currentTime;
    }
  }, [isReady, currentTime]);

  return {
    containerRef,
    isReady,
    isPlaying,
    currentTime,
    duration,
    loopCount,
    ytMutedByBrowser,
    playerError,
    play,
    pause,
    togglePlay,
    seekTo,
    forceUnmute,
    getPreciseTime,
  };
}
