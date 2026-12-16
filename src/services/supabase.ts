/**
 * Fire-and-forget analytics writes to Supabase (players / battles / sessions tables).
 * Schema: see supabase/schema.sql. Failures never block gameplay.
 */
import { SUPA_KEY, SUPA_URL } from "../config";

export const SUPA_READY = SUPA_URL.includes("supabase.co") && !SUPA_URL.includes("YOUR_PROJECT");

export const supabaseHeaders = (): Record<string, string> => ({
  apikey: SUPA_KEY,
  Authorization: `Bearer ${SUPA_KEY}`,
});

type Table = "players" | "battles" | "sessions";

export function supaTrack(table: Table, data: Record<string, unknown>): void {
  if (!SUPA_READY) return;
  fetch(`${SUPA_URL}/rest/v1/${table}`, {
    method: "POST",
    headers: { ...supabaseHeaders(), "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ ...data, ts: new Date().toISOString() }),
  }).catch(() => {});
}

export function supaRegister(username: string, email: string, passHash?: string, avatar?: string): void {
  supaTrack("players", {
    username,
    email,
    action: "register",
    pass_hash: passHash || "",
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
