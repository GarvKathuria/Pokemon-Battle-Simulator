/**
 * Analytics writes to Supabase (players / battles / sessions tables). Schema: supabase/schema.sql.
 * Writes are fire-and-forget so gameplay never waits on them, but failures are logged
 * to the browser console (F12) with the reason, instead of being silently swallowed.
 */
import { SUPA_KEY, SUPA_URL } from "../config";

export const SUPA_READY = SUPA_URL.includes("supabase.co") && !SUPA_URL.includes("YOUR_PROJECT");

export const supabaseHeaders = (): Record<string, string> => ({
  apikey: SUPA_KEY,
  Authorization: `Bearer ${SUPA_KEY}`, // allowed: identical to the apikey header
});

type Table = "players" | "battles" | "sessions";

const warned = new Set<string>();
function warnOnce(key: string, ...msg: unknown[]): void {
  if (warned.has(key)) return;
  warned.add(key);
  console.warn("[Supabase]", ...msg);
}

/** Human-readable hint for the common failure modes. */
export function explainFailure(status: number, body: string): string {
  if (status === 0)
    return "network error: project may be PAUSED (free tier pauses after inactivity), or blocked by an ad-blocker";
  if (status === 401 || status === 403)
    return `${status}: key rejected or Row Level Security blocks this. Check the API key and the insert policies`;
  if (status === 404) return "404: table not found. Run supabase/schema.sql in the SQL editor";
  if (status === 400 && /column/i.test(body)) return `400: column mismatch with the table: ${body}`;
  if (status >= 500) return `${status}: Supabase server error / project paused or restoring`;
  return `${status}: ${body}`;
}

export function supaTrack(table: Table, data: Record<string, unknown>): void {
  if (!SUPA_READY) return;
  fetch(`${SUPA_URL}/rest/v1/${table}`, {
    method: "POST",
    headers: { ...supabaseHeaders(), "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ ...data, ts: new Date().toISOString() }),
  })
    .then(async (res) => {
      if (!res.ok)
        warnOnce(
          `${table}:${res.status}`,
          `insert into "${table}" failed —`,
          explainFailure(res.status, await res.text()),
        );
    })
    .catch(() => warnOnce(`${table}:net`, `insert into "${table}" failed —`, explainFailure(0, "")));
}

/** One cheap request at startup; logs whether Supabase is reachable and why not. */
export async function supaHealthCheck(): Promise<boolean> {
  if (!SUPA_READY) return false;
  try {
    const res = await fetch(`${SUPA_URL}/rest/v1/sessions?select=id&limit=1`, { headers: supabaseHeaders() });
    if (res.ok) {
      console.info("[Supabase] connected ✓");
      return true;
    }
    warnOnce("health", "health check failed —", explainFailure(res.status, await res.text()));
  } catch {
    warnOnce("health", "health check failed —", explainFailure(0, ""));
  }
  return false;
}

// Passwords (or hashes of them) are never sent to Supabase: the tables are publicly writable.
export function supaRegister(username: string, email: string, _passHash?: string, avatar?: string): void {
  supaTrack("players", {
    username,
    email,
    action: "register",
    avatar: avatar || "",
    wins: 0,
    losses: 0,
    coins: 500,
    score: 0,
  });
  supaTrack("sessions", { username, action: "register" });
}

export function supaLogin(username: string, email?: string): void {
  supaTrack("players", { username, email: email || "", action: "login" });
  supaTrack("sessions", { username, action: "login" });
}

export function supaGuest(guestName: string): void {
  supaTrack("sessions", { username: guestName, action: "guest_start" });
}

export function supaBattle(
  username: string,
  winner: string,
  pName: string,
  eName: string,
  turns: number,
): void {
  supaTrack("battles", { username, winner, player_pokemon: pName, enemy_pokemon: eName, turns });
}

export function supaUpdateStats(username: string, wins: number, losses: number, coins: number): void {
  supaTrack("players", {
    username,
    action: "stats_update",
    wins,
    losses,
    coins,
    score: wins * 100 - losses * 10,
  });
}
