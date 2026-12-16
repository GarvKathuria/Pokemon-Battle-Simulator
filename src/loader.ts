/**
 * Controls the static loading screen in index.html (Pikachu running along the progress bar).
 * index.html trickles progress to ~30% while the JS bundle downloads; this takes over from there.
 */

declare global {
  interface Window {
    __pkLoad?: { p: number; timer: number };
  }
}

const el = () => document.getElementById("loading");

let current = 0;

function stopTrickle(): void {
  const s = window.__pkLoad;
  if (s) {
    clearInterval(s.timer);
    current = s.p;
  }
}

/** Set progress (0–100). Progress never moves backwards. */
export function setProgress(pct: number, label?: string): void {
  const root = el();
  if (!root) return;
  current = Math.max(current, Math.min(100, pct));
  root.style.setProperty("--p", current.toFixed(1));
  root.setAttribute("aria-valuenow", String(Math.round(current)));
  const pctEl = document.getElementById("lpct");
  if (pctEl) pctEl.textContent = `${Math.round(current)}%`;
  if (label) {
    const ls = document.getElementById("ls");
    if (ls) ls.textContent = label;
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Run to 100%, pause on "READY!", then fade out and remove the overlay. */
export async function finishLoading(): Promise<void> {
  const root = el();
  if (!root) return;
  setProgress(100, "READY!");
  root.classList.add("ready");
  await wait(550); // let Pikachu reach the finish line
  root.classList.add("done");
  await wait(450); // matches the CSS opacity transition
  root.remove();
}

export function startLoader(): void {
  stopTrickle();
  setProgress(Math.max(current, 30), "LOADING GAME…");
}
