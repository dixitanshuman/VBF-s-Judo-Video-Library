"use client";
import { useEffect, useRef, useState } from "react";
import { useWords } from "../words-context";

/** A rendered uchi mata on a loop, in full HD, with a smaller file for phones. It stays on the still picture when animations are turned off. */
export function Scene() {
  const w = useWords();
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) video.current?.play().catch(() => {});
  }, []);

  const toggle = () => (playing ? video.current?.pause() : video.current?.play().catch(() => {}));
  return (
    <>
      <video ref={video} className="scene" poster="/throw.jpg" muted loop playsInline preload="metadata"
        aria-hidden="true" tabIndex={-1} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}>
        <source src="/throw-small.mp4" type="video/mp4" media="(max-width: 700px)" />
        <source src="/throw.mp4" type="video/mp4" />
      </video>
      <button type="button" className="motion" onClick={toggle}>{playing ? w.pauseMotion : w.playMotion}</button>
    </>
  );
}
