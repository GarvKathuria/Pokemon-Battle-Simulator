# ⚡ Pokémon Battle Arena

A full-featured browser-based Pokémon battle simulator built with React. Battle across all 9 generations, catch Pokémon, build your team, and climb the Hall of Fame ladder.

![](https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/6.png)
![](https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/150.png)
![](https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/448.png)
![](https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/384.png)

---

## 🎮 Features

### Core Gameplay

- **1,010 Pokémon** loaded live from PokéAPI — Generations I through IX (Kanto → Paldea)
- **Turn-based battle system** with real type effectiveness, STAB bonuses, level scaling, and Gen-accurate damage formula
- **Starter selection** — pick your first partner from 12 iconic starters across generations
- **Pokémon ownership** — you only battle with Pokémon you've caught or unlocked. Catch new ones mid-battle using Poké Balls

### Transformations

- **Mega Evolution** — 46 Pokémon with unique mega forms, real sprite changes via PokémonDB, boosted stats and type overrides
- **Gigantamax** — 20 Pokémon with G-Max forms, HP boost, unique G-Max moves (G-Max Wildfire, Volt Crash, etc.)
- **Z-Moves** — all 18 types have Z-Moves with cinematic animations and massive power

### Battle Systems

- **Weather system** — 7 weather conditions (Rain, Harsh Sun, Sandstorm, Hailstorm, Thunderstorm, Dense Fog, Clear) chosen randomly each battle. Animated particle effects render on canvas inside the arena
- **Status effects** — Burn, Poison, Paralysis, Sleep, Freeze with chip damage, turn skips, and live status badges in the UI
- **Type matchup preview** — hover any move button to see effectiveness before committing (💥 Super Effective, 😶 Not Very Effective, ❌ No Effect)
- **Battle items** — Potions, Super/Hyper/Max Potions, Rare Candy, Poké Balls

### Attack Animations

18 unique pixel-art canvas animations — one per type. Fire: rolling fireballs with trails. Electric: zigzag lightning bolt. Ice: crystalline cross shards. Ghost: shadowy orb with wisps. Dragon: energy beam. And so on for all 18 types. Z-Moves, Mega, and G-Max moves get enhanced screen flash versions.

### Progression

- **Win streaks** — consecutive wins multiply coin rewards (×2 at 3 wins, ×3 at 5 wins) with a full-screen banner
- **Coins** — earn by winning battles and completing challenges. Spend in the shop or to unlock Pokémon
- **Daily challenges** — 3 fresh challenges every day. Examples: "Beat a Dragon-type", "Win without items", "Win using Mega Evolution", "Catch a Pokémon"

### Screens

| Screen         | Description                                                                        |
| -------------- | ---------------------------------------------------------------------------------- |
| Home           | Profile, coins, quick nav to all features, streak display, daily challenges teaser |
| Pokédex        | All 1,010 Pokémon — owned in color, uncaught silhouetted. Completion % bar         |
| Team Builder   | Manage up to 6 Pokémon from your caught collection                                 |
| Shop           | Potions, Pokéballs, Z-Crystals, Mega Stones, Dynamax Bands, Rare Candy             |
| Pokémon Center | Select individual Pokémon to heal with checkboxes, or heal all                     |
| Trainer Card   | Avatar, tier badge, starter, W/L/streak/rank — shareable via clipboard             |
| Hall of Fame   | Ranked ladder: Champion → Elite 4 → Gym Leader → Ace Trainer → Trainer → Rookie    |
| Battle         | Full arena with weather, status, move hover preview, items, transformations        |

### Multiplayer (coming soon)

- A WebSocket server for real-time PvP lives in `server/`; the in-game lobby is not enabled yet

### Character System

- Username with validation and duplicate checking
- **Avatar builder** — 30 emoji avatars OR custom face builder (10 hair styles, 9 hair colors, 5 face shapes, 8 skin tones, 8 eye options)

### Audio

Original procedural music for every screen, generated live with the Web Audio API (zero audio files): a step sequencer with pads, bells, plucks, brass, bass and drums, shared reverb/delay, and crossfades between screens.

