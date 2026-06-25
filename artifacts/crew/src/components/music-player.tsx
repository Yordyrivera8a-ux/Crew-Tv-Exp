import { useState, useEffect, useRef } from "react";

declare global {
  interface Window {
    YT: {
      Player: new (id: string, config: object) => YTPlayer;
      PlayerState: { PLAYING: number; PAUSED: number; ENDED: number };
    };
    onYouTubeIframeAPIReady: () => void;
  }
}

interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  unMute(): void;
  mute(): void;
  isMuted(): boolean;
  setVolume(vol: number): void;
  loadVideoById(id: string): void;
  destroy(): void;
}

const TRACK = { title: "SHE'S A 10 BUT", artist: "ARTAN", videoId: "uBLIgvMRHg8" };

export function MusicPlayer() {
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [finished, setFinished] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const playerRef = useRef<YTPlayer | null>(null);
  const unlockedRef = useRef(false);
  const doneRef = useRef(false);

  // Intenta desmutar — retorna true si lo logró
  const tryUnmute = () => {
    if (unlockedRef.current || !playerRef.current) return;
    unlockedRef.current = true;
    playerRef.current.unMute();
    playerRef.current.setVolume(75);
    setMuted(false);
  };

  useEffect(() => {
    const initPlayer = () => {
      playerRef.current = new window.YT.Player("yt-player-container", {
        height: "1",
        width: "1",
        videoId: TRACK.videoId,
        playerVars: {
          autoplay: 1,
          controls: 0,
          loop: 0,
          mute: 1,
          playsinline: 1,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
          iv_load_policy: 3,
        },
        events: {
          onReady: (event: { target: YTPlayer }) => {
            event.target.setVolume(75);
            event.target.playVideo();
            setPlaying(true);
            setMuted(true);
            // Intento inmediato de desmutar — funciona si el navegador
            // hereda la interacción del link externo (WhatsApp, Instagram, etc.)
            setTimeout(() => {
              if (!unlockedRef.current && playerRef.current) {
                playerRef.current.unMute();
                playerRef.current.setVolume(75);
                // Si el navegador lo bloqueó, volverá a mutear solo — el listener
                // de primer toque se encarga del resto
                if (!playerRef.current.isMuted()) {
                  unlockedRef.current = true;
                  setMuted(false);
                }
              }
            }, 300);
          },
          onStateChange: (event: { data: number }) => {
            if (event.data === window.YT.PlayerState.PLAYING) {
              setPlaying(true);
            } else if (event.data === window.YT.PlayerState.PAUSED) {
              setPlaying(false);
            } else if (event.data === window.YT.PlayerState.ENDED) {
              if (doneRef.current) return;
              doneRef.current = true;
              playerRef.current?.stopVideo();
              setPlaying(false);
              setFinished(true);
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const existing = document.getElementById("yt-api-script");
      if (!existing) {
        const script = document.createElement("script");
        script.id = "yt-api-script";
        script.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(script);
      }
      window.onYouTubeIframeAPIReady = initPlayer;
    }

    return () => {
      playerRef.current?.destroy();
    };
  }, []);

  // Primer toque/click en cualquier parte → desmuta inmediatamente
  useEffect(() => {
    const unlock = () => {
      tryUnmute();
      document.removeEventListener("click", unlock, true);
      document.removeEventListener("touchstart", unlock, true);
      document.removeEventListener("keydown", unlock, true);
    };
    document.addEventListener("click", unlock, true);
    document.addEventListener("touchstart", unlock, true);
    document.addEventListener("keydown", unlock, true);
    return () => {
      document.removeEventListener("click", unlock, true);
      document.removeEventListener("touchstart", unlock, true);
      document.removeEventListener("keydown", unlock, true);
    };
  }, []);

  // crew:intro-ended también puede desmutar
  useEffect(() => {
    const handler = () => tryUnmute();
    document.addEventListener("crew:intro-ended", handler);
    return () => document.removeEventListener("crew:intro-ended", handler);
  }, []);

  const toggleMute = () => {
    if (!playerRef.current || finished) return;
    if (muted) {
      tryUnmute();
    } else {
      playerRef.current.mute();
      setMuted(true);
    }
  };

  const togglePlay = () => {
    if (!playerRef.current || finished) return;
    if (playing) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  };

  return (
    <>
      {/* Hidden YouTube iframe */}
      <div
        style={{
          position: "fixed",
          top: "-2px",
          left: "-2px",
          width: "1px",
          height: "1px",
          overflow: "hidden",
          opacity: 0,
          pointerEvents: "none",
        }}
      >
        <div id="yt-player-container" />
      </div>

      {/* PILL flotante */}
      <div className="music-player-float">
        {expanded && !finished && (
          <div className="music-player-panel">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs tracking-[0.3em] text-muted-foreground">CREW RADIO</span>
              <button onClick={() => setExpanded(false)} className="text-muted-foreground hover:text-foreground text-xs">[×]</button>
            </div>
            <div className="mb-4">
              <div className="text-xs font-bold tracking-widest truncate">{TRACK.title}</div>
              <div className="text-xs text-muted-foreground tracking-widest">{TRACK.artist}</div>
            </div>
            <div className="flex items-center justify-between">
              <button
                onClick={togglePlay}
                className="w-8 h-8 border border-foreground flex items-center justify-center hover:bg-foreground hover:text-background transition-colors text-xs"
              >
                {playing ? "⏸" : "▶"}
              </button>
              <button
                onClick={toggleMute}
                className="text-xs tracking-widest text-muted-foreground hover:text-foreground transition-colors"
              >
                {muted ? "🔇 MUTE" : "🔊 ON"}
              </button>
            </div>
          </div>
        )}

        <button
          onClick={() => !finished && setExpanded((e) => !e)}
          className="music-pill"
          style={{ opacity: finished ? 0.4 : 1 }}
        >
          <span className={`music-bars ${playing && !muted ? "active" : ""}`}>
            <span /><span /><span /><span />
          </span>
          <span className="text-xs tracking-[0.2em] uppercase leading-none">
            {finished ? "— TERMINADO —" : playing ? TRACK.title : "CREW RADIO"}
          </span>
        </button>
      </div>
    </>
  );
}
