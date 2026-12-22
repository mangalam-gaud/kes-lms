import { useRef, useState, useEffect, useCallback } from 'react';
import { Slider } from '../ui/slider';
import { Button } from '../ui/button';
import { cn } from '@/lib/utils';

interface WatermarkConfig {
  name: string;
  studentId: string;
}

interface VideoPlayerProps {
  src: string;
  poster?: string;
  watermark?: WatermarkConfig;
  onProgress?: (percentage: number, position: number) => void;
  onComplete?: () => void;
  onWatchEvent?: (eventType: string, metadata?: any) => void;
  initialPosition?: number;
  className?: string;
}

export function VideoPlayer({
  src,
  poster,
  watermark,
  onProgress,
  onComplete,
  onWatchEvent,
  initialPosition = 0,
  className,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const completedRef = useRef(false);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval>>();
  const heartbeatIntervalRef = useRef<ReturnType<typeof setInterval>>();
  const lastSeekTime = useRef(0);

  useEffect(() => {
    if (initialPosition > 0 && videoRef.current) {
      videoRef.current.currentTime = initialPosition;
    }
  }, [initialPosition]);

  useEffect(() => {
    const handleVisibility = () => {
      if (onWatchEvent) onWatchEvent(document.hidden ? 'tab_hidden' : 'tab_visible');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [onWatchEvent]);

  useEffect(() => {
    const handleFocus = () => { if (onWatchEvent) onWatchEvent('window_focus'); };
    const handleBlur = () => { if (onWatchEvent) onWatchEvent('window_blur'); };
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
    };
  }, [onWatchEvent]);

  useEffect(() => {
    if (isPlaying) {
      heartbeatIntervalRef.current = setInterval(() => {
        if (onWatchEvent) onWatchEvent('heartbeat');
      }, 30000);
      progressIntervalRef.current = setInterval(() => {
        if (videoRef.current) {
          const percentage = duration > 0 ? (videoRef.current.currentTime / duration) * 100 : 0;
          setCurrentTime(videoRef.current.currentTime);
          onProgress?.(percentage, Math.floor(videoRef.current.currentTime));
        }
      }, 5000);
    }
    return () => {
      clearInterval(heartbeatIntervalRef.current);
      clearInterval(progressIntervalRef.current);
    };
  }, [isPlaying, duration, onProgress, onWatchEvent]);

  const handleTimeUpdate = useCallback(() => {
    if (!videoRef.current) return;
    const ct = videoRef.current.currentTime;
    if (duration > 0 && (ct / duration) * 100 >= 60 && !completedRef.current) {
      completedRef.current = true;
      onComplete?.();
    }
  }, [duration, onComplete]);

  const handleSeeked = useCallback(() => {
    if (!videoRef.current) return;
    const ct = videoRef.current.currentTime;
    if (ct > lastSeekTime.current + 1) {
      videoRef.current.currentTime = lastSeekTime.current;
      if (onWatchEvent) onWatchEvent('seek_forward', { from: lastSeekTime.current, to: ct });
    } else if (ct < lastSeekTime.current) {
      if (onWatchEvent) onWatchEvent('seek_backward', { from: lastSeekTime.current, to: ct });
    }
  }, [onWatchEvent]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
  };

  const handleSliderChange = (value: number[]) => {
    if (!videoRef.current) return;
    const newTime = (value[0] / 100) * duration;
    if (newTime < videoRef.current.currentTime) {
      lastSeekTime.current = videoRef.current.currentTime;
      videoRef.current.currentTime = newTime;
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  return (
    <div ref={containerRef} className={cn('relative group overflow-hidden rounded-sm border border-border bg-surface-0', className)}>
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        className="w-full h-full object-contain"
        onTimeUpdate={handleTimeUpdate}
        onSeeked={handleSeeked}
        onPlay={() => { setIsPlaying(true); if (onWatchEvent) onWatchEvent('play'); }}
        onPause={() => { setIsPlaying(false); if (onWatchEvent) onWatchEvent('pause'); }}
        onLoadedMetadata={() => { if (videoRef.current) setDuration(videoRef.current.duration); }}
        onEnded={() => { setIsPlaying(false); completedRef.current = true; onComplete?.(); }}
        playsInline
        preload="metadata"
      />

      {watermark && (
        <div className="absolute top-3 left-3 pointer-events-none z-10">
          <div className="rounded-sm border border-linen-100/15 bg-surface-0/75 px-2 py-1 font-mono text-[11px] tabular-nums text-linen-100/60">
            {watermark.name} | {watermark.studentId} | {new Date().toLocaleDateString()}
          </div>
        </div>
      )}

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <Button
          variant="ghost"
          size="icon"
          aria-label={isPlaying ? 'Pause video' : 'Play video'}
          className="pointer-events-auto h-14 w-14 rounded-sm border border-linen-100/25 bg-surface-0/75 text-linen-100 opacity-0 transition-opacity hover:bg-surface-0/90 hover:text-linen-50 group-hover:opacity-100"
          onClick={togglePlay}
        >
          {isPlaying ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          )}
        </Button>
      </div>

      <div className="absolute bottom-0 left-0 right-0 border-t border-linen-100/15 bg-surface-0/85 p-3 backdrop-blur-sm opacity-0 transition-opacity group-hover:opacity-100">
        <Slider
          value={[duration > 0 ? (currentTime / duration) * 100 : 0]}
          onValueChange={handleSliderChange}
          max={100}
          step={0.1}
          className="mb-2"
        />
        <div className="flex items-center justify-between text-linen-100 text-xs">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="h-8 w-8 text-linen-100 hover:bg-linen-100/10 hover:text-linen-50"
              onClick={togglePlay}
            >
              {isPlaying ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              )}
            </Button>
            <span className="font-mono tabular-nums">{formatTime(currentTime)} / {formatTime(duration)}</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle fullscreen"
            className="h-8 w-8 text-linen-100 hover:bg-linen-100/10 hover:text-linen-50"
            onClick={toggleFullscreen}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
          </Button>
        </div>
      </div>
    </div>
  );
}