| Screen                  | Track                                      |
| ----------------------- | ------------------------------------------ |
| Login / Starter         | Majestic title theme                       |
| Home                    | Soothing lo-fi lullaby                     |
| Battle select / Pokédex | Adventurous exploration                    |
| Team Builder            | Thoughtful, strategic                      |
| Shop                    | Bouncy swung market tune                   |
| Pokémon Center          | Gentle music box                           |
| Story map               | Heroic march                               |
| Wild battle             | Driving minor-key chiptune                 |
| Gym leader / Legendary  | Faster, heavier boss theme                 |
| Victory / Defeat        | Fanfare / sad jingle, then a looping theme |

---------------- | ------------------------------- |
| Home | Warm peaceful overworld |
| Select/Pokédex | Adventurous exploration |
| Team Builder | Thoughtful strategic theme |
| Shop | Upbeat market jingle |
| Pokémon Center | Soft restorative chimes |
| Battle | Intense chiptune at 188 BPM |
| Victory / Defeat | Fanfare / Sad descending melody |

---

## 🗂️ Code Structure

```
├── src/
│   ├── main.jsx               ← Entry point
│   ├── App.jsx                ← Screen routing, battle flow, game state
│   ├── config.ts              ← Env-driven config (WS, Supabase, Google, EmailJS)
│   ├── types/                 ← Domain model: Pokemon, Move, Weather, Gym, …
│   ├── data/                  ← Typed game data: type chart, moves, story regions, weather, challenges
│   ├── game/                  ← Pure battle logic: damage formula, type effectiveness, enemy AI
│   ├── services/              ← PokéAPI client (cached) and Supabase analytics
│   ├── audio/AudioEngine.ts   ← Procedural Web Audio music + SFX
│   ├── components/            ← Reusable UI: sprites, HP bars, attack animations, avatars
│   └── screens/               ← Login, Starter, Story, Pokédex, Hall of Fame, Trade, Profile…
├── server/                    ← Multiplayer WebSocket server (Node + ws)
├── supabase/schema.sql        ← Database schema
└── .github/workflows/ci.yml   ← Typecheck · lint · format · test · build on every push
```

Game logic is pure and dependency-injected (e.g. `calcDmg(..., rng)`), so it is unit-tested deterministically with Vitest.

---

## 🧪 Scripts

| Command                     | What it does                             |
| --------------------------- | ---------------------------------------- |
| `npm run dev`               | Dev server at http://localhost:3000      |
| `npm run build`             | Type-check + production build to `dist/` |
| `npm test`                  | Unit tests (Vitest)                      |
| `npm run lint` / `lint:fix` | ESLint (typescript-eslint, react-hooks)  |
| `npm run format`            | Prettier                                 |
| `npm run check`             | Everything CI runs                       |

---

## 🚀 Running Locally

```bash
npm install
npm run dev            # → http://localhost:3000

# Multiplayer server (separate terminal)
cd server && npm install && npm start   # → ws://localhost:3001
```

`npm run build` outputs the production site to `dist/`. `npm run preview` serves that build locally.

---

## 🌐 Deploying

| Service                                                       | Hosts                          |
| ------------------------------------------------------------- | ------------------------------ |
| [Vercel](https://vercel.com)                                  | Frontend (Vite, auto-detected) |
| [Railway](https://railway.app) / [Render](https://render.com) | `server/` WebSocket server     |

1. Push to GitHub, import the repo in Vercel (framework: **Vite**, output: `dist`).
2. Optional: deploy `server/` to Railway/Render (root directory `server`, start command `npm start`).
3. In Vercel → Settings → Environment Variables set `VITE_WS_URL=wss://your-server-domain` and redeploy.

All other env vars in `.env.example` are optional — defaults live in `src/config.js`.

---

## 🛠️ Tech Stack

| Layer        | Technology                    |
| ------------ | ----------------------------- |
| Frontend     | React 18 + Vite               |
| Font         | Press Start 2P (Google Fonts) |
| Audio        | Web Audio API                 |
| Animations   | HTML5 Canvas                  |
| Pokémon Data | [PokéAPI](https://pokeapi.co) |
| Sprites      | PokeAPI sprites + PokémonDB   |
| Multiplayer  | WebSocket (`ws` package)      |
| Storage      | localStorage                  |

---

## 📝 License

MIT
