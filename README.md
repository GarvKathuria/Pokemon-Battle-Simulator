# ⚡ Pokémon Battle Arena

A browser-based Pokémon battle simulator built with React and TypeScript. Battle across all 9 generations, catch and evolve Pokémon, conquer 8 regions in Story Mode, and climb the Hall of Fame.

**▶ Play it live:** [pokemon-battle-simulator-xnmd.vercel.app](https://pokemon-battle-simulator-xnmd.vercel.app/)

![](https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/6.png)
![](https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/150.png)
![](https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/448.png)
![](https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/384.png)

---

## 🎮 Features

### Core Gameplay

- **1,010 Pokémon** loaded live from PokéAPI, Generations I–IX (Kanto → Paldea), cached locally for fast repeat visits
- **Turn-based battles** with the full 18-type effectiveness chart, STAB, level-scaled stats and the main-series damage formula
- **29 starters** to choose from, covering every generation
- **Catch Pokémon** mid-battle with Poké, Great, Ultra and Master Balls; you only battle with Pokémon you own
- **EXP & evolution:** level up to 100, with 155 level-based evolutions and an evolution animation
- **Legendaries:** 75 legendary Pokémon with boosted stats

### Story Mode

8 regions (Kanto, Johto, Hoenn, Sinnoh, Unova, Kalos, Alola, Galar), each with **8 Gym Leaders, the Elite 4 and a Champion**: 104 battles in total. Regions unlock one after another.

### Transformations

- **Mega Evolution:** 46 Mega forms with sprite changes, boosted stats and type overrides
- **Gigantamax:** 23 G-Max forms with an HP boost and unique G-Max moves
- **Z-Moves:** a Z-Move for each of the 18 types, with cinematic animations

### Battle Systems

- **Weather:** 7 conditions (Rain, Harsh Sun, Sandstorm, Hailstorm, Thunderstorm, Dense Fog, Clear) with animated canvas particles
- **Status effects:** Burn, Poison, Paralysis, Sleep and Freeze, with chip damage, skipped turns and badges on each battle card
- **Matchup preview:** hover a move to see its effectiveness before you commit
- **Battle items:** Potions, Super/Hyper/Max Potions, Rare Candy, Poké Balls
- **Smarter AI:** opponents score their moves by damage, type matchup and weather
- **Attack animations:** 18 pixel-art canvas animations, one per type, with enhanced versions for Z-Moves, Mega and G-Max moves

### Progression

- **Coins:** earn them by winning battles and completing challenges; spend them in the Shop or to unlock Pokémon
- **Win streaks:** consecutive wins multiply coin rewards (×2 at 3 wins, ×3 at 5)
- **Daily challenges:** 3 fresh challenges a day from a pool of 13, such as "Beat a Dragon-type" or "Win without items"
- **Trades:** swap a Pokémon you own for a new one, for coins

### Screens

| Screen         | Description                                                                     |
| -------------- | ------------------------------------------------------------------------------- |
| Login          | Email/username sign-in, Google sign-in, or play as a guest                      |
| Home           | Profile, coins, streak, daily challenges and quick navigation                   |
| Battle         | Arena with weather, status, move preview, items and transformations             |
| Story Mode     | Region map with gyms, Elite 4 and Champions                                     |
| Pokédex        | All 1,010 Pokémon: owned in colour, uncaught silhouetted, completion %          |
| Team Builder   | Manage up to 6 Pokémon from your collection                                     |
| Shop           | Potions, Poké Balls, Z-Crystals, Mega Stones, Dynamax Bands, Rare Candy         |
| Pokémon Center | Heal individual Pokémon or your whole team                                      |
| Trade          | Exchange Pokémon for coins                                                      |
| Trainer Card   | Avatar, tier badge, starter, W/L, streak and rank, shareable                    |
| Hall of Fame   | Ranked ladder: Champion → Elite 4 → Gym Leader → Ace Trainer → Trainer → Rookie |
| Battle History | Your recent battles and results                                                 |
| Profile        | Edit your name, avatar and account                                              |

### Character System

- Username validation and duplicate checking
- **Avatar builder:** emoji avatars or a custom face builder (hair style and colour, face shape, skin tone, eyes)

### Audio

Original music for every screen, generated live with the Web Audio API (no audio files). A step sequencer drives pads, bells, plucks, brass, bass and drums through shared reverb and echo, and tracks crossfade between screens and loop seamlessly.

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

### Loading Screen

Pikachu runs along a progress bar driven by real loading progress, with rotating game tips and a "LET'S BATTLE!" finale.

---

## 🗂️ Code Structure

```
├── public/                    ← Static assets (loading-screen sprite)
├── src/
│   ├── main.jsx               ← Entry point, loading screen, error boundary
│   ├── App.jsx                ← Screen routing, battle flow, game state
│   ├── loader.ts              ← Animated loading screen
│   ├── config.ts              ← Reads all keys from env vars (.env / Vercel)
│   ├── types/                 ← Domain model: Pokemon, Move, Weather, Gym, …
│   ├── data/                  ← Typed game data: type chart, moves, story regions, weather, challenges
│   ├── game/                  ← Pure battle logic: damage formula, type effectiveness, enemy AI
│   ├── services/              ← PokéAPI client (cached) and Supabase analytics
│   ├── audio/                 ← Synth, sequencer, per-screen themes, screen→music mapping
│   ├── components/            ← Reusable UI: sprites, HP bars, attack animations, avatars
│   └── screens/               ← Login, Starter, Story, Pokédex, Hall of Fame, Trade, Profile…
├── supabase/                  ← Database schema and migrations
└── .github/workflows/ci.yml   ← Typecheck · lint · format · test · build on every push
```

Game logic is pure and takes its randomness as a parameter (e.g. `calcDmg(..., rng)`), so the damage formula, AI and music data are unit-tested deterministically with Vitest.

---

## 🚀 Running Locally

```bash
npm install
npm run dev            # → http://localhost:3000
```

| Command                     | What it does                             |
| --------------------------- | ---------------------------------------- |
| `npm run dev`               | Dev server at http://localhost:3000      |
| `npm run build`             | Type-check + production build to `dist/` |
| `npm run preview`           | Serve the production build locally       |
| `npm test`                  | Unit tests (Vitest)                      |
| `npm run lint` / `lint:fix` | ESLint (typescript-eslint, react-hooks)  |
| `npm run format`            | Prettier                                 |
| `npm run check`             | Everything CI runs                       |

---

## 🌐 Deploying

The game is a static site hosted on [Vercel](https://vercel.com).

1. Push to GitHub and import the repo in Vercel (framework: **Vite**, output: `dist`).
2. In Vercel → Settings → Environment Variables, add:

| Variable                   | Used for                 |
| -------------------------- | ------------------------ |
| `VITE_SUPABASE_URL`        | Leaderboard + analytics  |
| `VITE_SUPABASE_KEY`        | Supabase publishable key |
| `VITE_GOOGLE_CLIENT_ID`    | Google Sign-In           |
| `VITE_EMAILJS_SERVICE_ID`  | Email verification       |
| `VITE_EMAILJS_TEMPLATE_ID` | Email verification       |
| `VITE_EMAILJS_PUBLIC_KEY`  | Email verification       |

For local development, put the same variables in a `.env` file in the project root (it is git-ignored). Any missing variable just switches that feature off, and the browser console lists what's missing.

Every push to `main` redeploys automatically.

---

## 🛠️ Tech Stack

| Layer        | Technology                                        |
| ------------ | ------------------------------------------------- |
| Frontend     | React 18 + TypeScript + Vite                      |
| Quality      | ESLint, Prettier, Vitest, GitHub Actions          |
| Audio        | Web Audio API (procedural synth + step sequencer) |
| Animations   | HTML5 Canvas                                      |
| Pokémon Data | [PokéAPI](https://pokeapi.co)                     |
| Sprites      | PokéAPI sprites + PokémonDB                       |
| Backend      | Supabase (leaderboard and analytics)              |
| Storage      | localStorage                                      |
| Hosting      | Vercel                                            |
| Font         | Press Start 2P (Google Fonts)                     |

---

## 🗺️ Roadmap

- Real-time multiplayer battles

---

## 📝 License

MIT
