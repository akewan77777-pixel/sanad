'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '../lib/utils';

/**
 * The lecture player. Everything the student can reach is inside this box:
 * the YouTube frame has no pointer events, so its title, logo, related grid and
 * "watch on YouTube" can't be clicked, and there is no link out of it. The only
 * visible controls are speed and quality, plus the rotate-to-landscape button.
 */

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];

const QUALITY_LABEL: Record<string, string> = {
  highres: 'أعلى جودة',
  hd2160: '2160p',
  hd1440: '1440p',
  hd1080: '1080p',
  hd720: '720p',
  large: '480p',
  medium: '360p',
  small: '240p',
  tiny: '144p',
  auto: 'تلقائي',
  default: 'تلقائي',
};

function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export function LecturePlayer({
  lessonId,
  youtubeId,
  src,
  initialPosition,
  onProgress,
  onEnded,
  onDuration,
  seekRequest,
}: {
  lessonId?: string;
  youtubeId: string | null;
  src: string | null;
  initialPosition: number;
  onProgress: (t: number, playing: boolean) => void;
  onEnded: () => void;
  onDuration?: (seconds: number) => void;
  seekRequest?: { t: number; n: number } | null;
}) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const ytMount = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerRef = useRef<any>(null);
  const lessonIdRef = useRef<string | undefined>(lessonId);
  lessonIdRef.current = lessonId;
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [quality, setQuality] = useState<string>('auto');
  const [levels, setLevels] = useState<string[]>([]);
  const [actualQuality, setActualQuality] = useState<string | null>(null);
  const [landscape, setLandscape] = useState(false);
  const [openMenu, setOpenMenu] = useState<'speed' | 'quality' | null>(null);
  const [pos, setPos] = useState(initialPosition || 0);
  const [total, setTotal] = useState(0);
  const wantPlay = useRef(false);
  const rateRef = useRef(1);

  /* ---------------- YouTube ---------------- */
  useEffect(() => {
    if (!youtubeId) return;
    let dead = false;

    function boot() {
      if (dead || !window.YT?.Player || !ytMount.current) return;
      playerRef.current = new window.YT.Player(ytMount.current, {
        videoId: youtubeId,
        host: 'https://www.youtube-nocookie.com',
        playerVars: {
          controls: 0,
          modestbranding: 1,
          rel: 0,
          disablekb: 1,
          iv_load_policy: 3,
          fs: 0,
          playsinline: 1,
          start: Math.floor(initialPosition || 0),
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            if (dead) return;
            setReady(true);
            let len = 0;
            try {
              len = Math.round(playerRef.current?.getDuration?.() ?? 0);
              if (len > 0 && lessonIdRef.current) {
                void fetch('/api/lessons/duration', {
                  method: 'POST',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify({ lessonId: lessonIdRef.current, seconds: len }),
                }).catch(() => null);
              }
            } catch {}
            if (len > 0) { setTotal(len); onDuration?.(len); }
            if (rateRef.current !== 1) playerRef.current?.setPlaybackRate?.(rateRef.current);
            if (wantPlay.current) {
              wantPlay.current = false;
              playerRef.current?.playVideo?.();
            }
            const lv = playerRef.current?.getAvailableQualityLevels?.() ?? [];
            setLevels(Array.isArray(lv) ? lv : []);
          },
          onStateChange: (e: any) => {
            if (dead) return;
            setPlaying(e.data === 1);
            if (e.data === 0) onEnded();
          },
        },
      });
    }

    if (window.YT?.Player) boot();
    else {
      if (!document.getElementById('yt-iframe-api')) {
        const tag = document.createElement('script');
        tag.id = 'yt-iframe-api';
        tag.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(tag);
      }
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        boot();
      };
    }

    const tick = window.setInterval(() => {
      const p = playerRef.current;
      const t = p?.getCurrentTime?.() ?? 0;
      if (t > 0) { setPos(t); onProgress(t, p?.getPlayerState?.() === 1); }
      const q = p?.getPlaybackQuality?.();
      if (q) setActualQuality(q);
    }, 2000);

    return () => {
      dead = true;
      window.clearInterval(tick);
      try {
        playerRef.current?.destroy?.();
      } catch {}
      playerRef.current = null;
    };
  }, [youtubeId]);

  /* ---------------- native file ---------------- */
  useEffect(() => {
    if (youtubeId) return;
    const v = videoRef.current;
    if (!v) return;
    if (initialPosition) v.currentTime = initialPosition;
    const onTime = () => { setPos(v.currentTime); onProgress(v.currentTime, !v.paused); };
    const onMeta = () => { if (Number.isFinite(v.duration)) setTotal(v.duration); };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    v.addEventListener('timeupdate', onTime);
    v.addEventListener('loadedmetadata', onMeta);
    v.addEventListener('play', onPlay);
    v.addEventListener('pause', onPause);
    v.addEventListener('ended', onEnded);
    return () => {
      v.removeEventListener('timeupdate', onTime);
      v.removeEventListener('loadedmetadata', onMeta);
      v.removeEventListener('play', onPlay);
      v.removeEventListener('pause', onPause);
      v.removeEventListener('ended', onEnded);
    };
  }, [youtubeId]);

  useEffect(() => {
    if (!seekRequest) return;
    const p = playerRef.current;
    if (p?.seekTo) {
      p.seekTo(seekRequest.t, true);
      p.playVideo?.();
      return;
    }
    const v = videoRef.current;
    if (v) {
      v.currentTime = seekRequest.t;
      void v.play().catch(() => null);
    }
  }, [seekRequest?.n]);

  const toggle = useCallback(() => {
    const p = playerRef.current;
    if (p?.getPlayerState) {
      if (p.getPlayerState() === 1) p.pauseVideo();
      else {
        p.playVideo();
        if (rateRef.current !== 1) p.setPlaybackRate?.(rateRef.current);
      }
      return;
    }
    const v = videoRef.current;
    if (v) {
      if (v.paused) void v.play();
      else v.pause();
      return;
    }
    // the YouTube player is still booting: play as soon as it is ready
    wantPlay.current = true;
  }, []);

  /** Ten seconds either way, on whichever player is mounted. */
  const skip = useCallback((delta: number) => {
    const p = playerRef.current;
    const now = p?.getCurrentTime?.() ?? videoRef.current?.currentTime ?? pos;
    const target = Math.max(0, now + delta);
    if (p?.seekTo) {
      p.seekTo(target, true);
      setPos(target);
      return;
    }
    const v = videoRef.current;
    if (v) {
      v.currentTime = target;
      setPos(target);
    }
  }, [pos]);

  function setSpeed(next: number) {
    setRate(next);
    rateRef.current = next;
    setOpenMenu(null);
    if (playerRef.current?.setPlaybackRate) playerRef.current.setPlaybackRate(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
  }

  function setQualityLevel(level: string) {
    setQuality(level);
    setOpenMenu(null);
    playerRef.current?.setPlaybackQuality?.(level);
  }

  async function rotate() {
    const el = boxRef.current;
    if (!el) return;
    if (landscape) {
      setLandscape(false);
      try {
        await (screen.orientation as any)?.unlock?.();
      } catch {}
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => null);
      return;
    }
    setLandscape(true);
    // Fullscreen puts the box in the top layer, where no parent transform can
    // shift it; the quarter turn then only has to fill the screen.
    await el.requestFullscreen?.().catch(() => null);
    try {
      await (screen.orientation as any)?.lock?.('landscape');
    } catch {
      /* iOS and desktop refuse the lock; the CSS turn below covers it */
    }
  }

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement) {
        setLandscape(false);
        try {
          (screen.orientation as any)?.unlock?.();
        } catch {}
      }
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const noVideo = !youtubeId && !src;

  return (
    <div
      ref={boxRef}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        'relative aspect-video w-full select-none overflow-hidden rounded-[24px] border border-tint/10 bg-obsidian',
        '' ,
      )}
    >
      {youtubeId ? (
        <div ref={ytMount} className="pointer-events-none h-full w-full [&_iframe]:h-full [&_iframe]:w-full" />
      ) : src ? (
        <video ref={videoRef} src={src} playsInline preload="metadata" controls={false} className="h-full w-full" />
      ) : (
        <div className="flex h-full items-center justify-center text-[13px] text-ivory/60">هذه المحاضرة بلا فيديو حتى الآن</div>
      )}

      {!noVideo ? (
        <>
          {/* the only surface that receives taps: it never reaches YouTube */}
          <button
            type="button"
            aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
            onClick={toggle}
            className="absolute inset-0 h-full w-full cursor-pointer bg-transparent"
          >
            {!playing ? (
              <span className="pointer-events-none absolute inset-0 grid place-items-center bg-obsidian/70">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-obsidian/70 ring-1 ring-ivory/25 backdrop-blur">
                  <svg viewBox="0 0 24 24" className="ms-1 h-6 w-6 fill-ivory"><path d="M8 5v14l11-7z" /></svg>
                </span>
              </span>
            ) : null}
          </button>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-obsidian/85 to-transparent p-2.5">
            <div className="pointer-events-auto flex items-center gap-1.5">
              {/* play / pause: the control he asked for, always visible */}
              <button
                type="button"
                onClick={toggle}
                aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-ivory/95 text-obsidian shadow-[0_6px_18px_-6px_rgba(0,0,0,0.8)]"
              >
                {playing ? (
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="ms-0.5 h-4 w-4 fill-current"><path d="M8 5v14l11-7z" /></svg>
                )}
              </button>

              <button
                type="button"
                onClick={() => skip(-10)}
                aria-label="ارجع ١٠ ثواني"
                className="num inline-flex h-8 items-center gap-1 rounded-full bg-obsidian/70 px-2.5 text-[11px] text-ivory/90 ring-1 ring-ivory/15 backdrop-blur"
              >
                <span aria-hidden className="text-[13px] leading-none">−</span>١٠
              </button>
              <button
                type="button"
                onClick={() => skip(10)}
                aria-label="قدّم ١٠ ثواني"
                className="num inline-flex h-8 items-center gap-1 rounded-full bg-obsidian/70 px-2.5 text-[11px] text-ivory/90 ring-1 ring-ivory/15 backdrop-blur"
              >
                <span aria-hidden className="text-[13px] leading-none">+</span>١٠
              </button>

              <span className="num ms-0.5 hidden text-[10.5px] text-ivory/60 sm:inline">
                {clock(pos)}{total ? ` / ${clock(total)}` : ''}
              </span>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === 'speed' ? null : 'speed')}
                  className="num inline-flex h-8 items-center rounded-full bg-obsidian/70 px-3 text-[11.5px] text-ivory/85 ring-1 ring-ivory/15 backdrop-blur"
                >
                  {rate === 1 ? 'سرعة ١×' : `${rate}×`}
                </button>
                {openMenu === 'speed' ? (
                  <div className="absolute bottom-10 start-0 flex flex-col overflow-hidden rounded-2xl bg-obsidian/95 p-1 ring-1 ring-ivory/15 backdrop-blur">
                    {SPEEDS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSpeed(s)}
                        className={cn('num rounded-xl px-4 py-1.5 text-start text-[12px]', s === rate ? 'bg-lime/20 text-ivory' : 'text-ivory/70')}
                      >
                        {s}×
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              {youtubeId ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenMenu(openMenu === 'quality' ? null : 'quality')}
                    className="inline-flex h-8 items-center rounded-full bg-obsidian/70 px-3 text-[11.5px] text-ivory/85 ring-1 ring-ivory/15 backdrop-blur"
                  >
                    {QUALITY_LABEL[quality] ?? quality}
                  </button>
                  {openMenu === 'quality' ? (
                    <div className="absolute bottom-10 start-0 flex flex-col overflow-hidden rounded-2xl bg-obsidian/95 p-1 ring-1 ring-ivory/15 backdrop-blur">
                      {['auto', ...levels].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setQualityLevel(q)}
                          className={cn('rounded-xl px-4 py-1.5 text-start text-[12px]', q === quality ? 'bg-lime/20 text-ivory' : 'text-ivory/70')}
                        >
                          {QUALITY_LABEL[q] ?? q}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={rotate}
              aria-label={landscape ? 'رجوع للطول' : 'تدوير الشاشة'}
              className="pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-full bg-obsidian/70 px-3 text-[11.5px] text-ivory/85 ring-1 ring-ivory/15 backdrop-blur"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="7" width="13" height="10" rx="2" />
                <path d="M18 8.5a5 5 0 0 1 0 7" />
                <path d="M20.5 6.5 18 8.5l2.5 2" />
              </svg>
              {landscape ? 'طول' : 'عرض'}
            </button>
          </div>
        </>
      ) : null}

      {process.env.NODE_ENV !== 'production' && actualQuality ? (
        <span className="pointer-events-none absolute end-2 top-2 rounded bg-obsidian/60 px-1.5 py-0.5 text-[10px] text-ivory/50">q:{actualQuality}</span>
      ) : null}
      {!ready && youtubeId ? <span className="pointer-events-none absolute inset-0 grid place-items-center text-[12px] text-ivory/40">بيحمّل...</span> : null}
    </div>
  );
}
