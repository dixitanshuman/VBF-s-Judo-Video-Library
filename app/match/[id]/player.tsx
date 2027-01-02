"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Liquid } from "./liquid";
import { Turntable } from "./turntable";
import { useWords } from "../../words-context";

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
const ICONS = {
  play: "M8 5v14l11-7z", pause: "M7 5h3.500v14H7zM13.500 5H17v14h-3.500z",
  back: "M12 5V1.500L6.500 6 12 10.500V7a6.500 6.500 0 1 1-6.500 6.500h-2A8.500 8.500 0 1 0 12 5z", forward: "M12 5V1.500L17.500 6 12 10.500V7a6.500 6.500 0 1 0 6.500 6.500h2A8.500 8.500 0 1 1 12 5z",
  previous: "M15 6v12l-8-6zM5 6h2v12H5z", next: "M9 6v12l8-6zM17 6h2v12h-2z",
  bulb: "M12 2a7 7 0 0 0-4 12.700V17h8v-2.300A7 7 0 0 0 12 2zM8.500 18.500h7V20h-7zM10 21h4v1.500h-4z",
  full: "M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z", small: "M8 4h2v6H4V8h4zM14 4h2v4h4v2h-6zM4 14h6v6H8v-4H4zM14 14h6v2h-4v4h-2z",
};
const Icon = ({ name }: { name: keyof typeof ICONS }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** The parts of YouTube's own player that the remote uses. See developers.google.com/youtube/iframe_api_reference */
type Tube = { playVideo(): void; pauseVideo(): void; seekTo(s: number, ahead: boolean): void; setPlaybackRate(r: number): void; getCurrentTime(): number; getDuration(): number; destroy(): void };
type TubeApi = { Player: new (frame: HTMLIFrameElement, options: { events: Record<string, (e: { data: number }) => void> }) => Tube };
type TubeWindow = Window & { YT?: TubeApi; onYouTubeIframeAPIReady?: () => void };
let api: Promise<TubeApi> | undefined;
/** Loads YouTube's remote-control script once. It fails if the script is blocked. */
const tubeApi = () => (api ??= new Promise<TubeApi>((ready, fail) => {
  const win = window as TubeWindow;
  if (win.YT?.Player) return ready(win.YT);
  win.onYouTubeIframeAPIReady = () => ready(win.YT!);
  const script = document.createElement("script");
  script.src = "https://www.youtube.com/iframe_api";
  script.onerror = () => { api = undefined; script.remove(); fail(new Error("blocked")); };
  document.head.append(script);
}));

/** A drop of liquid metal that saves our own clip. Pressed, it ripples and turns green, and the arrow becomes a tick. */
function Save({ id }: { id: number }) {
  const w = useWords();
  const [saved, setSaved] = useState(0);
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(0), 2600);
    return () => clearTimeout(timer);
  }, [saved]);
  return (
    <a className="save" href={`/api/play/${id}?download=1`} aria-label={w.download} title={w.download} data-saved={saved > 0} onClick={() => setSaved((n) => n + 1)}>
      <Liquid />
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <path className="arrow" d="M22 13v13M16.500 21l5.500 5.500 5.500-5.500" /><path className="tray" d="M15.500 31h13" />
        <path className="tick" d="M14.500 22.500l5.500 5.500 10-11" pathLength="1" />
      </svg>
    </a>
  );
}

type Props = { id: number; clip: boolean; youtube: { id: string; start: number; end: number | null } | null; children: ReactNode; pager: ReactNode };
/** Going to the next match keeps the lights as they were. */
let lightsWereOff = false;

