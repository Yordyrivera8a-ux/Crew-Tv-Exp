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
  unMute(): void;
  mute(): void;
  isMuted(): boolean;
  setVolume(vol: number): void;
  loadVideoById(id: string): void;
  destroy(): void;
}

const TRACKS = [
  { title: "SHE'S A 10 BUT", artist: "ARTAN", videoId: "uBLIgvMRHg8" },
  { title: "NO WAY", artist: "ARTAN", videoId: "bfsACtafS0g" },
];

export function MusicPlayer() {
  const [trackIdx, setTrackIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [ready, setReady] = useState(false);
  const [finished, setFinished] = useState(false);
  const playerRef = useRef<YTPlayer | null>(null);
  const trackIdxRef = useRef(trackIdx);
  const unlockedRef = useRef(false);
  trackIdxRef.current = trackIdx;

  useEffect(() => {
    const initPlayer = () => {
      playerRef.current = new window.YT.Player("yt-player-container", {
        height: "1",
        width: "1",
        videoId: TRACKS[0].videoId,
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
            event.target.setVolume(70);
            event.target.playVideo();
            setReady(true);
            setPlaying(true);
            setMuted(true);
          },
          onStateChange: (event: { data: number }) => {
            if (event.data === window.YT.PlayerState.PLAYING) {
              setPlaying(true);
            } else if (event.data === window.YT.PlayerState.PAUSED) {
              setPlaying(false);
            } else if (event.data === window.YT.PlayerState.ENDED) {
              const currentIdx = trackIdxRef.current;
              const nextIdx = currentIdx + 1;
              if (nextIdx < TRACKS.length) {
                setTrackIdx(nextIdx);
                trackIdxRef.current = nextIdx;
                playerRef.current?.loadVideoById(TRACKS[nextIdx].videoId);
                setPlaying(true);
              } else {
                setPlaying(false);
                setFinished(true);
              }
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

  // Desmuta en el primer toque/click del usuario — sin necesidad de botón explícito
  useEffect(() => {
    const unlock = () => {
      if (unlockedRef.current) return;
      unlockedRef.current = true;
      if (playerRef.current) {
        playerRef.current.unMute();
        playerRef.current.setVolume(70);
        setMuted(false);
      }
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

  // También escucha crew:intro-ended por compatibilidad con el banner de intro
  useEffect(() => {
    const handler = () => {
      if (unlockedRef.current) return;
      unlockedRef.current = true;
      if (playerRef.current) {
        playerRef.current.unMute();
        playerRef.current.setVolume(70);
        setMuted(false);
      }
    };
    document.addEventListener("crew:intro-ended", handler);
    return () => document.removeEventListener("crew:intro-ended", handler);
  }, []);

  const toggleMute = () => {
    if (!playerRef.current) return;
    if (muted) {
      playerRef.current.unMute();
      playerRef.current.setVolume(70);
      setMuted(false);
      unlockedRef.current = true;
    } else {
      playerRef.current.mute();
      setMuted(true);
    }
  };

  const togglePlay = () => {
    if (!playerRef.current) return;
    if (playing) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
      setFinished(false);
    }
  };

  const skipTrack = (dir: 1 | -1) => {
    const next = (trackIdx + dir + TRACKS.length) % TRACKS.length;
    setTrackIdx(next);
    trackIdxRef.current = next;
    playerRef.current?.loadVideoById(TRACKS[next].videoId);
    setPlaying(true);
    setFinished(false);
  };

  const track = TRACKS[trackIdx];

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

      <div className="music-player-float">
        {/* EXPANDED PANEL */}
        {expanded && (
          <div className="music-player-panel">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs tracking-[0.3em] text-muted-foreground">CREW RADIO</span>
              <button
                onClick={() => setExpanded(false)}
                className="text-muted-foreground hover:text-foreground text-xs"
              >
                [×]
              </button>
            </div>

            <div className="mb-4">
              <div className="text-xs font-bold tracking-widest truncate">{track.title}</div>
              <div className="text-xs text-muted-foreground tracking-widest">{track.artist}</div>
            </div>

            {/* CONTROLS */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button onClick={() => skipTrack(-1)} className="text-muted-foreground hover:text-foreground text-xs transition-colors">⏮</button>
                <button
                  onClick={togglePlay}
                  className="w-8 h-8 border border-foreground flex items-center justify-center hover:bg-foreground hover:text-background transition-colors text-xs"
                >
                  {playing ? "⏸" : "▶"}
                </button>
                <button onClick={() => skipTrack(1)} className="text-muted-foreground hover:text-foreground text-xs transition-colors">⏭</button>
              </div>
              <button
                onClick={toggleMute}
                className="text-xs tracking-widest text-muted-foreground hover:text-foreground transition-colors"
              >
                {muted ? "🔇 MUTE" : "🔊 ON"}
              </button>
            </div>

            {/* TRACK LIST */}
            <div className="mt-4 pt-3 border-t border-border flex flex-col gap-1">
              {TRACKS.map((t, i) => (
                <button
                  key={i}
                  onClick={() => { setTrackIdx(i); trackIdxRef.current = i; playerRef.current?.loadVideoById(t.videoId); setPlaying(true); setFinished(false); }}
                  className={`text-left text-xs tracking-widest py-1 transition-colors ${
                    i === trackIdx ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {i === trackIdx && playing ? "▶ " : "○ "}{t.title}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* PILL BUTTON */}
        <button
          onClick={() => setExpanded((e) => !e)}
          className="music-pill"
        >
          <span className={`music-bars ${playing && !muted ? "active" : ""}`}>
            <span /><span /><span /><span />
          </span>
          <span className="text-xs tracking-[0.2em] uppercase leading-none">
            {finished ? "CREW RADIO" : playing ? track.title : "CREW RADIO"}
          </span>
        </button>
      </div>
    </>
  );
}
