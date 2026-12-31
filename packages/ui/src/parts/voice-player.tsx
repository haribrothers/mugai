import { Pause, Play } from "lucide-react";
import {
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { mmss } from "#lib/days";
import { clamp, cn } from "#lib/utils";
import { useWords } from "#lib/words";

/** The peaks of a sound for so many bars: each bar is as high as the loudest moment in it. */
export function fitPeaks(peaks: readonly number[], count: number): number[] {
  if (!peaks.length) return Array.from({ length: count }, () => 0.08);
  return Array.from({ length: count }, (_, i) => {
    const from = Math.floor((i / count) * peaks.length);
    const to = Math.max(from + 1, Math.floor(((i + 1) / count) * peaks.length));
    return Math.max(...peaks.slice(from, to));
  });
}

const speeds = [1, 1.5, 2, 0.75];
/** The least room for one bar and the gap beside it, in px. */
const least = 4;

export interface VoicePlayerHandle {
  /** Plays from a second on. Without a sound it only shows the place. */
  playFrom: (seconds: number) => void;
}
export interface VoicePlayerProps {
  /** How long it lasts, in seconds. */
  seconds: number;
  /** How loud each moment is, 0 to 1. */
  peaks?: readonly number[];
  /** The address of the sound. Left out while it isn't on this device: the picture and the length stay. */
  url?: string;
  /** 72 in a page, 88 on the note's own page. Where there is little room there are fewer. Default: 64. */
  bars?: number;
  ref?: Ref<VoicePlayerHandle>;
  className?: string;
}
/** Plays a voice note, with a picture of the sound that can be pressed to jump. */
export function VoicePlayer({ seconds, peaks = [], url, bars = 64, ref, className }: VoicePlayerProps) {
  const words = useWords();
  const audio = useRef<HTMLAudioElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [at, setAt] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [room, setRoom] = useState(bars);
  const total = Math.max(1, seconds);
  const can = Boolean(url);
  const count = Math.min(bars, room);

  const jump = (to: number) => {
    const el = audio.current;
    if (!el) return;
    const next = clamp(to, 0, total - 0.05);
    el.currentTime = next;
    setAt(next);
  };
  const play = () => void audio.current?.play()?.catch(() => setOn(false));
  useImperativeHandle(ref, () => ({
    playFrom: (to) => {
      if (!can) return setAt(clamp(to, 0, total));
      jump(to);
      play();
    },
  }));

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setRoom(Math.floor(el.clientWidth / least) || bars));
    watch.observe(el);
    return () => watch.disconnect();
  }, [bars]);
  useEffect(() => {
    if (!on) return;
    let frame = 0;
    const follow = () => {
      if (audio.current) setAt(audio.current.currentTime);
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [on]);

  const onKeyDown = (e: KeyboardEvent) => {
    const to = {
      ArrowRight: at + 3,
      ArrowUp: at + 3,
      ArrowLeft: at - 3,
      ArrowDown: at - 3,
      PageUp: at + 15,
      PageDown: at - 15,
      Home: 0,
      End: total,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    jump(to);
  };
  const toPointer = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    jump(((e.clientX - box.left) / box.width) * total);
  };

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <button
        type="button"
        disabled={!can}
        title={can ? undefined : words.voice.silent}
        aria-label={on ? words.voice.pause : words.voice.play}
        onClick={() => (on ? audio.current?.pause() : play())}
        className="reach grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-[background-color,scale] duration-fast hover:bg-primary-hover active:scale-95 disabled:opacity-40"
      >
        {on ? (
          <Pause size={16} fill="currentColor" />
        ) : (
          <Play size={16} fill="currentColor" className="ml-0.5" />
        )}
      </button>
      <div
        ref={strip}
        role="slider"
        tabIndex={can ? 0 : -1}
        aria-label={words.voice.position}
        aria-valuemin={0}
        aria-valuemax={Math.round(total)}
        aria-valuenow={Math.round(at)}
        aria-valuetext={mmss(at)}
        aria-disabled={!can}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          if (!can) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          toPointer(e);
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && toPointer(e)}
        className={cn(
          "flex h-9 min-w-0 flex-1 touch-pan-y items-center gap-0.5 rounded-control",
          can && "cursor-pointer",
        )}
      >
        {fitPeaks(peaks, count).map((loud, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a bar is its place in the sound
            key={i}
            className={cn(
              "min-w-px flex-1 rounded-full transition-colors duration-fast",
              at > 0 && i / count <= at / total ? "bg-accent" : "bg-input-hover",
            )}
            style={{ height: `${Math.max(9, loud * 100)}%` }}
          />
        ))}
      </div>
      <span className="w-10 text-right text-meta text-muted-foreground tabular-nums">
        {mmss(at || seconds)}
      </span>
      {can && (
        <button
          type="button"
          aria-label={words.voice.speed(speed)}
          onClick={() => {
            const next = speeds[(speeds.indexOf(speed) + 1) % speeds.length] ?? 1;
            setSpeed(next);
            if (audio.current) audio.current.playbackRate = next;
          }}
          className="h-7 w-11 rounded-control text-meta text-muted-foreground tabular-nums hover:bg-hover hover:text-foreground"
        >
          {speed}×
        </button>
      )}
      {can && (
        // biome-ignore lint/a11y/useMediaCaption: what was said stands in words on the note's own page
        <audio
          ref={audio}
          src={url}
          preload="metadata"
          onPlay={() => setOn(true)}
          onPause={() => setOn(false)}
          onEnded={() => {
            setOn(false);
            setAt(0);
          }}
        />
      )}
    </div>
  );
}

export interface RecordingDotProps {
  /** How long the recording is by now. */
  seconds: number;
  /** It stands still while the recording is paused. */
  paused?: boolean;
  /** Goes back to the recording. */
  onOpen: () => void;
  className?: string;
}
/** A red dot with the time, wherever somebody is, while a recording runs. It leads back to it. */
export function RecordingDot({ seconds, paused, onOpen, className }: RecordingDotProps) {
  const words = useWords();
  const time = mmss(seconds);
  return (
    <button
      type="button"
      aria-label={words.voice.recording(time, Boolean(paused))}
      title={words.voice.back}
      onClick={onOpen}
      className={cn(
        "flex h-7 shrink-0 items-center gap-2 rounded-control px-2 font-medium tabular-nums hover:bg-hover",
        className,
      )}
    >
      <span className={cn("size-2.5 rounded-full bg-(--cv-red-line)", !paused && "animate-pulse")} />
      {time}
    </button>
  );
}
