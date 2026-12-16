/**
 * Intro loading screen: Pikachu runs along the progress bar while the game boots.
 *
 * Progress follows a scripted, ~5s "hype" timeline (surges, dramatic pauses, bursts) but is
 * capped by real loading progress, so it never claims 100% before the game is actually ready.
 */

declare global {
  interface Window {
    __pkLoad?: { p: number; timer: number };
  }
}

/** [time ms since page start, progress %] — holds create the "dramatic pause" moments. */
const TIMELINE: [number, number][] = [
  [0, 0],
  [700, 16],
  [1100, 23],
  [1600, 25], // pause
  [2200, 48],
  [2800, 51], // pause
  [3300, 70],
  [3700, 80],
  [4300, 83], // longest pause before the finale
  [4750, 97],
  [5000, 100],
];

const MESSAGES: [number, string][] = [
  [0, "BOOTING THE ARENA…"],
  [18, "POLISHING POKÉ BALLS…"],
  [40, "SPOTTING WILD POKÉMON…"],
  [62, "CHARGING THUNDERBOLT…"],
  [80, "SUMMONING LEGENDARIES…"],
  [96, "ALMOST THERE…"],
];

const TIPS = [
  "TIP · Hover a move to preview its type effectiveness",
  "TIP · Win 3 in a row for ×2 coins — 5 in a row for ×3",
  "TIP · Rain boosts Water moves and weakens Fire",
  "TIP · Mega Stones and Z-Crystals are in the Shop",
  "TIP · Throw a Poké Ball mid-battle to catch wild Pokémon",
  "TIP · 3 fresh daily challenges every day",
  "TIP · Legendaries hit 35% harder. Come prepared",
];

/** Never hold the player on the loading screen longer than this, even if the API is down. */
const MAX_WAIT_MS = 9000;
const MILESTONES = [25, 50, 75];

const $ = (id: string) => document.getElementById(id);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function scripted(ms: number): number {
  for (let i = 1; i < TIMELINE.length; i++) {
    const [t1, p1] = TIMELINE[i];
    if (ms <= t1) {
      const [t0, p0] = TIMELINE[i - 1];
      return p0 + (p1 - p0) * easeInOut((ms - t0) / (t1 - t0));
    }
  }
  return 100;
}

let realProgress = 0; // 0..1 from actual loading work
let realDone = false;

/** Report real loading progress (0..1). */
export function reportProgress(fraction: number): void {
  realProgress = Math.max(realProgress, Math.min(1, fraction));
}

function spawnSpark(pct: number): void {
  const run = $("lrun");
  if (!run) return;
  const s = document.createElement("span");
  s.className = "lspark";
  s.style.left = `calc(${pct}% - 34px)`;
  s.style.bottom = `${10 + Math.random() * 30}px`;
  s.style.setProperty("--dx", `${-20 - Math.random() * 40}px`);
  s.style.setProperty("--dy", `${-10 - Math.random() * 26}px`);
  run.appendChild(s);
  setTimeout(() => s.remove(), 650);
}

function flashMilestone(root: HTMLElement): void {
  root.classList.remove("milestone");
  void root.offsetWidth; // restart the CSS animation
  root.classList.add("milestone");
}

/**
 * Play the intro until both the timeline and the real loading work are done.
 * Resolves once the overlay has been removed.
 */
export async function runLoader(work: Promise<unknown>): Promise<void> {
  const root = $("loading");
  if (!root) {
    await work;
    return;
  }
  if (window.__pkLoad) clearInterval(window.__pkLoad.timer);

  const tip = $("ltip");
  let tipIdx = Math.floor(Math.random() * TIPS.length);
  const showTip = () => {
    if (!tip) return;
    tip.classList.remove("in");
    void tip.offsetWidth;
    tip.textContent = TIPS[tipIdx++ % TIPS.length];
    tip.classList.add("in");
  };
  showTip();
  const tipTimer = setInterval(showTip, 2200);

  const deadline = performance.now() + MAX_WAIT_MS;
  work.finally(() => (realDone = true));

  let shown = 0;
  let lastSpark = 0;
  const hit = new Set<number>();

  await new Promise<void>((resolve) => {
    const frame = (now: number) => {
      const timedOut = now > deadline;
      // Real loading caps the bar: ~95% until the work is done, then the finale can play.
      const cap = realDone || timedOut ? 100 : 10 + realProgress * 85;
      const target = Math.min(scripted(now), cap);
      const prev = shown;
      shown = Math.max(shown, target);

      root.style.setProperty("--p", shown.toFixed(2));
      root.setAttribute("aria-valuenow", String(Math.round(shown)));
      $("lpct")!.textContent = `${Math.floor(shown)}%`;
      const msg = [...MESSAGES].reverse().find(([at]) => shown >= at);
      if (msg) $("ls")!.textContent = msg[1];

      // Running vs. catching breath
      const speed = shown - prev;
      root.classList.toggle("dash", speed > 0.12);
      if (speed > 0.05 && now - lastSpark > 55) {
        spawnSpark(shown);
        lastSpark = now;
      }
      for (const m of MILESTONES)
        if (shown >= m && !hit.has(m)) {
          hit.add(m);
          flashMilestone(root);
        }

      if (shown >= 100) resolve();
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });

  clearInterval(tipTimer);
  await finale(root);
}

async function finale(root: HTMLElement): Promise<void> {
  $("ls")!.textContent = "READY!";
  root.classList.remove("dash");
  root.classList.add("ready");
  await wait(350);
  root.classList.add("go"); // "LET'S BATTLE!" + flash
  await wait(1100);
  root.classList.add("done");
  await wait(500); // matches the CSS fade
  root.remove();
}
