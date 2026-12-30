"use client";
import { useEffect, useRef, useState } from "react";

/** A rendered shoulder throw on a loop. It stays on the still picture when animations are turned off. */
export function Scene() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) video.current?.play().catch(() => {});
  }, []);

  const toggle = () => (playing ? video.current?.pause() : video.current?.play().catch(() => {}));
  return (
    <>
      <video ref={video} className="scene" src="/throw.mp4" poster="/throw.jpg" muted loop playsInline preload="metadata"
        aria-hidden="true" tabIndex={-1} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button type="button" className="motion" onClick={toggle}>{playing ? "Pause motion" : "Play motion"}</button>
    </>
  );
}
