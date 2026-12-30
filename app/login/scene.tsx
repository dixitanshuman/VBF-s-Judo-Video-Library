"use client";
import { useEffect, useRef, useState } from "react";
import { useWords } from "../words-context";

/** Same rule as the stacked layout in globals.css. */
const STACKED = "(max-width: 1100px), (max-aspect-ratio: 4/3)";

/** An uchi mata in brush and ink, on a loop. The stacked layout gets a tighter crop. It stays still when animations are turned off. */
export function Scene() {
  const w = useWords();
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const play = () => {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) video.current?.play().catch(() => {});
    };
    // The browser picks a source only once, so pick again when the layout changes.
    const stacked = matchMedia(STACKED);
    const swap = () => {
      video.current?.load();
      play();
    };
    play();
    stacked.addEventListener("change", swap);
    return () => stacked.removeEventListener("change", swap);
  }, []);

  const toggle = () => (playing ? video.current?.pause() : video.current?.play().catch(() => {}));
  return (
    <>
      <video ref={video} className="scene" muted loop playsInline preload="metadata"
        aria-hidden="true" tabIndex={-1} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}>
        <source src="/ink-small.mp4" type="video/mp4" media={STACKED} />
        <source src="/ink.mp4" type="video/mp4" />
      </video>
      <button type="button" className="motion" onClick={toggle}>{playing ? w.pauseMotion : w.playMotion}</button>
    </>
  );
}
