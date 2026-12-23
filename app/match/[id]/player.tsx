"use client";
import { useEffect, useRef, useState } from "react";

export function Player({ id }: { id: number }) {
  const video = useRef<HTMLVideoElement>(null);
  const lastLoad = useRef(0);
  const [speed, setSpeed] = useState(1);
  const [error, setError] = useState("");

  async function load() {
    const v = video.current;
    if (!v) return;
    lastLoad.current = Date.now();
    const at = v.currentTime, resume = at > 0 && !v.paused;
    try {
      const res = await fetch(`/api/play/${id}`);
      if (!res.ok) throw new Error();
      v.src = (await res.json()).url;
      v.currentTime = at;
      v.playbackRate = v.defaultPlaybackRate;
      setError("");
      if (resume) v.play().catch(() => {});
    } catch {
      setError("The video couldn't be loaded. Reload the page to try again.");
    }
  }
  useEffect(() => { load(); }, [id]);

  // A playback link expires, so an error on an older link means: fetch a fresh one and carry on.
  const onError = () => Date.now() - lastLoad.current > 60_000 ? load() : setError("The video couldn't be played. Reload the page to try again.");
  const jump = (s: number) => { const v = video.current; if (v) { if (Math.abs(s) < 1) v.pause(); v.currentTime += s; } };
  const pick = (s: number) => { setSpeed(s); if (video.current) video.current.defaultPlaybackRate = video.current.playbackRate = s; };

  return (
    <>
      <video ref={video} controls playsInline preload="metadata" onError={onError} />
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row" role="group" aria-label="Playback controls">
        <button onClick={() => jump(-5)}>Back 5 s</button>
        <button onClick={() => jump(-0.04)}>Previous frame</button>
        <button onClick={() => jump(0.04)}>Next frame</button>
        <button onClick={() => jump(5)}>Forward 5 s</button>
        {[0.25, 0.5, 1].map((s) => <button key={s} aria-pressed={speed === s} onClick={() => pick(s)}>{s}x</button>)}
      </div>
    </>
  );
}