/** The theatre: a screen, the house lights and one remote that works for our own clips and for YouTube. Times are counted from the start of the match. */
export function Theatre({ id, clip, youtube, children, pager }: Props) {
  const w = useWords();
  const stage = useRef<HTMLElement>(null), video = useRef<HTMLVideoElement>(null), frame = useRef<HTMLIFrameElement>(null), glow = useRef<HTMLCanvasElement>(null);
  const tube = useRef<Tube>(null);
  const lastLoad = useRef(0), sleep = useRef(0);
  /** While the record is held: the moment to show next, if the match was playing, and when YouTube was last asked to jump. */
  const held = useRef<{ want: number; resume: boolean; asked: number } | null>(null);
  const [src, setSrc] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "plain">("loading");
  const [playing, setPlaying] = useState(false), [begun, setBegun] = useState(false);
  const [time, setTime] = useState(0), [length, setLength] = useState(0);
  const [speed, setSpeed] = useState(1), [error, setError] = useState("");
  const [dark, setDark] = useState(() => lightsWereOff), [full, setFull] = useState(false), [canFull, setCanFull] = useState(false);
  const [idle, setIdle] = useState(false), [presses, setPresses] = useState(0);
  useEffect(() => { lightsWereOff = dark; }, [dark]);
  const from = youtube?.start ?? 0;

  async function load() {
    const v = video.current;
    if (!v) return;
    lastLoad.current = Date.now();
    const at = v.currentTime, resume = at > 0 && !v.paused;
    try {
      const res = await fetch(`/api/play/${id}`);
      if (!res.ok) throw new Error();
      v.src = (await res.json()).url;
      // A phone shows a black screen until it is asked for a moment of the video.
      v.currentTime = at || 0.01;
      v.playbackRate = v.defaultPlaybackRate;
      setError("");
      if (resume) v.play().catch(() => {});
    } catch {
      setError(w.loadError);
    }
  }
  // A playback link expires, so an error on an older link means: fetch a fresh one and carry on.
  const onError = () => Date.now() - lastLoad.current > 60_000 ? load() : setError(w.playError);

  useEffect(() => {
    setCanFull(document.fullscreenEnabled);
    if (clip) load();
  }, [id]);

  // YouTube: connect the remote. If that isn't possible, show YouTube's own buttons instead.
  useEffect(() => {
    if (clip || !youtube) return;
    const address = (own: boolean) => `https://www.youtube-nocookie.com/embed/${youtube.id}?start=${from}&rel=0&playsinline=1`
      + (own ? youtube.end ? `&end=${youtube.end}` : "" : `&controls=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`);
    let gone = false, connected = false;
    const plain = () => { if (!gone && !connected) { gone = true; setSrc(address(true)); setState("plain"); } };
    const wait = setTimeout(plain, 10_000);
    setSrc(address(false));
    tubeApi().then((YT) => {
      if (gone || !frame.current) return;
      const player = new YT.Player(frame.current, { events: {
        onReady: () => {
          if (gone) return;
          connected = true; clearTimeout(wait); tube.current = player;
          setLength((youtube.end ?? player.getDuration()) - from); setState("ready");
        },
        onStateChange: (e) => { if (e.data === 1) setBegun(true); if (e.data !== 3) setPlaying(e.data === 1); },
        onError: plain,
      } });
    }).catch(plain);
    // The match is a short part of a day-long stream, so stop at its end and go back to its start.
    const tick = setInterval(() => {
      const t = tube.current?.getCurrentTime();
      if (t === undefined || held.current) return;
      if (youtube.end && t >= youtube.end) { tube.current!.pauseVideo(); tube.current!.seekTo(from, true); setTime(0); }
      else setTime(Math.max(0, t - from));
    }, 200);
    return () => { gone = true; clearTimeout(wait); clearInterval(tick); tube.current = null; };
  }, [id]);

  const seek = (t: number) => {
    const to = Math.min(Math.max(0, t), length || t);
    setTime(to);
    if (video.current) video.current.currentTime = to; else tube.current?.seekTo(from + to, true);
  };
  const now = () => video.current ? video.current.currentTime : Math.max(0, (tube.current?.getCurrentTime() ?? from) - from);
  const toggle = () => {
    const v = video.current;
    if (v) { if (v.paused) v.play().catch(() => {}); else v.pause(); }
    else if (playing) tube.current?.pauseVideo(); else tube.current?.playVideo();
  };
  const step = (s: number) => { video.current?.pause(); seek(now() + s); };
  const drag = (t: number) => {
    const v = video.current;
    if (!held.current) { held.current = { want: t, resume: playing, asked: 0 }; if (v) v.pause(); else tube.current?.pauseVideo(); }
    const h = held.current;
    h.want = t; setTime(t);
    // One jump at a time, or the picture would stand still until the hand stops. The next one starts when this one is shown.
    if (v) { if (!v.seeking) v.currentTime = t; }
    else if (Date.now() - h.asked > 250) { h.asked = Date.now(); tube.current?.seekTo(from + t, true); }
  };
  const drop = (t: number) => {
    const resume = held.current?.resume;
    held.current = null;
    seek(t);
    if (resume) { if (video.current) video.current.play().catch(() => {}); else tube.current?.playVideo(); }
  };
  const pick = (s: number) => {
    setSpeed(s);
    if (video.current) video.current.defaultPlaybackRate = video.current.playbackRate = s; else tube.current?.setPlaybackRate(s);
  };
  const lights = () => {
    setDark(!dark);
    if (!dark) stage.current?.scrollIntoView({ block: stage.current.offsetHeight > innerHeight ? "start" : "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const fullScreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    // A phone turns sideways by itself where the browser allows it.
    else stage.current?.requestFullscreen().then(() => (screen.orientation as unknown as { lock?(o: string): Promise<void> }).lock?.("landscape").catch(() => {})).catch(() => {});
  };
  /** Every press blinks the light on the remote. */
  const press = (act: () => void) => () => { setPresses((n) => n + 1); act(); };

  /** In full screen the remote goes away while a clip plays, and comes back on any touch or movement. */
  const wake = () => {
    setIdle(false);
    clearTimeout(sleep.current);
    sleep.current = window.setTimeout(() => setIdle(true), 2800);
  };
  useEffect(() => {
    const change = () => { setFull(document.fullscreenElement === stage.current); wake(); };
    document.addEventListener("fullscreenchange", change);
    return () => { document.removeEventListener("fullscreenchange", change); clearTimeout(sleep.current); };
  }, []);

  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => {
      const on = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || on.closest("textarea, select, input:not([type=range])")) return;
      const act = e.key === "ArrowLeft" ? () => seek(now() - 5) : e.key === "ArrowRight" ? () => seek(now() + 5)
        : e.key === " " && !on.closest("button, a") ? toggle : e.key === "l" ? lights : e.key === "f" && canFull ? fullScreen
        : e.key === "Escape" && dark ? () => setDark(false) : null;
      if (!act || (state === "plain" && !["l", "f", "Escape"].includes(e.key))) return;
      e.preventDefault(); wake(); press(act)();
    };
    // Moving with the Tab key to something in the dark turns the lights back on.
    const focus = (e: FocusEvent) => { if (dark && !stage.current?.contains(e.target as Node)) setDark(false); };
    addEventListener("keydown", key); document.addEventListener("focusin", focus);
    return () => { removeEventListener("keydown", key); document.removeEventListener("focusin", focus); };
  });

  // The wall behind the screen takes on the colours of the clip.
  useEffect(() => {
    const paint = () => { const v = video.current; if (v && v.readyState > 1) glow.current?.getContext("2d")?.drawImage(v, 0, 0, 32, 18); };
    paint();
    if (!playing || !clip) return;
    const timer = setInterval(paint, 120);
    return () => clearInterval(timer);
  }, [playing, begun, clip]);

  const off = clip ? !length : state !== "ready";
  return (
    <div className="theatre" data-dark={dark} data-clip={clip} data-idle={full && clip && playing && idle}>
      <div className="veil" onClick={() => setDark(false)} />
      <section className="stage" ref={stage} onPointerMove={wake} aria-label={w.video}>
        <i className="curtain" /><i className="curtain right" />
        <div className="bill">{children}</div>
        <div className="screen" data-playing={playing}>
          <canvas className="glow" ref={glow} width={32} height={18} aria-hidden="true" />
          {clip ? <>
            <video ref={video} playsInline preload="metadata" onError={onError} onClick={() => { if (!(full && idle)) toggle(); wake(); }}
              onPlay={() => { setPlaying(true); setBegun(true); }} onPause={() => setPlaying(false)} onSeeked={() => { const v = video.current!; glow.current?.getContext("2d")?.drawImage(v, 0, 0, 32, 18); const h = held.current; if (h && Math.abs(h.want - v.currentTime) > 0.02) v.currentTime = h.want; }}
              onTimeUpdate={(e) => { if (!held.current) setTime(e.currentTarget.currentTime); }} onDurationChange={(e) => setLength(e.currentTarget.duration || 0)} />
            {!begun && length > 0 && <button type="button" className="begin" onClick={press(toggle)} aria-label={w.play}><Icon name="play" /></button>}
          </> : src && <iframe key={src} ref={frame} title={w.onYoutube} src={src} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen />}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="remote" role="group" aria-label={w.controls}>
          <i className="led" key={presses} />
          {state !== "plain" && <>
            <Turntable playing={playing} off={off} time={time} length={length} speed={speed} label={playing ? w.pause : w.play} hint={w.turnRecord} now={now} toggle={press(toggle)} drag={drag} drop={drop} />
            <div className="reel">
              <span>{clock(time)}</span>
              <input type="range" min={0} max={length || 1} step="any" value={Math.min(time, length || 1)} disabled={off} aria-label={w.position} aria-valuetext={`${clock(time)} / ${clock(length)}`}
                style={{ "--at": `${length ? (Math.min(time, length) / length) * 100 : 0}%` } as CSSProperties} onChange={(e) => seek(+e.target.value)} />
              <span>{clock(length)}</span>
              {clip && <Save id={id} />}
            </div>
            <div className="keys">
              <button type="button" disabled={off} onClick={press(() => seek(now() - 5))} aria-label={w.back5} title={w.back5}><Icon name="back" /><b>5</b></button>
              {clip && <button type="button" disabled={off} onClick={press(() => step(-0.04))} aria-label={w.previousFrame} title={w.previousFrame}><Icon name="previous" /></button>}
              {clip && <button type="button" disabled={off} onClick={press(() => step(0.04))} aria-label={w.nextFrame} title={w.nextFrame}><Icon name="next" /></button>}
              <button type="button" disabled={off} onClick={press(() => seek(now() + 5))} aria-label={w.forward5} title={w.forward5}><Icon name="forward" /><b>5</b></button>
            </div>
            <div className="speeds" role="group" aria-label={w.speed}>
              {SPEEDS.map((s) => <button key={s} type="button" disabled={off} aria-pressed={speed === s} onClick={press(() => pick(s))}>{s}<span>×</span></button>)}
            </div>
          </>}
          <div className="house">
            <button type="button" className="bulb" onClick={press(lights)} aria-label={dark ? w.lightsOn : w.lightsOff} title={dark ? w.lightsOn : w.lightsOff}><Icon name="bulb" /><span>{dark ? w.lightsOn : w.lightsOff}</span></button>
            {canFull && <button type="button" onClick={press(fullScreen)} aria-label={full ? w.exitFull : w.fullScreen} title={full ? w.exitFull : w.fullScreen}><Icon name={full ? "small" : "full"} /></button>}
          </div>
        </div>
        {pager}
      </section>
    </div>
  );
}
