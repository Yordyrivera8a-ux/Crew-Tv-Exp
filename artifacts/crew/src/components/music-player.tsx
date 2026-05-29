import { useState, useRef, useEffect } from "react";

const TRACKS = [
  {
    title: "STREET LIFE",
    artist: "CREW RADIO",
    src: "https://assets.mixkit.co/music/preview/mixkit-hip-hop-02-614.mp3",
  },
  {
    title: "UNDERGROUND",
    artist: "CREW RADIO",
    src: "https://assets.mixkit.co/music/preview/mixkit-street-life-hip-hop-452.mp3",
  },
  {
    title: "LATE NIGHT",
    artist: "CREW RADIO",
    src: "https://assets.mixkit.co/music/preview/mixkit-lo-fi-chill-hip-hop-408.mp3",
  },
];

export function MusicPlayer() {
  const [playing, setPlaying] = useState(false);
  const [trackIdx, setTrackIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(0.55);
  const [expanded, setExpanded] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const track = TRACKS[trackIdx];

  // Autoplay on mount: try immediately, fallback to first user interaction
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;

    const tryPlay = () => {
      audio.play()
        .then(() => setPlaying(true))
        .catch(() => {
          // Browser blocked autoplay — start on first interaction
          const unlock = () => {
            audio.play()
              .then(() => {
                setPlaying(true);
                cleanup();
              })
              .catch(() => {});
          };
          const cleanup = () => {
            document.removeEventListener("click", unlock);
            document.removeEventListener("keydown", unlock);
            document.removeEventListener("touchstart", unlock);
            document.removeEventListener("scroll", unlock);
          };
          document.addEventListener("click", unlock, { once: true });
          document.addEventListener("keydown", unlock, { once: true });
          document.addEventListener("touchstart", unlock, { once: true });
          document.addEventListener("scroll", unlock, { once: true });
        });
    };

    tryPlay();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track changes while playing
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
  }, [playing, trackIdx]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    setProgress((audio.currentTime / audio.duration) * 100);
  };

  const handleEnded = () => {
    const next = (trackIdx + 1) % TRACKS.length;
    setTrackIdx(next);
  };

  const skipNext = () => {
    setTrackIdx((i) => (i + 1) % TRACKS.length);
    setPlaying(true);
  };

  const skipPrev = () => {
    setTrackIdx((i) => (i - 1 + TRACKS.length) % TRACKS.length);
    setPlaying(true);
  };

  return (
    <>
      <audio
        ref={audioRef}
        src={track.src}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        preload="none"
      />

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

            {/* TRACK INFO */}
            <div className="mb-3">
              <div className="text-xs font-bold tracking-widest truncate">{track.title}</div>
              <div className="text-xs text-muted-foreground tracking-widest">{track.artist}</div>
            </div>

            {/* PROGRESS BAR */}
            <div className="relative h-px bg-border mb-4 cursor-pointer"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const pct = (e.clientX - rect.left) / rect.width;
                if (audioRef.current) audioRef.current.currentTime = pct * audioRef.current.duration;
              }}
            >
              <div
                className="absolute top-0 left-0 h-full bg-foreground transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 w-2 h-2 bg-foreground border border-background"
                style={{ left: `calc(${progress}% - 4px)` }}
              />
            </div>

            {/* CONTROLS */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button onClick={skipPrev} className="text-muted-foreground hover:text-foreground text-xs transition-colors">
                  ⏮
                </button>
                <button
                  onClick={() => setPlaying((p) => !p)}
                  className="w-8 h-8 border border-foreground flex items-center justify-center hover:bg-foreground hover:text-background transition-colors text-xs"
                >
                  {playing ? "⏸" : "▶"}
                </button>
                <button onClick={skipNext} className="text-muted-foreground hover:text-foreground text-xs transition-colors">
                  ⏭
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground text-xs">🔈</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="w-16 accent-white cursor-pointer"
                />
              </div>
            </div>

            {/* TRACK LIST */}
            <div className="mt-4 pt-3 border-t border-border flex flex-col gap-1">
              {TRACKS.map((t, i) => (
                <button
                  key={i}
                  onClick={() => { setTrackIdx(i); setPlaying(true); }}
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
          onClick={() => {
            if (!expanded) setExpanded(true);
            else setPlaying((p) => !p);
          }}
          className="music-pill"
          title="CREW RADIO"
        >
          <span className={`music-bars ${playing ? "active" : ""}`}>
            <span /><span /><span /><span />
          </span>
          <span className="text-xs tracking-[0.2em] uppercase leading-none">
            {playing ? track.title : "CREW RADIO"}
          </span>
        </button>
      </div>
    </>
  );
}
