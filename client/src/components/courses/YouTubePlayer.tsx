import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ExternalLink, Loader2, Play } from 'lucide-react';

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

interface YouTubePlayerProps {
  videoId: string;
  initialPlaybackPosition?: number;
  onPlaybackTimeUpdate?: (positionSeconds: number) => void;
  onVideoEnded?: () => void;
  autoPlay?: boolean;
}

export const YouTubePlayer: React.FC<YouTubePlayerProps> = ({
  videoId,
  initialPlaybackPosition = 0,
  onPlaybackTimeUpdate,
  onVideoEnded,
  autoPlay = false
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const playerIdRef = useRef<string>(`yt-player-${Math.random().toString(36).substring(2, 9)}`);

  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Clean interval helper
  const clearIntervalTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  // Flush current position helper
  const flushCurrentPosition = () => {
    if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
      try {
        const currentTime = Math.floor(playerRef.current.getCurrentTime());
        if (currentTime > 0 && onPlaybackTimeUpdate) {
          onPlaybackTimeUpdate(currentTime);
        }
      } catch (err) {
        // Player might be unmounted
      }
    }
  };

  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);
    setHasError(false);
    setErrorMessage('');
    clearIntervalTimer();

    // Helper to initialize or load video in existing YT player
    const initPlayer = () => {
      if (isCancelled || !containerRef.current) return;

      if (!window.YT || !window.YT.Player) {
        return;
      }

      // If player already exists, load new video
      if (playerRef.current && typeof playerRef.current.loadVideoById === 'function') {
        try {
          playerRef.current.loadVideoById({
            videoId,
            startSeconds: initialPlaybackPosition
          });
          setIsLoading(false);
          return;
        } catch (e) {
          // If reloading fails, destroy and recreate
          try {
            playerRef.current.destroy();
          } catch (_) {}
          playerRef.current = null;
        }
      }

      try {
        playerRef.current = new window.YT.Player(playerIdRef.current, {
          videoId,
          playerVars: {
            autoplay: autoPlay ? 1 : 0,
            start: initialPlaybackPosition > 0 ? Math.floor(initialPlaybackPosition) : 0,
            modestbranding: 1,
            rel: 0,
            origin: window.location.origin
          },
          events: {
            onReady: (event: any) => {
              if (isCancelled) return;
              setIsLoading(false);
              if (initialPlaybackPosition > 0) {
                try {
                  event.target.seekTo(initialPlaybackPosition, true);
                } catch (e) {}
              }
            },
            onStateChange: (event: any) => {
              if (isCancelled) return;
              // 1: PLAYING
              if (event.data === window.YT.PlayerState.PLAYING) {
                clearIntervalTimer();
                intervalRef.current = setInterval(() => {
                  flushCurrentPosition();
                }, 8000);
              }
              // 2: PAUSED
              else if (event.data === window.YT.PlayerState.PAUSED) {
                clearIntervalTimer();
                flushCurrentPosition();
              }
              // 0: ENDED
              else if (event.data === window.YT.PlayerState.ENDED) {
                clearIntervalTimer();
                flushCurrentPosition();
                if (onVideoEnded) {
                  onVideoEnded();
                }
              }
            },
            onError: (event: any) => {
              if (isCancelled) return;
              setIsLoading(false);
              setHasError(true);
              const code = event.data;
              if (code === 101 || code === 150) {
                setErrorMessage('The video owner has restricted embedding. You can still watch it directly on YouTube.');
              } else if (code === 100) {
                setErrorMessage('This video was not found or has been marked private/deleted on YouTube.');
              } else {
                setErrorMessage('YouTube player encountered an issue loading this lesson.');
              }
            }
          }
        });
      } catch (err: any) {
        if (!isCancelled) {
          setIsLoading(false);
          setHasError(true);
          setErrorMessage('Could not initialize the YouTube Player.');
        }
      }
    };

    // Load YouTube IFrame API if not already loaded
    if (!window.YT) {
      const existingScript = document.getElementById('youtube-iframe-api-script');
      if (!existingScript) {
        const tag = document.createElement('script');
        tag.id = 'youtube-iframe-api-script';
        tag.src = 'https://www.youtube.com/iframe_api';
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
      }

      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevCallback) prevCallback();
        initPlayer();
      };
    } else {
      initPlayer();
    }

    return () => {
      isCancelled = true;
      clearIntervalTimer();
      flushCurrentPosition();
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch (_) {}
        playerRef.current = null;
      }
    };
  }, [videoId]);

  return (
    <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-slate-800 shadow-2xl">
      {/* Loading Overlay */}
      {isLoading && !hasError && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-sm text-slate-300">
          <Loader2 className="w-8 h-8 text-brand-500 animate-spin mb-3" />
          <p className="text-xs font-semibold">Preparing distraction-free lesson...</p>
        </div>
      )}

      {/* Embedding Restriction / Error Fallback */}
      {hasError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-slate-900 border border-rose-500/30 text-slate-200">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-3">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-white mb-1">Playback Unavailable in Embedded Mode</h4>
          <p className="text-xs text-slate-400 max-w-md mb-4 leading-relaxed">
            {errorMessage}
          </p>
          <a
            href={`https://www.youtube.com/watch?v=${videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs flex items-center gap-2 shadow-lg transition-all"
          >
            <span>Watch Directly on YouTube</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Embedded IFrame Target Container */}
      <div ref={containerRef} className="w-full h-full">
        <div id={playerIdRef.current} className="w-full h-full" />
      </div>
    </div>
  );
};
