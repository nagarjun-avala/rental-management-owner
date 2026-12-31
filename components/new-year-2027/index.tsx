"use client";
/**
 * New Year 2027 greeting (1 to 3 January 2027, device time zone).
 * Full-screen fireworks once per device (tap or a key skips), then a card at the top of the dashboard with a close button.
 * Closing it is remembered in localStorage; nothing goes to the server. Reduced motion: no full-screen show, still card.
 * Preview any day with `?ny2027=preview`. To remove: delete this folder and the <NewYear2027 /> line on the dashboard.
 */
import { useEffect, useRef, useSyncExternalStore } from "react";
import { XIcon } from "lucide-react";
import { CARD_LOOP, CARD_STILL_AT, cardShells, drawFireworks, drawSky, planShow } from "./fireworks";
import { greetingStage, PREVIEW_PARAM, PREVIEW_VALUE, STORAGE_KEYS, type GreetingStage } from "./schedule";

const INTRO_SECONDS = 5;
const INTRO_FADE = 0.5;
const CARD_LOOPS = 3; // the card's bursts stop after this many loops and rest on a still frame

// Preview replays on every load, so its flags live in memory instead of localStorage.
const previewFlags: Record<string, boolean> = {};
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

const isPreview = () => new URLSearchParams(window.location.search).get(PREVIEW_PARAM) === PREVIEW_VALUE;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function readFlag(key: string) {
  if (isPreview()) return !!previewFlags[key];
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
function setFlag(key: string) {
  if (isPreview()) previewFlags[key] = true;
  else {
    try {
      window.localStorage.setItem(key, "1");
    } catch {
      // Storage blocked (private mode): the greeting just hides for this visit.
      previewFlags[key] = true;
    }
  }
  notify();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  const timer = window.setInterval(cb, 60_000); // hides itself when 4 January starts
  return () => {
    listeners.delete(cb);
    mq.removeEventListener("change", cb);
    window.clearInterval(timer);
  };
}
const snapshot = (): GreetingStage =>
  greetingStage({
    now: new Date(),
    preview: isPreview(),
    introSeen: readFlag(STORAGE_KEYS.introSeen) || !!previewFlags[STORAGE_KEYS.introSeen],
    dismissed: readFlag(STORAGE_KEYS.dismissed) || !!previewFlags[STORAGE_KEYS.dismissed],
    reducedMotion: reducedMotion(),
  });
const serverSnapshot = (): GreetingStage => "off";

const isDark = () => document.documentElement.classList.contains("dark");

/** Sizes a canvas to its box at the device pixel ratio and returns its context. */
function fit(canvas: HTMLCanvasElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const { width, height } = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  return { ctx: canvas.getContext("2d"), dpr };
}

function Intro({ onDone }: { onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let { ctx, dpr } = fit(el);
    const onResize = () => ({ ctx, dpr } = fit(el));
    window.addEventListener("resize", onResize);
    const shells = planShow(11, INTRO_SECONDS - 0.6);
    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const t = (now - start) / 1000;
      if (ctx) {
        drawSky(ctx, el.width, el.height, t);
        drawFireworks(ctx, el.width, el.height, t, shells, { scale: dpr });
      }
      el.style.opacity = String(t > INTRO_SECONDS ? Math.max(0, 1 - (t - INTRO_SECONDS) / INTRO_FADE) : 1);
      if (t >= INTRO_SECONDS + INTRO_FADE) return done.current();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Happy New Year fireworks. Tap or press any key to skip."
      autoFocus
      onClick={() => done.current()}
      onKeyDown={() => done.current()}
      className="fixed inset-0 z-[100] cursor-pointer bg-[#070a1e] outline-none"
    >
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      <div className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-xs font-semibold text-white/75">Tap to skip</div>
    </div>
  );
}

function CardFireworks({ still }: { still: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let { ctx, dpr } = fit(el);
    const paint = (t: number) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, el.width, el.height);
      const light = !isDark();
      drawFireworks(ctx, el.width, el.height, t, cardShells(light), { scale: dpr, radius: 0.42, light });
    };
    const onResize = () => {
      ({ ctx, dpr } = fit(el));
      paint(CARD_STILL_AT);
    };
    window.addEventListener("resize", onResize);
    let raf = 0;
    if (still) paint(CARD_STILL_AT);
    else {
      const start = performance.now();
      const frame = (now: number) => {
        const t = (now - start) / 1000;
        if (t >= CARD_LOOP * (CARD_LOOPS - 1) + CARD_STILL_AT) return paint(CARD_STILL_AT);
        paint(t % CARD_LOOP);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [still]);
  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-y-0 right-0 h-full w-[42%]" />;
}

export function NewYear2027({ message }: { message: string }) {
  const stage = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const still = useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    reducedMotion,
    () => true,
  );
  if (stage === "off") return null;
  if (stage === "intro") return <Intro onDone={() => setFlag(STORAGE_KEYS.introSeen)} />;
  return (
    <section
      aria-label="Happy New Year"
      className="relative overflow-hidden rounded-2xl border border-border bg-[linear-gradient(115deg,#eeeeff_0%,#ffffff_55%,#fdf0f4_100%)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2 motion-safe:duration-500 dark:bg-[linear-gradient(115deg,#141a46_0%,#121735_55%,#2a1a3f_100%)]"
    >
      <CardFireworks still={still} />
      <button
        type="button"
        onClick={() => setFlag(STORAGE_KEYS.dismissed)}
        aria-label="Close New Year greeting"
        className="absolute right-3 top-3 z-10 grid size-8 place-items-center rounded-full bg-muted text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        <XIcon className="size-4" />
      </button>
      <div className="relative max-w-[66%] px-5 py-4 sm:max-w-[60%] sm:px-6 sm:py-5">
        <div className="text-[11.5px] font-bold uppercase tracking-[.08em] text-primary">Happy New Year</div>
        <div className="mt-0.5 font-display text-[22px] font-extrabold tracking-[-.02em] sm:text-[26px]">Welcome to 2027</div>
        <p className="mt-1 text-sm text-muted-foreground">{message}</p>
      </div>
    </section>
  );
}
