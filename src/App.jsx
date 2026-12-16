import { fetchPokemonBatch, isCached } from "./services/pokeapi";
import { WS_URL } from "./config";
import { useEffect, useMemo, useRef, useState } from "react";
import { AUDIO } from "./audio/AudioEngine";
import { AttackAnimation } from "./components/AttackAnimation";
import { Badge, PokemonSprite } from "./components/ui";
import { BattleStatCard } from "./components/BattleStatCard";
import { CharacterScreen } from "./screens/CharacterScreen";
import { DailyChallengesScreen } from "./screens/DailyChallengesScreen";
import { EVOLVE_MAP, LEVEL_FROM_EXP, STORY_GYMS, storyKey } from "./data/story";
import { EvolutionAnim } from "./components/EvolutionAnim";
import {
  GENS,
  GIGANTAMAX_MAP,
  MEGA_MAP,
  MODES,
  SHOP_ITEMS,
  STARTER_CHOICES,
  TC,
  Z_MOVES,
} from "./data/constants";
import { HallOfFame } from "./screens/HallOfFame";
import { HistoryScreen } from "./screens/HistoryScreen";
import {
  MatchupPreview,
  MegaEvolutionAnim,
  StatusBadge,
  StreakBanner,
  WeatherBanner,
  WeatherCanvas,
} from "./components/BattleEffects";
import { MultiplayerComingSoonPage } from "./screens/MultiplayerScreen";
import { PokedexScreen } from "./screens/PokedexScreen";
import { PokemonCard } from "./components/PokemonCard";
import { ProfileAvatar } from "./components/ProfileAvatar";
import { ProfileScreen } from "./screens/ProfileScreen";
import {
  STATUSES,
  STATUS_CHANCE,
  STATUS_FROM,
  WEATHERS,
  WEATHER_MULT,
  caughtTodayKey,
  challengeKey,
  dailyWinsKey,
  getDailyChallenges,
} from "./data/effects";
import { StarterScreen } from "./screens/StarterScreen";
import { StoryScreen } from "./screens/StoryScreen";
import { TradeScreen } from "./screens/TradeScreen";
import { TrainerCard } from "./screens/TrainerCard";
import { aiPickMove, makeBattleRecord } from "./game/ai";
import { calcDmg, genRoomCode } from "./game/combat";
import { supaBattle, supaUpdateStats } from "./services/supabase";

export const STARTER_COUNT = 6;
export const UNLOCK_COST = 300;
export const PAGE = 30;

export default function App() {
  // ── Profile ──────────────────────────────────────────────
  // ── Session persistence ───────────────────────────────────
  // On refresh: registered users restore their session; guests always reset to login
  const [profile, setProfile] = useState(() => {
    try {
      const sess = localStorage.getItem("pkmn_active_session");
      if (!sess) return null;
      const { name, ts } = JSON.parse(sess);
      // Session valid for 30 days
      if (Date.now() - ts > 30 * 24 * 60 * 60 * 1000) {
        localStorage.removeItem("pkmn_active_session");
        return null;
      }
      const profiles = JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");
      const prof = profiles.find((p) => p.name === name && !p.isGuest);
      return prof || null;
    } catch {
      return null;
    }
  });
  const [screen, setScreen] = useState(() => {
    try {
      const sess = localStorage.getItem("pkmn_active_session");
      if (!sess) return MODES.CHAR;
      const { name } = JSON.parse(sess);
      const profiles = JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");
      const prof = profiles.find((p) => p.name === name && !p.isGuest);
      if (!prof) return MODES.CHAR;
      // Check if they have a starter saved
      const hasSt = localStorage.getItem(`pkmn_starter_${name}`);
      return hasSt ? MODES.HOME : MODES.STARTER;
    } catch {
      return MODES.CHAR;
    }
  });
  const [musicOn, setMusicOn] = useState(true);
  const musicStarted = useRef(false);
  const profileRef = useRef(null); // always holds latest profile, safe to use in async/setTimeout
  const [starterPokemon, setStarterPokemon] = useState(null); // the chosen starter

  // ── Pokédex ──────────────────────────────────────────────
  const [allPokemon, setAllPokemon] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadPct, setLoadPct] = useState(0);
  const [unlockedIds, setUnlockedIds] = useState(new Set());
  // Fast starter preload — only fetches starter IDs so StarterScreen loads instantly
  const [startersReady, setStartersReady] = useState([]);

  // ── Select screen ─────────────────────────────────────────
  const [searchQ, setSearchQ] = useState("");
  const [typeFilt, setTypeFilt] = useState("all");
  const [genFilt, setGenFilt] = useState("all");
  const [showLeg, setShowLeg] = useState(false);
  const [page, setPage] = useState(0);

  // ── Team ─────────────────────────────────────────────────
  const [team, setTeam] = useState([]);
  const [teamLevels, setTeamLevels] = useState({});

  // ── Battle ───────────────────────────────────────────────
  const [pMon, setPMon] = useState(null);
  const [eMon, setEMon] = useState(null);
  const [pHP, setPHP] = useState(0);
  const [eHP, setEHP] = useState(0);
  const [pMaxHP, setPMaxHP] = useState(0);
  const [eMaxHP, setEMaxHP] = useState(0);
  const [pLevel, setPLevel] = useState(50);
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(false);
  const [shakeP, setShakeP] = useState(false);
  const [shakeE, setShakeE] = useState(false);
  const [hitP, setHitP] = useState(false);
  const [hitE, setHitE] = useState(false);
  const [faintP, setFaintP] = useState(false);
  const [faintE, setFaintE] = useState(false);
  const [winner, setWinner] = useState(null);
  const [anim, setAnim] = useState(null);
  const [showItems, setShowItems] = useState(false);
  const [showSwitch, setShowSwitch] = useState(false); // mid-battle pokemon switch
  const [bagItems, setBagItems] = useState({});
  const [pMega, setPMega] = useState(false);
  const [pMegaSlug, setPMegaSlug] = useState(null);
  const [pGiga, setPGiga] = useState(false);
  const [showMegaAnim, setShowMegaAnim] = useState(false);
  const [showGigaAnim, setShowGigaAnim] = useState(false);
  const [usedZ, setUsedZ] = useState(false);
  const [usedMega, setUsedMega] = useState(false);
  const [usedGiga, setUsedGiga] = useState(false);

  // ── Scores / Hall ─────────────────────────────────────────
  const [showBoard, setShowBoard] = useState(false);

  // ── Weather & Status ──────────────────────────────────────
  const [weather, setWeather] = useState(null);
  const [pStatus, setPStatus] = useState(null);
  const [eStatus, setEStatus] = useState(null);

  // ── Streak & combo ────────────────────────────────────────
  const [winStreak, setWinStreak] = useState(0); // loaded per-profile in init effect
  const [showStreakBanner, setShowStreakBanner] = useState(false);
  const [usedItemsThisBattle, setUsedItemsThisBattle] = useState(false);
  const [usedZThisBattle, setUsedZThisBattle] = useState(false);
  const [usedMegaThisBattle, setUsedMegaThisBattle] = useState(false);

  // ── EXP & Evolution ──────────────────────────────────────
  const [expMap, setExpMap] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem(
          `pkmn_exp_${JSON.parse(localStorage.getItem("pkmn_profiles") || "[]").slice(-1)[0]?.name}`,
        ) || "{}",
      );
    } catch {
      return {};
    }
  });
  const [pendingEvo, setPendingEvo] = useState(null); // {oldMon, newId}
  const [showEvoAnim, setShowEvoAnim] = useState(false);
  const [battleTurns, setBattleTurns] = useState(0);

  // ── Battle history ────────────────────────────────────────
  // Per-profile key so different accounts never share history.
  // Guests use sessionStorage (clears on tab close).
  const historyKey = (name, isGuest) => (isGuest ? null : `pkmn_history_${name}`);
  const [battleHistory, setBattleHistory] = useState([]);

  // ── Story mode ────────────────────────────────────────────
  const [storyProgress, setStoryProgress] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem(
          storyKey(JSON.parse(localStorage.getItem("pkmn_profiles") || "[]").slice(-1)[0]?.name || ""),
        ) || "[]",
      );
    } catch {
      return [];
    }
  });
  const [storyBattle, setStoryBattle] = useState(null); // current gym leader being fought

  // ── Trade ─────────────────────────────────────────────────
  const [showTrade, setShowTrade] = useState(false);
  const [tradeOffer, setTradeOffer] = useState(null);
  const [tradeReceive, setTradeReceive] = useState(null);

  // ── Daily challenges ──────────────────────────────────────
  // NOTE: initialized empty here — loaded per-profile in the init effect below
  const [challenges, setChallenges] = useState([]);
  const [dailyWins, setDailyWins] = useState(0);
  const [caughtToday, setCaughtToday] = useState(false);
  const [showChallenges, setShowChallenges] = useState(false);

  // ── Move hover preview ────────────────────────────────────
  const [hoverMove, setHoverMove] = useState(null);

  // ── Heal center ──────────────────────────────────────────
  const [faintedTeam, setFaintedTeam] = useState([]);
  const [healQueue, setHealQueue] = useState([]);
  const [healDone, setHealDone] = useState(false);
  const [selectedToHeal, setSelectedToHeal] = useState(new Set()); // IDs selected for healing

  // ── Shop ─────────────────────────────────────────────────
  const [inventory, setInventory] = useState({});
  const [homeLog, setHomeLog] = useState([]);
  const pushHomeLog = (msg) => setHomeLog((l) => [...l.slice(-4), msg]);

  // ── Multiplayer ──────────────────────────────────────────
  const [wsStatus, setWsStatus] = useState("disconnected");
  const [roomId, setRoomId] = useState("");
  const [roomInput, setRoomInput] = useState("");
  const [mpLog, setMpLog] = useState([]);
  const [oppMon, setOppMon] = useState(null);
  const [oppHP, setOppHP] = useState(0);
  const [myTurn, setMyTurn] = useState(false);
  const [mpMode, setMpMode] = useState("create"); // "create" or "join"
  const [copySuccess, setCopySuccess] = useState(false);
  const [isMpBattle, setIsMpBattle] = useState(false);
  const wsRef = useRef(null);
  const logRef = useRef(null);

  // ── Music ─────────────────────────────────────────────────
  useEffect(() => {
    if (!musicStarted.current || !musicOn) return;
    if (screen === MODES.HOME) AUDIO.play("home");
    else if (screen === MODES.SHOP) AUDIO.play("shop");
    else if (screen === MODES.TEAM) AUDIO.play("team");
    else if (screen === MODES.HEAL) AUDIO.play("heal");
    else if (
      screen === MODES.SELECT ||
      screen === MODES.UNLOCK ||
      screen === MODES.STARTER ||
      screen === MODES.STORY
    )
      AUDIO.play("select");
    else if (screen === MODES.HISTORY) AUDIO.play("home");
    else if (screen === MODES.BATTLE || screen === MODES.MP || screen === MODES.WAIT) AUDIO.play("battle");
    else if (screen === MODES.OVER) AUDIO.play(winner === "player" ? "victory" : "defeat");
  }, [screen, winner, musicOn]);

  // Clean up ALL guest data on app load
  useEffect(() => {
    // Remove all guest-prefixed keys from localStorage
    Object.keys(localStorage)
      .filter(
        (k) =>
          k.includes("_Guest_") ||
          k.startsWith("pkmn_starter_Guest") ||
          k.startsWith("pkmn_unlocked_Guest") ||
          k.startsWith("pkmn_streak_Guest") ||
          k.startsWith("pkmn_history_Guest") ||
          k.startsWith("pkmn_inv_Guest") ||
          k.startsWith("pkmn_fainted_Guest") ||
          k.startsWith("pkmn_team_Guest") ||
          k.startsWith("pkmn_exp_Guest") ||
          k.startsWith("pkmn_levels_Guest"),
      )
      .forEach((k) => localStorage.removeItem(k));
    // Remove old shared battle history key (legacy — everyone was reading from it)
    localStorage.removeItem("pkmn_history");
    // Remove guest entries from pkmn_profiles so they never show in quick login
    try {
      const profiles = JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");
      const cleaned = profiles.filter((p) => !p.isGuest);
      if (cleaned.length !== profiles.length) localStorage.setItem("pkmn_profiles", JSON.stringify(cleaned));
    } catch {}
    // sessionStorage auto-clears on tab close
  }, []);

  // ── Auto-start music on first interaction or immediately ─────
  useEffect(() => {
    if (!musicOn) return;
    // Try immediate autoplay
    const tryPlay = () => {
      if (musicStarted.current) return;
      musicStarted.current = true;
      if (screen === MODES.HOME || screen === MODES.CHAR) AUDIO.play("home");
      else if (screen === MODES.BATTLE) AUDIO.play("battle");
      else AUDIO.play("home");
    };
    // Browsers block audio until user interacts — listen for first interaction
    const onFirst = () => {
      tryPlay();
      document.removeEventListener("click", onFirst, true);
      document.removeEventListener("keydown", onFirst, true);
      document.removeEventListener("touchstart", onFirst, true);
    };
    document.addEventListener("click", onFirst, true);
    document.addEventListener("keydown", onFirst, true);
    document.addEventListener("touchstart", onFirst, true);
    // Also try immediately (works on some browsers/reload scenarios)
    tryPlay();
    return () => {
      document.removeEventListener("click", onFirst, true);
      document.removeEventListener("keydown", onFirst, true);
      document.removeEventListener("touchstart", onFirst, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [musicOn]);

  // ── Load Pokémon ─────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const TOTAL = 1010,
        BATCH = 50;
      let acc = [];
      for (let s = 1; s <= TOTAL && !cancelled; s += BATCH) {
        const ids = Array.from({ length: Math.min(BATCH, TOTAL - s + 1) }, (_, i) => s + i);
        const allCached = ids.every(isCached);
        acc = [...acc, ...(await fetchPokemonBatch(ids))];
        if (cancelled) return;
        setAllPokemon([...acc]);
        setLoadPct(Math.round((acc.length / TOTAL) * 100));
        if (!allCached) await new Promise((r) => setTimeout(r, 80)); // be gentle with PokéAPI
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Fast starter preload — fetches only the starter IDs immediately ──
  useEffect(() => {
    fetchPokemonBatch(STARTER_CHOICES.map((s) => s.id)).then((valid) => {
      setStartersReady(valid);
      // Also seed into allPokemon so they appear immediately in the main dex
      setAllPokemon((prev) => {
        const existIds = new Set(prev.map((p) => p.id));
        const newOnes = valid.filter((p) => !existIds.has(p.id));
        return newOnes.length > 0 ? [...prev, ...newOnes] : prev;
      });
    });
  }, []);
  useEffect(() => {
    if (!profile) return;
    const store = profile?.isGuest ? sessionStorage : localStorage;
    const saved = store.getItem(`pkmn_unlocked_${profile.name}`);
    // For guests: always start with empty unlocked set (no overlap between sessions)
    if (profile.isGuest) {
      setUnlockedIds(new Set());
    } else if (saved) {
      setUnlockedIds(new Set(JSON.parse(saved)));
    } else {
      setUnlockedIds(new Set());
    }
    const savedInv = localStorage.getItem(`pkmn_inv_${profile.name}`);
    if (savedInv) setInventory(JSON.parse(savedInv));
    const savedFainted = localStorage.getItem(`pkmn_fainted_${profile.name}`);
    if (savedFainted) setFaintedTeam(JSON.parse(savedFainted));
    const savedTeam = localStorage.getItem(`pkmn_team_${profile.name}`);
    if (savedTeam) setTeam(JSON.parse(savedTeam));
    const savedLevels = localStorage.getItem(`pkmn_levels_${profile.name}`);
    if (savedLevels) setTeamLevels(JSON.parse(savedLevels));
    const savedStarter = store.getItem(`pkmn_starter_${profile.name}`);
    if (savedStarter) setStarterPokemon(JSON.parse(savedStarter));
    const savedExp = localStorage.getItem(`pkmn_exp_${profile.name}`);
    if (savedExp)
      try {
        setExpMap(JSON.parse(savedExp));
      } catch {}
    const savedHistory = profile.isGuest
      ? sessionStorage.getItem(`pkmn_history_${profile.name}`)
      : localStorage.getItem(`pkmn_history_${profile.name}`);
    if (savedHistory)
      try {
        setBattleHistory(JSON.parse(savedHistory));
      } catch {}
    else setBattleHistory([]);
    const savedStory = localStorage.getItem(storyKey(profile.name));
    if (savedStory)
      try {
        setStoryProgress(JSON.parse(savedStory));
      } catch {}
    // Load per-profile streak (guests always start at 0)
    if (profile.isGuest) {
      setWinStreak(0);
    } else {
      setWinStreak(parseInt(localStorage.getItem(`pkmn_streak_${profile.name}`) || "0"));
    }
    // ── Load challenges per-profile + per-day ──────────────
    // Key includes both profile name AND today's date, so:
    // • Different accounts never share progress
    // • Each new day gets fresh challenges automatically
    if (profile.isGuest) {
      // Guests always get fresh challenges (sessionStorage clears on tab close)
      setChallenges(getDailyChallenges());
      setDailyWins(0);
      setCaughtToday(false);
    } else {
      const savedCh = localStorage.getItem(challengeKey(profile.name));
      if (savedCh) {
        try {
          setChallenges(JSON.parse(savedCh));
        } catch {
          setChallenges(getDailyChallenges());
        }
      } else {
        // New day or new account — generate fresh challenges
        const fresh = getDailyChallenges();
        setChallenges(fresh);
        localStorage.setItem(challengeKey(profile.name), JSON.stringify(fresh));
      }
      setDailyWins(parseInt(localStorage.getItem(dailyWinsKey(profile.name)) || "0"));
      setCaughtToday(localStorage.getItem(caughtTodayKey(profile.name)) === "1");
    }
  }, [profile]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);
  useEffect(() => {
    if (profile && !profile.isGuest)
      localStorage.setItem(`pkmn_fainted_${profile.name}`, JSON.stringify(faintedTeam));
  }, [faintedTeam, profile]);
  useEffect(() => {
    if (profile) localStorage.setItem(`pkmn_team_${profile.name}`, JSON.stringify(team));
  }, [team, profile]);
  useEffect(() => {
    if (profile) localStorage.setItem(`pkmn_exp_${profile.name}`, JSON.stringify(expMap));
  }, [expMap, profile]);
  // Trigger evolution animation when pendingEvo arrives
  useEffect(() => {
    if (pendingEvo) setTimeout(() => setShowEvoAnim(true), 1500);
  }, [pendingEvo]);

  // ── Filter ────────────────────────────────────────────────
  const filteredPokemon = useMemo(() => {
    let f = allPokemon;
    if (searchQ)
      f = f.filter(
        (p) => p.name.toLowerCase().includes(searchQ.toLowerCase()) || String(p.id).includes(searchQ),
      );
    if (typeFilt !== "all") f = f.filter((p) => p.types.includes(typeFilt));
    if (genFilt !== "all") {
      const g = GENS[+genFilt];
      if (g) f = f.filter((p) => p.id >= g.range[0] && p.id <= g.range[1]);
    }
    if (showLeg) f = f.filter((p) => p.legendary || p.canMega || p.canGiga);
    return f;
  }, [allPokemon, searchQ, typeFilt, genFilt, showLeg]);

  const pagedPokemon = filteredPokemon.slice(page * PAGE, (page + 1) * PAGE);

  // ── Unlock ────────────────────────────────────────────────
  function unlockPokemon(mon) {
    if (!profile) return;
    const cost = mon.legendary ? UNLOCK_COST * 3 : mon.canMega ? UNLOCK_COST * 2 : UNLOCK_COST;
    if ((profile.coins || 0) < cost) {
      alert(`Need ${cost} coins! You have ${profile.coins}`);
      return;
    }
    const np = { ...profile, coins: (profile.coins || 0) - cost };
    setProfile(np);
    updateProfile(np);
    const nu = new Set([...unlockedIds, mon.id]);
    setUnlockedIds(nu);
    (profile?.isGuest ? sessionStorage : localStorage).setItem(
      `pkmn_unlocked_${profile.name}`,
      JSON.stringify([...nu]),
    );
  }

  function isUnlocked(mon) {
    if (starterPokemon?.id === mon.id) return true; // starter always unlocked
    return unlockedIds.has(mon.id); // only explicitly caught/unlocked
  }

  // ── Team ─────────────────────────────────────────────────
  function toggleTeam(mon) {
    setTeam((t) => {
      if (t.some((p) => p.id === mon.id)) return t.filter((p) => p.id !== mon.id);
      if (t.length >= 6) {
        alert("Team is full!");
        return t;
      }
      return [...t, mon];
    });
  }

  // ── Profile utils ─────────────────────────────────────────
  function updateProfile(p) {
    const profiles = JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");
    const idx = profiles.findIndex((x) => x.name === p.name);
    if (idx >= 0) profiles[idx] = p;
    else profiles.push(p);
    localStorage.setItem("pkmn_profiles", JSON.stringify(profiles));
  }

  function addCoins(amount) {
    setProfile((p) => {
      const np = { ...p, coins: (p.coins || 0) + amount };
      updateProfile(np);
      return np;
    });
  }

  function markNeedsHeal(mon, didFaint, remainingHP = 0) {
    const p = profileRef.current;
    const newEntry = { id: mon.id, name: mon.name, fainted: !!didFaint, hp: didFaint ? 0 : remainingHP };
    setFaintedTeam((ft) => {
      const exists = ft.some((f) => f.id === mon.id);
      const updated = exists
        ? ft.map((f) =>
            f.id === mon.id ? { ...f, fainted: f.fainted || didFaint, hp: didFaint ? 0 : remainingHP } : f,
          )
        : [...ft, newEntry];
      // Synchronous write — survives navigation and refresh immediately
      if (p && !p.isGuest) {
        try {
          localStorage.setItem(`pkmn_fainted_${p.name}`, JSON.stringify(updated));
        } catch {}
      }
      return updated;
    });
  }

  // ── Battle start ──────────────────────────────────────────
  function startBattle(mon) {
    if (!mon) return;
    // Block only pokemon that have truly fainted (hp=0), not just injured
    const trulyFainted = faintedTeam.filter((f) => f.fainted);
    if (trulyFainted.some((f) => f.id === mon.id)) {
      alert(`${mon.name.toUpperCase()} has fainted! Take them to the Pokémon Center first.`);
      return;
    }
    const pool = allPokemon.filter((x) => x.id !== mon.id && x.legendary === mon.legendary);
    const enemy = pool[Math.floor(Math.random() * pool.length)];
    if (!enemy) return;
    const lvl = teamLevels[mon.id] || 5;
    // Enemy level within ±2 of player level so early-game isn't a slaughter
    const eLvl = Math.max(2, lvl + (Math.floor(Math.random() * 5) - 2));
    const pMax = (mon.hp + lvl) * 2,
      eMax = (enemy.hp + eLvl) * 2;
    setPMon(mon);
    setEMon({ ...enemy, _eLvl: eLvl });
    setPHP(pMax);
    setEHP(eMax);
    setPMaxHP(pMax);
    setEMaxHP(eMax);
    setPLevel(lvl);
    setLog([
      `⚔️ A wild ${enemy.name.toUpperCase()} (Lv${eLvl}) appeared!`,
      `Go, ${mon.name.toUpperCase()}! (Lv${lvl})`,
    ]);
    setFaintP(false);
    setFaintE(false);
    setHitP(false);
    setHitE(false);
    setWinner(null);
    setBusy(false);
    setAnim(null);
    setShowItems(false);
    setShowSwitch(false);
    setBattleTurns(0);
    setPMega(false);
    setPMegaSlug(null);
    setPGiga(false);
    setUsedZ(false);
    setUsedMega(false);
    setUsedGiga(false);
    setShowMegaAnim(false);
    setShowGigaAnim(false);
    setIsMpBattle(false);
    battleEndedRef.current = false; // reset guard for new battle
    // Pick random weather
    const wRoll = Math.random();
    const wx =
      wRoll < 0.14
        ? WEATHERS[1]
        : wRoll < 0.28
          ? WEATHERS[4]
          : wRoll < 0.38
            ? WEATHERS[2]
            : wRoll < 0.48
              ? WEATHERS[3]
              : wRoll < 0.56
                ? WEATHERS[5]
                : wRoll < 0.64
                  ? WEATHERS[6]
                  : WEATHERS[0];
    setWeather(wx);
    setPStatus(null);
    setEStatus(null);
    setUsedItemsThisBattle(false);
    setUsedZThisBattle(false);
    setUsedMegaThisBattle(false);
    const bag = {};
    SHOP_ITEMS.filter((it) => !it.isBall).forEach((it) => {
      bag[it.id] = inventory[it.id] || 0;
    });
    // Pokeballs only in CPU battle
    SHOP_ITEMS.filter((it) => it.isBall).forEach((it) => {
      bag[it.id] = inventory[it.id] || 0;
    });
    setBagItems(bag);
    setScreen(MODES.BATTLE);
  }

  // Guard flag — prevents handleEnemyFaint / handlePlayerFaint firing twice in one battle
  // (can happen when weather chip + move damage both reach 0 on the same turn)
  const battleEndedRef = useRef(false);

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pushLog = (msg) => setLog((l) => [...l.slice(-12), msg]);

  // ── Mid-battle Pokémon switch ─────────────────────────────
  async function switchPokemon(newMon) {
    if (busy || !newMon || newMon.id === pMon?.id) return;
    if (faintedTeam.some((f) => f.id === newMon.id && f.fainted)) {
      pushLog(`${newMon.name.toUpperCase()} has fainted and can't battle!`);
      return;
    }
    setBusy(true);
    setShowSwitch(false);
    const lvl = teamLevels[newMon.id] || 5;
    const newMax = (newMon.hp + lvl) * 2;
    pushLog(`Come back, ${pMon.name.toUpperCase()}!`);
    await sleep(500);
    setPMon(newMon);
    setPLevel(lvl);
    setPMaxHP(newMax);
    setPHP(newMax);
    setPMega(false);
    setPMegaSlug(null);
    setPGiga(false);
    pushLog(`Go, ${newMon.name.toUpperCase()}! (Lv${lvl})`);
    await sleep(400);
    // Enemy gets a free attack for switching
    await enemyAttackTurn();
    await sleep(300);
    setBusy(false);
  }

  // ── Mega Evolution ────────────────────────────────────────
  function doMega() {
    if (usedMega || !pMon?.canMega || bagItems.mega_stone <= 0) return;
    setUsedMega(true);
    setBagItems((b) => ({ ...b, mega_stone: 0 }));
    setInventory((inv) => {
      const n = { ...inv, mega_stone: Math.max(0, (inv.mega_stone || 0) - 1) };
      localStorage.setItem(`pkmn_inv_${profile?.name}`, JSON.stringify(n));
      return n;
    });
    setShowMegaAnim(true);
    setUsedMegaThisBattle(true);
  }

  function onMegaDone() {
    setPMega(true);
    const md = MEGA_MAP[pMon.id];
    if (md?.slug) setPMegaSlug(md.slug);
    setPMon((m) => ({
      ...m,
      megaName: md.name,
      megaTypes: md.typeOverride || m.types,
      attack: Math.floor(m.attack * (md.atkMult || 1)),
      defense: Math.floor(m.defense * (md.defMult || 1)),
      speed: Math.floor(m.speed * (md.spdMult || 1)),
    }));
    pushLog(`✨ ${pMon.name.toUpperCase()} MEGA EVOLVED into ${MEGA_MAP[pMon.id].name.toUpperCase()}!`);
  }

  // ── Gigantamax ────────────────────────────────────────────
  function doGiga() {
    if (usedGiga || !pMon?.canGiga || bagItems.dynamax_band <= 0) return;
    setUsedGiga(true);
    setBagItems((b) => ({ ...b, dynamax_band: 0 }));
    setInventory((inv) => {
      const n = { ...inv, dynamax_band: Math.max(0, (inv.dynamax_band || 0) - 1) };
      localStorage.setItem(`pkmn_inv_${profile?.name}`, JSON.stringify(n));
      return n;
    });
    setShowGigaAnim(true);
  }

  function onGigaDone() {
    setShowGigaAnim(false);
    setPGiga(true);
    const gd = GIGANTAMAX_MAP[pMon.id];
    setPMon((m) => ({
      ...m,
      gigaName: `Gigantamax ${m.name}`,
      gigaMove: gd,
      attack: Math.floor(m.attack * 1.5),
    }));
    setPMaxHP((h) => h * 1.5);
    setPHP((hp) => hp * 1.5);
    pushLog(`⭕ ${pMon.name.toUpperCase()} GIGANTAMAXED! Size and power increased!`);
  }

  // ── Z-Move ────────────────────────────────────────────────
  async function useZMove() {
    if (usedZ || bagItems.z_crystal <= 0 || busy) return;
    setUsedZ(true);
    setBagItems((b) => ({ ...b, z_crystal: 0 }));
    setInventory((inv) => {
      const n = { ...inv, z_crystal: Math.max(0, (inv.z_crystal || 0) - 1) };
      localStorage.setItem(`pkmn_inv_${profile?.name}`, JSON.stringify(n));
      return n;
    });
    setBusy(true);
    setUsedZThisBattle(true);
    const zType = pMon.types[0];
    const zm = Z_MOVES[zType] || { name: "Z-Move", power: 200 };
    const fakeMove = { ...zm, type: zType };
    const { dmg, eff } = calcDmg(pMon, fakeMove, eMon, pLevel);
    const effTxt = eff >= 2 ? " 💥 SUPER EFFECTIVE!" : eff === 0 ? " ❌ No effect!" : "";
    pushLog(`💎 Z-POWER! ${pMon.name.toUpperCase()} uses ${zm.name}!${effTxt}`);
    setAnim({ type: zType, fromPlayer: true, key: Date.now(), isZMove: true });
    await sleep(900);
    setAnim(null);
    await sleep(80);
    setHitE(true);
    await sleep(110);
    setHitE(false);
    setShakeE(true);
    await sleep(440);
    setShakeE(false);
    let enemyDied = false;
    setEHP((h) => {
      const n = Math.max(0, h - dmg);
      if (n <= 0) {
        enemyDied = true;
        handleEnemyFaint();
      }
      return n;
    });
    pushLog(`Z-Move dealt ${dmg} damage!`);
    await sleep(600);
    if (!enemyDied) {
      await enemyAttackTurn();
      await sleep(300);
      setBusy(false);
    }
  }

  // ── G-Max Move ────────────────────────────────────────────
  async function useGigaMove() {
    if (!pGiga || busy) return;
    const gd = GIGANTAMAX_MAP[pMon.id];
    if (!gd) return;
    setBusy(true);
    const fakeMove = { name: gd.name, type: gd.type, power: gd.power };
    const { dmg, eff } = calcDmg(pMon, fakeMove, eMon, pLevel);
    const effTxt = eff >= 2 ? " 💥 SUPER EFFECTIVE!" : eff === 0 ? " ❌ No effect!" : "";
    pushLog(`⭕ ${gd.name.toUpperCase()}!${effTxt}`);
    setAnim({ type: gd.type, fromPlayer: true, key: Date.now(), isGiga: true });
    await sleep(900);
    setAnim(null);
    await sleep(80);
    setHitE(true);
    await sleep(110);
    setHitE(false);
    setShakeE(true);
    await sleep(440);
    setShakeE(false);
    let enemyDied = false;
    setEHP((h) => {
      const n = Math.max(0, h - dmg);
      if (n <= 0) {
        enemyDied = true;
        handleEnemyFaint();
      }
      return n;
    });
    pushLog(`G-Max dealt ${dmg} damage!`);
    await sleep(600);
    if (!enemyDied) {
      await enemyAttackTurn();
      await sleep(300);
      setBusy(false);
    }
  }

  // ── Battle Items ──────────────────────────────────────────
  async function applyBattleItem(item) {
    if (busy || bagItems[item.id] <= 0) return;
    setBusy(true);
    setShowItems(false);
    setUsedItemsThisBattle(true);
    setBagItems((b) => ({ ...b, [item.id]: b[item.id] - 1 }));
    setInventory((inv) => {
      const n = { ...inv, [item.id]: Math.max(0, (inv[item.id] || 0) - 1) };
      localStorage.setItem(`pkmn_inv_${profile?.name}`, JSON.stringify(n));
      return n;
    });
    if (item.id === "rare_candy") {
      setPLevel((l) => {
        const nl = Math.min(100, l + 1);
        setTeamLevels((tl) => {
          const n = { ...tl, [pMon.id]: nl };
          localStorage.setItem(`pkmn_levels_${profile?.name}`, JSON.stringify(n));
          return n;
        });
        return nl;
      });
      pushLog(`🍬 Rare Candy used! ${pMon.name.toUpperCase()} is now Lv${Math.min(100, pLevel + 1)}!`);
    } else {
      const heal = Math.min(item.heal, pMaxHP - pHP);
      setPHP((hp) => Math.min(pMaxHP, hp + (item.heal || 0)));
      pushLog(`Used ${item.name}! +${heal} HP ✓`);
    }
    await sleep(600);
    await enemyAttackTurn();
    await sleep(300);
    setBusy(false);
  }

  async function throwPokeball(ball) {
    if (busy || bagItems[ball.id] <= 0) return;
    setBusy(true);
    setShowItems(false);
    setBagItems((b) => ({ ...b, [ball.id]: b[ball.id] - 1 }));
    setInventory((inv) => {
      const n = { ...inv, [ball.id]: Math.max(0, (inv[ball.id] || 0) - 1) };
      localStorage.setItem(`pkmn_inv_${profile?.name}`, JSON.stringify(n));
      return n;
    });
    pushLog(`Threw a ${ball.name}! ${ball.emoji}`);
    await sleep(800);
    const hpFactor = (eMaxHP - eHP) / eMaxHP;
    const roll = Math.random();
    const catchChance = ball.catch * (0.5 + hpFactor * 0.5);
    if (roll < catchChance) {
      pushLog(`Gotcha! ${eMon.name.toUpperCase()} was caught! 🎉`);
      addCoins(150);
      setCaughtToday(true);
      if (!profile?.isGuest) localStorage.setItem(caughtTodayKey(profile?.name), "1");
      setChallenges((prev) => {
        const u = prev.map((ch) => (ch.isCatch ? { ...ch, progress: 1, done: true } : ch));
        if (!profile?.isGuest) localStorage.setItem(challengeKey(profile?.name), JSON.stringify(u));
        return u;
      });
      const nu = new Set([...unlockedIds, eMon.id]);
      setUnlockedIds(nu);
      (profile?.isGuest ? sessionStorage : localStorage).setItem(
        `pkmn_unlocked_${profile?.name}`,
        JSON.stringify([...nu]),
      );
      await sleep(600);
      setWinner("player");
      setScreen(MODES.OVER);
    } else {
      pushLog(`Oh no! ${eMon.name.toUpperCase()} broke free!`);
      await sleep(600);
      await enemyAttackTurn();
      await sleep(300);
    }
    setBusy(false);
  }

  async function enemyAttackTurn() {
    // Status chip damage
    if (pStatus?.type === "burn" || pStatus?.type === "poison") {
      const chip = Math.max(1, Math.floor(pMaxHP * (STATUSES[pStatus.type].chipPct || 0.12)));
      setPHP((h) => {
        const n = Math.max(0, h - chip);
        if (n <= 0) handlePlayerFaint();
        return n;
      });
      pushLog(
        `${STATUSES[pStatus.type].icon} ${pMon.name.toUpperCase()} is hurt by ${pStatus.type}! -${chip}HP`,
      );
    }
    if (eStatus?.type === "burn" || eStatus?.type === "poison") {
      const chip = Math.max(1, Math.floor(eMaxHP * (STATUSES[eStatus.type].chipPct || 0.12)));
      setEHP((h) => {
        const n = Math.max(0, h - chip);
        if (n <= 0) {
          handleEnemyFaint();
          return n;
        }
        return n;
      });
      pushLog(
        `${STATUSES[eStatus.type].icon} ${eMon.name.toUpperCase()} is hurt by ${eStatus.type}! -${chip}HP`,
      );
    }
    // Weather chip on player
    if (weather?.chip > 0) {
      const chip = Math.max(1, Math.floor(pMaxHP * weather.chip));
      setPHP((h) => {
        const n = Math.max(0, h - chip);
        if (n <= 0) handlePlayerFaint();
        return n;
      });
    }
    // Enemy status skip
    if (eStatus?.type === "sleep" || eStatus?.type === "freeze") {
      const thaw = eStatus.type === "freeze" && Math.random() < 0.2;
      if (thaw) {
        pushLog(`❄️ ${eMon.name.toUpperCase()} thawed out!`);
        setEStatus(null);
      } else {
        pushLog(`${STATUSES[eStatus.type].icon} ${eMon.name.toUpperCase()} can't move!`);
        setEStatus((s) => (s ? { ...s, turnsLeft: (s.turnsLeft || 1) - 1 } : null));
        return;
      }
    }
    if (eStatus?.type === "paralysis" && Math.random() < 0.25) {
      pushLog(`⚡ ${eMon.name.toUpperCase()} is paralyzed and can't move!`);
      return;
    }
    const eMove = aiPickMove(eMon, pMon, eStatus, weather);
    const wxMult = WEATHER_MULT(weather, eMove.type);
    const eBurnMult = eStatus?.type === "burn" ? STATUSES.burn.atkMult : 1;
    const eLvl = eMon?._eLvl || pLevel || 5; // use stored enemy level, fallback to player level
    const { dmg: rawEDmg, eff: eEff } = calcDmg(eMon, eMove, pMon, eLvl);
    const eDmg = Math.max(1, Math.floor(rawEDmg * wxMult * eBurnMult));
    // Status infliction on player
    if (!pStatus && STATUS_CHANCE[eMove.type] && Math.random() < STATUS_CHANCE[eMove.type]) {
      const st = STATUS_FROM[eMove.type];
      if (st) {
        setPStatus({ type: st, turnsLeft: st === "sleep" ? Math.ceil(Math.random() * 3) : 99 });
        pushLog(`${STATUSES[st].icon} ${pMon.name.toUpperCase()} got ${st.toUpperCase()}ED!`);
      }
    }
    const eEffTxt = eEff >= 2 ? " 💥 SUPER EFFECTIVE!" : eEff <= 0.5 ? " 😶 Not very effective..." : "";
    pushLog(`${eMon.name.toUpperCase()} used ${eMove.name}!${eEffTxt}`);
    setAnim({ type: eMove.type, fromPlayer: false, key: Date.now() });
    await sleep(750);
    setAnim(null);
    await sleep(80);
    setHitP(true);
    await sleep(110);
    setHitP(false);
    setShakeP(true);
    await sleep(420);
    setShakeP(false);
    setPHP((h) => {
      const n = Math.max(0, h - eDmg);
      if (n <= 0) handlePlayerFaint();
      return n;
    });
    pushLog(`Took ${eDmg} damage!`);
  }

  async function handleMove(move) {
    if (busy) return;
    setBattleTurns((t) => t + 1);
    // Status: sleep/freeze skip
    if (pStatus?.type === "sleep" || pStatus?.type === "freeze") {
      const thaw = pStatus.type === "freeze" && Math.random() < 0.2;
      if (thaw) {
        pushLog(`❄️ ${pMon.name.toUpperCase()} thawed out!`);
        setPStatus(null);
      } else {
        pushLog(
          `${STATUSES[pStatus.type].icon} ${pMon.name.toUpperCase()} can't move! (${STATUSES[pStatus.type].name})`,
        );
        setPStatus((s) => (s ? { ...s, turnsLeft: (s.turnsLeft || 1) - 1 } : null));
        setBusy(true);
        await sleep(600);
        await enemyAttackTurn();
        await sleep(300);
        setBusy(false);
        return;
      }
    }
    if (pStatus?.type === "paralysis" && Math.random() < 0.25) {
      pushLog(`⚡ ${pMon.name.toUpperCase()} is paralyzed! Can't move!`);
      setBusy(true);
      await sleep(600);
      await enemyAttackTurn();
      await sleep(300);
      setBusy(false);
      return;
    }
    setBusy(true);
    const wxMult = WEATHER_MULT(weather, move.type);
    const burnMult = pStatus?.type === "burn" ? STATUSES.burn.atkMult : 1;
    const { dmg: rawDmg, eff } = calcDmg(pMon, move, eMon, pLevel);
    const dmg = Math.max(1, Math.floor(rawDmg * wxMult * burnMult));
    const effTxt =
      eff >= 2
        ? " 💥 SUPER EFFECTIVE!"
        : eff <= 0.5
          ? " 😶 Not very effective..."
          : eff === 0
            ? " ❌ No effect!"
            : "";
    pushLog(`${pMon.name.toUpperCase()} used ${move.name}!${effTxt}`);
    setAnim({ type: move.type, fromPlayer: true, key: Date.now(), isMega: pMega, isGiga: pGiga });
    await sleep(750);
    setAnim(null);
    await sleep(80);
    setHitE(true);
    await sleep(110);
    setHitE(false);
    setShakeE(true);
    await sleep(420);
    setShakeE(false);
    let enemyDied = false;
    setEHP((h) => {
      const n = Math.max(0, h - dmg);
      if (n <= 0) {
        enemyDied = true;
        handleEnemyFaint();
      }
      return n;
    });
    pushLog(`Dealt ${dmg} damage!`);
    // Status infliction on enemy
    if (!eStatus && !enemyDied && STATUS_CHANCE[move.type] && Math.random() < STATUS_CHANCE[move.type]) {
      const st = STATUS_FROM[move.type];
      if (st) {
        setEStatus({ type: st, turnsLeft: st === "sleep" ? Math.ceil(Math.random() * 3) : 99 });
        pushLog(`${STATUSES[st].icon} ${eMon.name.toUpperCase()} is now ${st.toUpperCase()}ED!`);
      }
    }
    // Weather chip on enemy
    if (weather?.chip > 0 && !enemyDied) {
      const chip = Math.max(1, Math.floor(eMaxHP * weather.chip));
      setEHP((h) => {
        const n = Math.max(0, h - chip);
        if (n <= 0) handleEnemyFaint();
        return n;
      });
      pushLog(`${weather.icon} ${weather.name} dealt ${chip} chip dmg!`);
    }
    await sleep(600);
    if (!enemyDied) {
      await enemyAttackTurn();
      await sleep(300);
      setBusy(false);
    }
  }

  function handlePlayerFaint() {
    if (battleEndedRef.current) return; // guard: only fire once per battle
    battleEndedRef.current = true;
    setFaintP(true);
    setTimeout(async () => {
      pushLog(`💀 ${pMon.name.toUpperCase()} fainted!`);
      setProfile((p) => {
        const np = { ...p, losses: (p.losses || 0) + 1 };
        updateProfile(np);
        supaUpdateStats(np.name, np.wins || 0, np.losses, np.coins || 0); // track all users
        return np;
      });
      markNeedsHeal(pMon, true);
      setWinStreak(0);
      if (!profile?.isGuest) localStorage.setItem(`pkmn_streak_${profile?.name}`, "0");
      const rec = makeBattleRecord(pMon, eMon, "enemy", battleTurns, pLevel);
      supaBattle(profile?.name || "unknown", "enemy", pMon.name, eMon.name, battleTurns);
      setBattleHistory((h) => {
        const n = [rec, ...h].slice(0, 50);
        const p = profileRef.current;
        if (p?.isGuest) sessionStorage.setItem(`pkmn_history_${p.name}`, JSON.stringify(n));
        else if (p) localStorage.setItem(`pkmn_history_${p.name}`, JSON.stringify(n));
        return n;
      });
      setWinner("enemy");
      setScreen(MODES.OVER);
      setBusy(false);
    }, 700);
  }

  function handleEnemyFaint() {
    if (battleEndedRef.current) return; // guard: only fire once per battle
    battleEndedRef.current = true;
    setFaintE(true);
    setTimeout(async () => {
      pushLog(`🏆 ${eMon.name.toUpperCase()} fainted! YOU WIN!`);
      // Streak
      setWinStreak((prev) => {
        const ns = prev + 1;
        if (!profile?.isGuest) localStorage.setItem(`pkmn_streak_${profile?.name}`, String(ns));
        if (ns >= 3) {
          setShowStreakBanner(true);
          setTimeout(() => setShowStreakBanner(false), 3500);
        }
        return ns;
      });
      const curStreak = winStreak + 1; // accurate current streak value
      // x2 coins only when streak is strictly more than 2 wins (3+)
      const streakMult = curStreak > 2 ? 2 : 1;
      const baseReward = eMon.legendary ? 300 : 100;
      const reward = baseReward * streakMult;
      addCoins(reward);
      pushLog(`+${reward} 🪙 earned!${streakMult > 1 ? ` 🔥 ×${streakMult} STREAK BONUS!` : ""}`);
      pushLog(`Win streak: ${curStreak} 🔥`);
      setProfile((p) => {
        const np = { ...p, wins: (p.wins || 0) + 1 };
        updateProfile(np);
        supaUpdateStats(np.name, np.wins, np.losses || 0, np.coins || 0); // track all users
        return np;
      });
      markNeedsHeal(pMon, false, pHP); // track remaining HP after winning
      // Daily wins
      setDailyWins((prev) => {
        const nd = prev + 1;
        if (!profile?.isGuest) localStorage.setItem(dailyWinsKey(profile?.name), String(nd));
        return nd;
      });
      // Update challenges
      setChallenges((prev) => {
        const updated = prev.map((ch) => {
          if (ch.done) return ch;
          let prog = ch.progress || 0;
          if (ch.countGoal) {
            prog = Math.min(ch.countGoal, (prog || 0) + 1);
          }
          if (ch.checkWin && ch.checkWin(eMon)) prog = 1;
          if (ch.isNoItems && !usedItemsThisBattle) prog = 1;
          if (ch.isZWin && usedZThisBattle) prog = 1;
          if (ch.isMegaWin && usedMegaThisBattle) prog = 1;
          if (ch.isStreak && curStreak >= 3) prog = 1;
          const done = ch.countGoal ? prog >= ch.countGoal : prog >= 1;
          return { ...ch, progress: prog, done };
        });
        if (!profile?.isGuest) localStorage.setItem(challengeKey(profile?.name), JSON.stringify(updated));
        updated.forEach((ch, i) => {
          if (ch.done && !prev[i].done) {
            addCoins(ch.reward);
            pushLog(`🌟 Challenge: "${ch.desc}" done! +${ch.reward}🪙`);
          }
        });
        return updated;
      });
      // ── EXP gain: based on enemy level, so low-level fights give fair exp ──
      const eLvlForExp = eMon?._eLvl || pLevel;
      const expGain = Math.max(
        10,
        Math.floor((((eMon.legendary ? 600 : 200) * eLvlForExp) / (7 * pLevel + 1)) * pLevel),
      );
      setExpMap((prev) => {
        const cur = prev[pMon.id] || 0;
        const newExp = cur + expGain;
        const oldLvl = LEVEL_FROM_EXP(cur);
        const newLvl = LEVEL_FROM_EXP(newExp);
        const updated = { ...prev, [pMon.id]: newExp };
        localStorage.setItem(`pkmn_exp_${profile?.name}`, JSON.stringify(updated));
        if (newLvl > oldLvl) {
          pushLog(`⬆️ ${pMon.name.toUpperCase()} grew to Lv${newLvl}!`);
          setTeamLevels((tl) => {
            const n = { ...tl, [pMon.id]: newLvl };
            localStorage.setItem(`pkmn_levels_${profile?.name}`, JSON.stringify(n));
            return n;
          });
          // Check evolution
          const evo = EVOLVE_MAP[pMon.id];
          if (evo && !evo.item && newLvl >= evo.minLevel) {
            setPendingEvo({ oldMon: pMon, newId: evo.evolvesTo, newLevel: newLvl });
          }
        }
        return updated;
      });
      pushLog(`+${expGain} EXP gained!`);
      // ── Trigger evolution if pending (after battle over screen)
      // Evolution fires when navigating away from OVER screen — handled via useEffect
      // ── Save battle to history ──────────────────────────────
      const record = makeBattleRecord(pMon, eMon, "player", battleTurns, pLevel);
      supaBattle(profile?.name || "unknown", "player", pMon.name, eMon.name, battleTurns);
      setBattleHistory((h) => {
        const n = [record, ...h].slice(0, 50);
        const p = profileRef.current;
        if (p?.isGuest) sessionStorage.setItem(`pkmn_history_${p.name}`, JSON.stringify(n));
        else if (p) localStorage.setItem(`pkmn_history_${p.name}`, JSON.stringify(n));
        return n;
      });
      // ── Story mode progress ─────────────────────────────────
      if (storyBattle != null) {
        setStoryProgress((prev) => {
          const n = [...new Set([...prev, storyBattle])];
          localStorage.setItem(storyKey(profile?.name), JSON.stringify(n));
          return n;
        });
        setStoryBattle(null);
      }
      setWinner("player");
      setScreen(MODES.OVER);
      setBusy(false);
    }, 700);
  }

  // ── Heal center — select individual pokemon to heal ──────────────────────────
  function toggleHealSelect(id) {
    setSelectedToHeal((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  function submitHeal(targetOverride) {
    const p = profileRef.current;
    const target = targetOverride
      ? targetOverride
      : faintedTeam.filter((m) => selectedToHeal.has(m.id)).length > 0
        ? faintedTeam.filter((m) => selectedToHeal.has(m.id))
        : faintedTeam;
    if (target.length === 0) {
      setHealDone(true);
      return;
    }
    setHealQueue([...target]);
    setHealDone(false);
    AUDIO.sfx("heal_chime");
    setTimeout(() => {
      const healedIds = new Set(target.map((m) => m.id));
      setFaintedTeam((ft) => {
        const remaining = ft.filter((m) => !healedIds.has(m.id));
        // Synchronously clear healed pokemon from localStorage
        if (p && !p.isGuest) {
          try {
            localStorage.setItem(`pkmn_fainted_${p.name}`, JSON.stringify(remaining));
          } catch {}
        }
        return remaining;
      });
      setSelectedToHeal(new Set());
      setHealQueue([]);
      setHealDone(true);
      AUDIO.sfx("heal_chime");
    }, 2800);
  }

  // ── Shop ──────────────────────────────────────────────────
  // ── Trade handler ────────────────────────────────────────
  function handleTrade(giving, receiving, cost) {
    // Validate both sides are proper pokemon objects with ids
    if (!giving?.id || !receiving?.id) {
      pushHomeLog("Trade failed: invalid Pokémon selection!");
      return;
    }
    // Get full pokemon data from allPokemon to ensure we have moves/stats
    const fullReceiving = allPokemon.find((p) => p.id === receiving.id);
    if (!fullReceiving) {
      pushHomeLog("Trade failed: Pokémon data not loaded yet. Try again!");
      return;
    }
    // Check coins again at time of trade (double safety)
    if ((profile.coins || 0) < cost) {
      pushHomeLog(`Trade failed: Need ${cost}🪙! You have ${profile.coins || 0}🪙.`);
      return;
    }
    // Deduct coins
    const np = { ...profile, coins: (profile.coins || 0) - cost };
    setProfile(np);
    updateProfile(np);
    // Update unlocked: remove given, add received
    const nu = new Set([...unlockedIds]);
    nu.delete(giving.id);
    nu.add(fullReceiving.id);
    setUnlockedIds(nu);
    const store = profile?.isGuest ? sessionStorage : localStorage;
    store.setItem(`pkmn_unlocked_${profile.name}`, JSON.stringify([...nu]));
    // Update team: replace traded-away pokemon with received one
    setTeam((t) => t.map((m) => (m.id === giving.id ? fullReceiving : m)));
    // If traded the starter, update starter to received
    if (starterPokemon?.id === giving.id) {
      setStarterPokemon(fullReceiving);
      store.setItem(`pkmn_starter_${profile.name}`, JSON.stringify(fullReceiving));
    }
    pushHomeLog(`✅ Traded ${giving.name} → ${fullReceiving.name}! (-${cost}🪙)`);
    setShowTrade(false);
  }

  // ── Story battle start ────────────────────────────────────
  function startStoryBattle(gym, allPokemon) {
    const enemyMon =
      allPokemon.find((p) => p.id === gym.team[gym.team.length - 1]) ||
      allPokemon.find((p) => p.types.includes(gym.type)) ||
      allPokemon[Math.floor(Math.random() * allPokemon.length)];
    if (!enemyMon || !pMon) {
      alert("Select your Pokémon from Team first!");
      return;
    }
    const lvl = teamLevels[pMon.id] || 5;
    const pMax = (pMon.hp + lvl) * 2,
      eMax = (enemyMon.hp + gym.level) * 2;
    setPMon(pMon);
    setEMon({
      ...enemyMon,
      attack: Math.floor(enemyMon.attack * (1 + (gym.level - 50) * 0.02)),
      defense: Math.floor(enemyMon.defense * (1 + (gym.level - 50) * 0.02)),
    });
    setPHP(pMax);
    setEHP(eMax);
    setPMaxHP(pMax);
    setEMaxHP(eMax);
    setPLevel(lvl);
    setLog([
      `🏟️ GYM LEADER ${gym.name.toUpperCase()} wants to battle!`,
      `${gym.hint}`,
      `Go, ${pMon.name.toUpperCase()}! (Lv${lvl})`,
    ]);
    setFaintP(false);
    setFaintE(false);
    setHitP(false);
    setHitE(false);
    setWinner(null);
    setBusy(false);
    setAnim(null);
    setShowItems(false);
    setBattleTurns(0);
    setPMega(false);
    setPMegaSlug(null);
    setPGiga(false);
    setUsedZ(false);
    setUsedMega(false);
    setUsedGiga(false);
    setShowMegaAnim(false);
    setShowGigaAnim(false);
    setWeather(WEATHERS[Math.floor(Math.random() * WEATHERS.length)]);
    setPStatus(null);
    setEStatus(null);
    setStoryBattle(gym.id);
    const bag = {};
    SHOP_ITEMS.forEach((it) => {
      bag[it.id] = inventory[it.id] || 0;
    });
    setBagItems(bag);
    setScreen(MODES.BATTLE);
  }

  function buyItem(item) {
    if ((profile?.coins || 0) < item.cost) {
      alert(`Need ${item.cost} coins!`);
      return;
    }
    const np = { ...profile, coins: (profile.coins || 0) - item.cost };
    setProfile(np);
    updateProfile(np);
    const ni = { ...inventory, [item.id]: (inventory[item.id] || 0) + 1 };
    setInventory(ni);
    localStorage.setItem(`pkmn_inv_${profile?.name}`, JSON.stringify(ni));
    pushHomeLog(`Bought ${item.name}!`);
  }

  // ── Multiplayer ───────────────────────────────────────────
  function connectWS() {
    if (wsRef.current) wsRef.current.close();
    setWsStatus("connecting");
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;
    ws.onopen = () => setWsStatus("connected");
    ws.onclose = () => setWsStatus("disconnected");
    ws.onerror = () => setWsStatus("disconnected");
    ws.onmessage = (e) => handleWS(JSON.parse(e.data));
  }

  function handleWS(msg) {
    switch (msg.type) {
      case "room_joined":
        setRoomId(msg.roomId);
        setMpLog((l) => [...l, `✅ Room ${msg.roomId} — waiting…`]);
        setScreen(MODES.WAIT);
        break;
      case "battle_start":
        setOppMon(msg.opponentPokemon);
        setOppHP(msg.opponentPokemon.hp * 2);
        setMyTurn(msg.firstTurn);
        setIsMpBattle(true);
        setScreen(MODES.MP);
        break;
      case "opponent_move":
        setPHP((h) => Math.max(0, h - msg.damage));
        setShakeP(true);
        setTimeout(() => setShakeP(false), 420);
        setMyTurn(true);
        break;
      case "battle_result":
        setWinner(msg.winner === "you" ? "player" : "enemy");
        setScreen(MODES.OVER);
        break;
    }
  }

  function createRoom() {
    if (!wsRef.current || wsStatus !== "connected") return;
    const code = genRoomCode();
    setRoomInput(code);
    wsRef.current.send(JSON.stringify({ type: "join_room", roomId: code, pokemon: pMon }));
  }

  function joinRoom() {
    if (!wsRef.current || wsStatus !== "connected" || !roomInput) return;
    wsRef.current.send(JSON.stringify({ type: "join_room", roomId: roomInput, pokemon: pMon }));
  }

  function sendMove(move) {
    if (!myTurn || !wsRef.current) return;
    const { dmg } = calcDmg(pMon, move, oppMon, pLevel);
    wsRef.current.send(JSON.stringify({ type: "use_move", move, damage: dmg }));
    setOppHP((h) => Math.max(0, h - dmg));
    setShakeE(true);
    setTimeout(() => setShakeE(false), 420);
    setMpLog((l) => [...l, `You used ${move.name}! -${dmg}`]);
    setMyTurn(false);
  }

  function copyInvite() {
    const inviteText = `Join my Pokémon battle! Room code: ${roomId} — Open the game and enter this code in Multiplayer!`;
    navigator.clipboard.writeText(inviteText).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    });
  }

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [log, mpLog]);

  // ══════════════════════════════════════════════════════════
  //  CHARACTER SCREEN
  // ══════════════════════════════════════════════════════════
  if (screen === MODES.CHAR) {
    return (
      <CharacterScreen
        onDone={(p) => {
          if (p.isGuest) {
            setProfile(p);
            setScreen(MODES.STARTER);
            setTimeout(() => {
              musicStarted.current = true;
              if (musicOn) AUDIO.play("select");
            }, 200);
            return;
          }
          localStorage.setItem("pkmn_active_session", JSON.stringify({ name: p.name, ts: Date.now() }));
          setProfile(p);
          const savedStarter = localStorage.getItem(`pkmn_starter_${p.name}`);
          if (savedStarter) {
            setStarterPokemon(JSON.parse(savedStarter));
            setScreen(MODES.HOME);
          } else {
            setScreen(MODES.STARTER);
          }
          setTimeout(() => {
            musicStarted.current = true;
            if (musicOn) AUDIO.play("home");
          }, 200);
        }}
        onBack={profile?.isGuest && starterPokemon ? () => setScreen(MODES.HOME) : null}
      />
    );
  }

  // ══════════════════════════════════════════════════════════
  //  STARTER SCREEN
  // ══════════════════════════════════════════════════════════
  if (screen === MODES.STARTER) {
    // Show loading only if starters haven't loaded yet (usually < 2 seconds)
    if (startersReady.length === 0)
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#05050d",
            color: "#555",
            fontFamily: "'Press Start 2P',monospace",
            fontSize: "10px",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div style={{ animation: "pulse 1.5s infinite" }}>Loading starters…</div>
          <div
            style={{
              background: "rgba(255,255,255,0.04)",
              borderRadius: 3,
              height: 4,
              width: 220,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: "60%",
                background: "linear-gradient(90deg,#7C4DFF,#4FC3F7)",
                height: "100%",
                animation: "pulse 1s infinite",
              }}
            />
          </div>
        </div>
      );
    // Use startersReady (fast, only ~35 Pokemon) instead of full allPokemon
    const starterPool = startersReady.length > 0 ? startersReady : allPokemon;
    return (
      <StarterScreen
        allPokemon={starterPool}
        onBack={
          profile?.isGuest
            ? () => {
                setProfile(null);
                setScreen(MODES.CHAR);
              }
            : null
        }
        onDone={(p) => {
          setStarterPokemon(p);
          const store = profile?.isGuest ? sessionStorage : localStorage;
          store.setItem(`pkmn_starter_${profile.name}`, JSON.stringify(p));
          const nu = new Set([p.id]);
          setUnlockedIds(nu);
          store.setItem(`pkmn_unlocked_${profile.name}`, JSON.stringify([...nu]));
          // Start at level 5 — must level up through battles
          setTeamLevels((tl) => {
            const nl = { ...tl, [p.id]: 5 };
            if (!profile?.isGuest) localStorage.setItem(`pkmn_levels_${profile.name}`, JSON.stringify(nl));
            return nl;
          });
          setWinStreak(0);
          if (!profile?.isGuest) localStorage.setItem(`pkmn_streak_${profile.name}`, "0");
          setScreen(MODES.HOME);
        }}
      />
    );
  }

  // ══════════════════════════════════════════════════════════
  //  RENDER
  // ══════════════════════════════════════════════════════════
  const canUseZ = !usedZ && (bagItems.z_crystal || 0) > 0;
  const canMega = !usedMega && pMon?.canMega && (bagItems.mega_stone || 0) > 0;
  const canGiga = !usedGiga && pMon?.canGiga && (bagItems.dynamax_band || 0) > 0;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#05050d",
        fontFamily: "'Press Start 2P',monospace",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "clamp(8px,2vw,20px) clamp(8px,2vw,18px)",
        position: "relative",
        overflowX: "hidden",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');

        /* ── Reset & Base ── */
        *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
        html,body{margin:0;padding:0;overflow-x:hidden;}
        input,select,textarea{outline:none!important;-webkit-appearance:none;}
        select option{background:#0a0a1a;color:#ccc;}
        img{max-width:100%;}

        /* ── Font base ── */
        html{font-size:16px;}
        @media(max-width:480px){html{font-size:14px;}}
        @media(max-width:360px){html{font-size:12px;}}

        /* ── Touch targets ── */
        button{min-height:44px;touch-action:manipulation;-webkit-user-select:none;user-select:none;}
        @media(min-width:768px){button{min-height:36px;}}

        /* ── Keyframes ── */
        @keyframes shake{0%,100%{transform:translateX(0)scale(1.42)}25%{transform:translateX(-14px)scale(1.42)}75%{transform:translateX(14px)scale(1.42)}}
        @keyframes shakeBack{0%,100%{transform:scaleX(-1)scale(1.65)}25%{transform:scaleX(-1)translateX(14px)scale(1.65)}75%{transform:scaleX(-1)translateX(-14px)scale(1.65)}}
        @keyframes faintAnim{0%{opacity:1;transform:scale(1.42)translateY(0)}100%{opacity:0;transform:scale(0.55)translateY(60px)}}
        @keyframes floatMon{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
        @keyframes floatMega{0%,100%{transform:translateY(0) scale(1.65) scaleX(-1)}33%{transform:translateY(-10px) scale(1.72) scaleX(-1) rotate(-2deg)}66%{transform:translateY(-6px) scale(1.68) scaleX(-1) rotate(2deg)}}
        @keyframes floatGiga{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
        @keyframes slideIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{opacity:0.4}50%{opacity:1}}
        @keyframes glow{0%,100%{text-shadow:0 0 20px #FFD54F,0 0 50px #FF6B35}50%{text-shadow:0 0 55px #FFD54F,0 0 110px #FF6B35}}
        @keyframes megaGlow{0%,100%{box-shadow:0 0 20px #7C4DFF}50%{box-shadow:0 0 50px #7C4DFF,0 0 90px #F06292}}
        @keyframes gigaGlow{0%,100%{box-shadow:0 0 20px #FFD54F}50%{box-shadow:0 0 50px #FFD54F,0 0 90px #FF6B35}}
        @keyframes zPulse{0%,100%{box-shadow:0 0 20px #FF6B35}50%{box-shadow:0 0 50px #FF6B35,0 0 90px #FFD54F}}
        @keyframes loginBlob1{0%{transform:translate(0,0) scale(1)}100%{transform:translate(5%,8%) scale(1.1)}}
        @keyframes loginBlob2{0%{transform:translate(0,0) scale(1)}100%{transform:translate(-6%,4%) scale(1.08)}}
        @keyframes loginBlob3{0%{transform:translate(0,0) scale(1)}100%{transform:translate(3%,-5%) scale(1.06)}}
        @keyframes floatParticle0{0%{transform:translateY(0)}100%{transform:translateY(-18px)}}
        @keyframes floatParticle1{0%{transform:translateY(0)}100%{transform:translateY(-12px)}}
        @keyframes floatParticle2{0%{transform:translateY(0)}100%{transform:translateY(-22px)}}
        @keyframes floatParticle3{0%{transform:translateY(0)}100%{transform:translateY(-15px)}}

        /* ── Interactive ── */
        .pcard:hover:not([disabled]){transform:translateY(-4px) scale(1.06)!important;z-index:2}
        .btn:hover:not(:disabled){filter:brightness(1.35);transform:scale(1.04);}
        .btn:active:not(:disabled){transform:scale(0.95);}

        /* ── Scrollbar ── */
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-track{background:#080816}
        ::-webkit-scrollbar-thumb{background:#1e1e32;border-radius:4px}

        /* ── Home grid — 2 cols on mobile, 3 on tablet, 4 on desktop ── */
        .home-grid{
          display:grid;
          grid-template-columns:repeat(2,1fr);
          gap:10px;
        }
        @media(min-width:500px){.home-grid{grid-template-columns:repeat(3,1fr);}}
        @media(min-width:700px){.home-grid{grid-template-columns:repeat(4,1fr);}}

        /* ── Battle arena ── */
        .battle-arena{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;}
        @media(max-width:560px){
          .battle-arena{flex-direction:column;gap:6px;}
          .battle-arena>*{min-width:0!important;flex:1 1 100%!important;}
        }

        /* ── Move grid ── */
        .move-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;}
        @media(max-width:360px){.move-grid{grid-template-columns:1fr;}}

        /* ── Battle sprite ── */
        @media(max-width:480px){.battle-sprite{width:72px!important}}

        /* ── Top bar — shrink on very small screens ── */
        @media(max-width:360px){
          .top-bar-btn{padding:5px 8px!important;font-size:9px!important;}
        }

        /* ── Profile bar responsive ── */
        .profile-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:nowrap;}
        @media(max-width:480px){
          .profile-bar{flex-wrap:wrap;gap:8px;}
          .profile-bar .starter-chip{display:none;}
        }

        /* ── Input/select on mobile ── */
        @media(max-width:480px){
          input,select{font-size:16px!important;} /* prevents iOS zoom */
        }
      `}</style>

      {/* Background grid */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(124,77,255,0.035)1px,transparent 1px),linear-gradient(90deg,rgba(124,77,255,0.035)1px,transparent 1px)",
          backgroundSize: "36px 36px",
          pointerEvents: "none",
        }}
      />

      {/* ── TOP BAR ─────────────────────────────────────── */}
      {screen !== MODES.HOME &&
        screen !== MODES.CHAR &&
        screen !== MODES.STARTER &&
        screen !== MODES.MP_SOON && (
          <div style={{ position: "fixed", top: 12, left: 12, zIndex: 300 }}>
            <button
              className="btn"
              onClick={(e) => {
                e.stopPropagation();
                if (
                  screen === MODES.BATTLE ||
                  screen === MODES.OVER ||
                  screen === MODES.WAIT ||
                  screen === MODES.MP
                ) {
                  setBusy(false);
                  setAnim(null);
                  setWinner(null);
                  setScreen(MODES.SELECT);
                  if (musicOn && musicStarted.current) AUDIO.play("select");
                } else if (screen === MODES.UNLOCK) {
                  setScreen(MODES.HOME);
                  if (musicOn && musicStarted.current) setTimeout(() => AUDIO.play("home"), 80);
                } else {
                  AUDIO.stop();
                  AUDIO.theme = null;
                  setScreen(MODES.HOME);
                  if (musicOn && musicStarted.current) setTimeout(() => AUDIO.play("home"), 80);
                }
              }}
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: 9,
                padding: "7px 14px",
                color: "#888",
                cursor: "pointer",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "clamp(9px,1.8vw,12px)",
                display: "flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              ←{" "}
              {screen === MODES.BATTLE || screen === MODES.OVER
                ? "SELECT"
                : screen === MODES.UNLOCK
                  ? "HOME"
                  : screen === MODES.SELECT ||
                      screen === MODES.UNLOCK ||
                      screen === MODES.TEAM ||
                      screen === MODES.SHOP ||
                      screen === MODES.HEAL ||
                      screen === MODES.STORY ||
                      screen === MODES.HISTORY
                    ? "HOME"
                    : "BACK"}
            </button>
          </div>
        )}

      {screen !== MODES.MP_SOON && (
        <div
          style={{
            position: "fixed",
            top: 12,
            right: 12,
            display: "flex",
            gap: 6,
            zIndex: 300,
            flexWrap: "wrap",
            justifyContent: "flex-end",
          }}
        >
          {screen !== MODES.HOME && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                AUDIO.stop();
                AUDIO.theme = null;
                setScreen(MODES.HOME);
                setBusy(false);
                setAnim(null);
                setWinner(null);
                if (musicOn && musicStarted.current) setTimeout(() => AUDIO.play("home"), 80);
              }}
              className="btn"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 8,
                padding: "7px 11px",
                color: "#aaa",
                cursor: "pointer",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "clamp(10px,2vw,14px)",
              }}
            >
              🏠
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowBoard(true);
            }}
            className="btn"
            style={{
              background: "rgba(255,213,79,0.07)",
              border: "1px solid rgba(255,213,79,0.18)",
              borderRadius: 8,
              padding: "7px 10px",
              color: "#FFD54F",
              cursor: "pointer",
              fontFamily: "'Press Start 2P',monospace",
              fontSize: "12px",
            }}
          >
            🏆
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowChallenges(true);
            }}
            className="btn"
            style={{
              background: "rgba(79,195,247,0.07)",
              border: "1px solid rgba(79,195,247,0.18)",
              borderRadius: 8,
              padding: "7px 10px",
              color: "#4FC3F7",
              cursor: "pointer",
              fontFamily: "'Press Start 2P',monospace",
              fontSize: "12px",
              position: "relative",
            }}
          >
            📅
            {challenges.filter((c) => !c.done).length > 0 && (
              <span
                style={{
                  position: "absolute",
                  top: -3,
                  right: -3,
                  background: "#f44336",
                  color: "#fff",
                  fontSize: "7px",
                  borderRadius: "50%",
                  width: 14,
                  height: 14,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "'Press Start 2P',monospace",
                }}
              >
                {challenges.filter((c) => !c.done).length}
              </span>
            )}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              const n = !musicOn;
              setMusicOn(n);
              if (!n) AUDIO.stop();
              else if (musicStarted.current)
                AUDIO.play(screen === MODES.BATTLE || screen === MODES.MP ? "battle" : "home");
            }}
            className="btn"
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 8,
              padding: "7px 10px",
              color: musicOn ? "#FFD54F" : "#333",
              cursor: "pointer",
              fontFamily: "'Press Start 2P',monospace",
              fontSize: "14px",
            }}
          >
            {musicOn ? "♪" : "♩"}
          </button>
        </div>
      )}

      {showBoard && <HallOfFame onClose={() => setShowBoard(false)} currentName={profile?.name} />}
      {showChallenges && (
        <DailyChallengesScreen challenges={challenges} onClose={() => setShowChallenges(false)} />
      )}
      {screen === MODES.DEX && (
        <PokedexScreen
          allPokemon={allPokemon}
          unlockedIds={unlockedIds}
          starterPokemon={starterPokemon}
          isGuest={!!profile?.isGuest}
          onClose={() => setScreen(MODES.HOME)}
        />
      )}
      {screen === MODES.CARD && (
        <TrainerCard
          profile={profile}
          starterPokemon={starterPokemon}
          winStreak={winStreak}
          unlockedIds={unlockedIds}
          onClose={() => setScreen(MODES.HOME)}
        />
      )}
      {showStreakBanner && <StreakBanner streak={winStreak + 1} />}

      {/* ── HEADER ──────────────────────────────────────── */}
      {screen !== MODES.MP_SOON && (
        <div
          style={{
            textAlign: "center",
            marginBottom: "clamp(10px,2.5vw,20px)",
            paddingTop: "clamp(50px,10vw,64px)",
          }}
        >
          <div
            style={{
              fontSize: "clamp(16px,4vw,28px)",
              background: "linear-gradient(135deg,#FF6B35,#FFD54F,#4FC3F7,#7C4DFF,#F06292)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              letterSpacing: 2,
              marginBottom: 4,
              fontFamily: "'Press Start 2P',monospace",
            }}
          >
            ⚡ POKÉMON
          </div>
          <div
            style={{
              fontSize: "clamp(6px,1.3vw,10px)",
              color: "#252535",
              letterSpacing: 5,
              fontFamily: "'Press Start 2P',monospace",
            }}
          >
            BATTLE ARENA
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          HOME SCREEN
      ══════════════════════════════════════════════════ */}
      {screen === MODES.HOME && (
        <div style={{ width: "100%", maxWidth: 720, display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Guest sign-in banner */}
          {profile?.isGuest && (
            <div
              style={{
                background: "linear-gradient(135deg,rgba(124,77,255,0.15),rgba(79,195,247,0.1))",
                border: "1.5px solid rgba(124,77,255,0.4)",
                borderRadius: 14,
                padding: "clamp(12px,2.5vw,16px) clamp(14px,3vw,20px)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 10,
                marginBottom: 4,
              }}
            >
              <div>
                <div
                  style={{
                    color: "#FFD54F",
                    fontSize: "clamp(9px,1.8vw,12px)",
                    fontFamily: "'Press Start 2P',monospace",
                    marginBottom: 4,
                  }}
                >
                  👤 PLAYING AS GUEST
                </div>
                <div
                  style={{
                    color: "#555",
                    fontSize: "clamp(7px,1.3vw,9px)",
                    fontFamily: "'Press Start 2P',monospace",
                  }}
                >
                  Sign in to save your progress!
                </div>
              </div>
              <button
                onClick={() => setScreen(MODES.CHAR)}
                className="btn"
                style={{
                  background: "linear-gradient(135deg,rgba(124,77,255,0.4),rgba(79,195,247,0.25))",
                  border: "2px solid rgba(124,77,255,0.7)",
                  borderRadius: 10,
                  padding: "clamp(9px,1.8vw,12px) clamp(14px,2.5vw,20px)",
                  color: "#fff",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "clamp(9px,1.8vw,12px)",
                  boxShadow: "0 0 20px rgba(124,77,255,0.3)",
                  whiteSpace: "nowrap",
                }}
              >
                🔐 SIGN IN
              </button>
            </div>
          )}

          {/* Profile bar */}
          <div
            className="profile-bar"
            style={{
              background: "rgba(10,10,28,0.98)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 14,
              padding: "12px 14px",
            }}
          >
            {/* Left: avatar + name + stats */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
              <ProfileAvatar profile={profile} size={42} />
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span
                    style={{
                      color: "#fff",
                      fontSize: "clamp(11px,2vw,16px)",
                      fontFamily: "'Press Start 2P',monospace",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {profile?.name}
                  </span>
                  {profile?.isGuest && (
                    <span
                      style={{
                        color: "#555",
                        fontSize: "clamp(6px,1vw,8px)",
                        fontFamily: "'Press Start 2P',monospace",
                        background: "rgba(255,255,255,0.05)",
                        borderRadius: 4,
                        padding: "2px 6px",
                      }}
                    >
                      GUEST
                    </span>
                  )}
                </div>
                <div
                  style={{
                    color: "#444",
                    fontSize: "8px",
                    fontFamily: "'Press Start 2P',monospace",
                    marginTop: 4,
                    display: "flex",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <span>
                    <span style={{ color: "#4CAF50" }}>{profile?.wins || 0}</span>W /{" "}
                    <span style={{ color: "#f44336" }}>{profile?.losses || 0}</span>L
                  </span>
                  <span style={{ color: "#FFD54F" }}>🪙{profile?.coins || 0}</span>
                </div>
              </div>
            </div>

            {/* Center: starter pokemon */}
            {starterPokemon && (
              <div
                className="starter-chip"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.06)",
                  borderRadius: 10,
                  padding: "6px 10px",
                }}
              >
                <img
                  src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${starterPokemon.id}.png`}
                  style={{ width: 30, imageRendering: "pixelated" }}
                />
                <div>
                  <div
                    style={{
                      color: "#FFD54F",
                      fontSize: "7px",
                      fontFamily: "'Press Start 2P',monospace",
                      marginBottom: 2,
                    }}
                  >
                    STARTER
                  </div>
                  <div
                    style={{
                      color: "#fff",
                      fontSize: "8px",
                      fontFamily: "'Press Start 2P',monospace",
                      textTransform: "capitalize",
                    }}
                  >
                    {starterPokemon.name}
                  </div>
                </div>
              </div>
            )}

            {/* Right: sign out */}
            <button
              onClick={() => {
                localStorage.removeItem("pkmn_active_session");
                AUDIO.stop();
                AUDIO.theme = null;
                setProfile(null);
                setScreen(MODES.CHAR);
                setStarterPokemon(null);
                setUnlockedIds(new Set());
                setTeam([]);
                setFaintedTeam([]);
                setBattleHistory([]);
              }}
              className="btn"
              style={{
                background: "rgba(244,67,54,0.08)",
                border: "1px solid rgba(244,67,54,0.25)",
                borderRadius: 8,
                padding: "9px 14px",
                color: "#f44336",
                cursor: "pointer",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "clamp(7px,1.3vw,9px)",
                whiteSpace: "nowrap",
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              🚪 <span>SIGN OUT</span>
            </button>
          </div>

          {/* Injured warning */}
          {faintedTeam.length > 0 && (
            <div
              style={{
                background: "rgba(244,67,54,0.08)",
                border: "1px solid rgba(244,67,54,0.3)",
                borderRadius: 12,
                padding: "12px 16px",
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div
                  style={{
                    color: "#f44336",
                    fontSize: "11px",
                    fontFamily: "'Press Start 2P',monospace",
                    marginBottom: 4,
                  }}
                >
                  ⚠️ INJURED POKÉMON
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {faintedTeam.map((f) => (
                    <span
                      key={f.id}
                      style={{ color: "#888", fontSize: "8px", fontFamily: "'Press Start 2P',monospace" }}
                    >
                      💀{f.name}
                    </span>
                  ))}
                </div>
              </div>
              <button
                onClick={() => {
                  setHealDone(false);
                  setScreen(MODES.HEAL);
                }}
                className="btn"
                style={{
                  background: "rgba(244,67,54,0.15)",
                  border: "1px solid rgba(244,67,54,0.4)",
                  borderRadius: 9,
                  padding: "9px 14px",
                  color: "#f44336",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "10px",
                }}
              >
                🏥 HEAL NOW
              </button>
            </div>
          )}

          {/* Main actions */}
          <div className="home-grid">
            {[
              {
                icon: "⚔️",
                label: "BATTLE",
                sub: "VS CPU",
                col: "#FF6B35",
                action: () => setScreen(MODES.SELECT),
              },
              {
                icon: "👥",
                label: "TEAM",
                sub: "Manage roster",
                col: "#4FC3F7",
                action: () => setScreen(MODES.TEAM),
              },
              {
                icon: "🛒",
                label: "SHOP",
                sub: "Spend coins",
                col: "#FFD54F",
                action: () => setScreen(MODES.SHOP),
              },
              {
                icon: "🏥",
                label: "POKÉMON\nCENTER",
                sub: "Heal fainted",
                col: "#f44336",
                action: () => {
                  setHealDone(false);
                  setScreen(MODES.HEAL);
                },
              },
              {
                icon: "👤",
                label: "PROFILE",
                sub: "Edit avatar & account",
                col: "#CE93D8",
                action: () => setScreen(MODES.PROFILE),
              },
              {
                icon: "🌐",
                label: "MULTIPLAYER",
                sub: "Coming soon!",
                col: "#7C4DFF",
                action: () => setScreen(MODES.MP_SOON),
              },
              {
                icon: "📖",
                label: "POKÉDEX",
                sub: `${unlockedIds.size} caught`,
                col: "#4FC3F7",
                action: () => setScreen(MODES.DEX),
              },
              {
                icon: "📅",
                label: "CHALLENGES",
                sub: `${challenges.filter((c) => !c.done).length} remaining`,
                col: "#66BB6A",
                action: () => setShowChallenges(true),
                badge:
                  challenges.filter((c) => !c.done).length > 0
                    ? challenges.filter((c) => !c.done).length
                    : null,
              },
              {
                icon: "🎴",
                label: "TRAINER CARD",
                sub: "View your record",
                col: "#CE93D8",
                action: () => setScreen(MODES.CARD),
              },
              {
                icon: "🗺️",
                label: "STORY MODE",
                sub: `${storyProgress.length}/${STORY_GYMS.length} badges`,
                col: "#FF6B35",
                action: () => setScreen(MODES.STORY),
              },
              {
                icon: "📜",
                label: "BATTLE LOG",
                sub: `${battleHistory.length} battles`,
                col: "#9E9E9E",
                action: () => setScreen(MODES.HISTORY),
              },
              {
                icon: "🔄",
                label: "TRADE",
                sub: "Swap Pokémon",
                col: "#66BB6A",
                action: () => setShowTrade(true),
              },
            ].map((b, i) => (
              <div
                key={i}
                onClick={b.action}
                className="btn pcard"
                style={{
                  background: `linear-gradient(160deg,rgba(14,14,36,0.98),rgba(6,6,22,0.99))`,
                  border: `1.5px solid ${b.col}33`,
                  borderRadius: 12,
                  padding: "clamp(12px,3vw,18px) clamp(8px,2vw,14px)",
                  cursor: "pointer",
                  textAlign: "center",
                  transition: "all 0.16s",
                  boxShadow: `0 4px 20px ${b.col}18`,
                  position: "relative",
                }}
              >
                {b.badge && (
                  <div
                    style={{
                      position: "absolute",
                      top: 6,
                      right: 6,
                      background: "#f44336",
                      color: "#fff",
                      fontSize: "7px",
                      borderRadius: "50%",
                      width: 16,
                      height: 16,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: "'Press Start 2P',monospace",
                    }}
                  >
                    {b.badge}
                  </div>
                )}
                <div style={{ fontSize: "clamp(20px,4vw,30px)", marginBottom: 4 }}>{b.icon}</div>
                <div
                  style={{
                    color: "#fff",
                    fontSize: "clamp(8px,1.6vw,12px)",
                    fontFamily: "'Press Start 2P',monospace",
                    marginBottom: 3,
                    whiteSpace: "pre-line",
                    lineHeight: 1.5,
                  }}
                >
                  {b.label}
                </div>
                <div
                  style={{
                    color: "#333",
                    fontSize: "clamp(6px,1.1vw,8px)",
                    fontFamily: "'Press Start 2P',monospace",
                  }}
                >
                  {b.sub}
                </div>
              </div>
            ))}
          </div>

          {/* Win streak display */}
          {winStreak >= 2 && (
            <div
              style={{
                background: "linear-gradient(135deg,rgba(255,107,53,0.12),rgba(255,213,79,0.08))",
                border: "1px solid rgba(255,107,53,0.3)",
                borderRadius: 12,
                padding: "10px 16px",
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <div style={{ fontSize: "24px" }}>🔥</div>
              <div>
                <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "10px", color: "#FF6B35" }}>
                  WIN STREAK: {winStreak}
                </div>
                <div
                  style={{
                    fontFamily: "'Press Start 2P',monospace",
                    fontSize: "8px",
                    color: "#555",
                    marginTop: 2,
                  }}
                >
                  Coin bonus: ×{winStreak >= 5 ? 3 : winStreak >= 3 ? 2 : 1} — keep it going!
                </div>
              </div>
            </div>
          )}

          {/* Daily challenges teaser */}
          <div
            onClick={() => setShowChallenges(true)}
            className="btn pcard"
            style={{
              background: "rgba(10,10,28,0.98)",
              border: "1px solid rgba(79,195,247,0.15)",
              borderRadius: 12,
              padding: "12px 16px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div style={{ fontSize: "22px" }}>📅</div>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "9px",
                  color: "#4FC3F7",
                  marginBottom: 3,
                }}
              >
                DAILY CHALLENGES
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {challenges.map((c, i) => (
                  <div key={i} style={{ fontSize: "14px" }}>
                    {c.done ? "✅" : c.icon}
                  </div>
                ))}
              </div>
            </div>
            <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "8px", color: "#333" }}>
              {challenges.filter((c) => c.done).length}/3 done
            </div>
          </div>

          {homeLog.length > 0 && (
            <div
              style={{
                background: "rgba(4,4,12,0.8)",
                border: "1px solid rgba(255,255,255,0.05)",
                borderRadius: 9,
                padding: "10px 14px",
              }}
            >
              {homeLog.map((l, i) => (
                <div
                  key={i}
                  style={{
                    color: "#555",
                    fontSize: "9px",
                    fontFamily: "'Press Start 2P',monospace",
                    lineHeight: 2,
                  }}
                >
                  {l}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          BATTLE SELECT — owned Pokémon only
      ══════════════════════════════════════════════════ */}
      {screen === MODES.SELECT && (
        <div style={{ width: "100%", maxWidth: 960, paddingTop: "clamp(52px,11vw,68px)" }}>
          <div style={{ textAlign: "center", marginBottom: "clamp(12px,2.5vw,18px)" }}>
            <div
              style={{
                fontSize: "clamp(13px,3vw,20px)",
                color: "#FFD54F",
                fontFamily: "'Press Start 2P',monospace",
                marginBottom: 6,
              }}
            >
              ⚔️ CHOOSE YOUR FIGHTER
            </div>
            <div
              style={{
                fontSize: "clamp(8px,1.5vw,11px)",
                color: "#333",
                fontFamily: "'Press Start 2P',monospace",
              }}
            >
              {allPokemon.filter(isUnlocked).length} Pokémon owned
              {" · "}
              <button
                onClick={() => setScreen(MODES.UNLOCK)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#4FC3F7",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "clamp(8px,1.5vw,11px)",
                  textDecoration: "underline",
                }}
              >
                + Unlock more →
              </button>
            </div>
          </div>

          {/* Search */}
          <div style={{ display: "flex", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
            <input
              value={searchQ}
              onChange={(e) => {
                setSearchQ(e.target.value);
                setPage(0);
              }}
              placeholder="Search your Pokémon…"
              style={{
                flex: "1 1 160px",
                minWidth: 140,
                background: "rgba(255,255,255,0.05)",
                border: "1.5px solid rgba(255,255,255,0.12)",
                borderRadius: 10,
                padding: "clamp(9px,1.8vw,12px) clamp(10px,2vw,14px)",
                color: "#fff",
                fontSize: "clamp(10px,1.8vw,13px)",
                fontFamily: "'Press Start 2P',monospace",
              }}
            />
            <select
              value={typeFilt}
              onChange={(e) => {
                setTypeFilt(e.target.value);
                setPage(0);
              }}
              style={{
                background: "rgba(10,10,28,0.98)",
                border: "1.5px solid rgba(255,255,255,0.12)",
                borderRadius: 10,
                padding: "clamp(9px,1.8vw,12px)",
                color: "#888",
                fontSize: "clamp(9px,1.6vw,12px)",
                fontFamily: "'Press Start 2P',monospace",
              }}
            >
              <option value="all">All Types</option>
              {Object.keys(TC).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Owned Pokémon grid */}
          {(() => {
            const owned = allPokemon.filter(
              (p) =>
                isUnlocked(p) &&
                (searchQ
                  ? p.name.toLowerCase().includes(searchQ.toLowerCase()) || String(p.id).includes(searchQ)
                  : true) &&
                (typeFilt !== "all" ? p.types.includes(typeFilt) : true),
            );
            if (owned.length === 0)
              return (
                <div
                  style={{
                    textAlign: "center",
                    padding: "clamp(20px,4vw,40px)",
                    background: "rgba(255,255,255,0.02)",
                    border: "1px solid rgba(255,255,255,0.06)",
                    borderRadius: 16,
                  }}
                >
                  <div style={{ fontSize: "clamp(24px,5vw,40px)", marginBottom: 12 }}>📭</div>
                  <div
                    style={{
                      color: "#555",
                      fontSize: "clamp(9px,1.8vw,12px)",
                      fontFamily: "'Press Start 2P',monospace",
                      marginBottom: 12,
                    }}
                  >
                    No Pokémon found!
                  </div>
                  <button
                    onClick={() => setScreen(MODES.UNLOCK)}
                    className="btn"
                    style={{
                      background: "rgba(79,195,247,0.15)",
                      border: "1.5px solid rgba(79,195,247,0.4)",
                      borderRadius: 10,
                      padding: "clamp(10px,2vw,13px) clamp(16px,3vw,24px)",
                      color: "#4FC3F7",
                      cursor: "pointer",
                      fontFamily: "'Press Start 2P',monospace",
                      fontSize: "clamp(9px,1.8vw,12px)",
                    }}
                  >
                    🔓 UNLOCK POKÉMON
                  </button>
                </div>
              );
            return (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill,minmax(clamp(120px,16vw,160px),1fr))",
                  gap: "clamp(8px,1.5vw,12px)",
                  marginBottom: 16,
                }}
              >
                {owned.map((p) => {
                  const isTrulyFainted = faintedTeam.some((f) => f.id === p.id && f.fainted);
                  return (
                    <div key={p.id} className="pcard" style={{ position: "relative" }}>
                      <PokemonCard
                        mon={p}
                        onSelect={(m) => {
                          if (isTrulyFainted) {
                            setHealDone(false);
                            setScreen(MODES.HEAL);
                          } else {
                            startBattle(m);
                          }
                        }}
                        selected={false}
                        unlocked={true}
                        coins={profile?.coins || 0}
                        onUnlock={() => {}}
                        cost={0}
                      />
                      {isTrulyFainted && (
                        <div
                          style={{
                            position: "absolute",
                            inset: 0,
                            background: "rgba(0,0,0,0.72)",
                            borderRadius: "inherit",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 6,
                            pointerEvents: "none",
                          }}
                        >
                          <div style={{ fontSize: "22px" }}>💀</div>
                          <div
                            style={{
                              color: "#f44336",
                              fontSize: "8px",
                              fontFamily: "'Press Start 2P',monospace",
                              textAlign: "center",
                              lineHeight: 1.6,
                            }}
                          >
                            FAINTED
                            <br />
                            <span style={{ color: "#888", fontSize: "6px" }}>Heal first</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          UNLOCK SHOP — browse all Pokémon, buy what you want
      ══════════════════════════════════════════════════ */}
      {screen === MODES.UNLOCK && (
        <div style={{ width: "100%", maxWidth: 960, paddingTop: "clamp(52px,11vw,68px)" }}>
          <div style={{ textAlign: "center", marginBottom: "clamp(12px,2.5vw,18px)" }}>
            <div
              style={{
                fontSize: "clamp(13px,3vw,20px)",
                color: "#4FC3F7",
                fontFamily: "'Press Start 2P',monospace",
                marginBottom: 6,
              }}
            >
              🔓 UNLOCK POKÉMON
            </div>
            <div
              style={{
                fontSize: "clamp(8px,1.5vw,11px)",
                color: "#FFD54F",
                fontFamily: "'Press Start 2P',monospace",
              }}
            >
              Balance: {profile?.coins || 0}🪙
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 10, flexWrap: "wrap", alignItems: "center" }}>
            <input
              value={searchQ}
              onChange={(e) => {
                setSearchQ(e.target.value);
                setPage(0);
              }}
              placeholder="Search Pokémon…"
              style={{
                flex: "1 1 160px",
                minWidth: 140,
                background: "rgba(255,255,255,0.05)",
                border: "1.5px solid rgba(255,255,255,0.12)",
                borderRadius: 10,
                padding: "clamp(9px,1.8vw,12px) clamp(10px,2vw,14px)",
                color: "#fff",
                fontSize: "clamp(10px,1.8vw,13px)",
                fontFamily: "'Press Start 2P',monospace",
              }}
            />
            <select
              value={typeFilt}
              onChange={(e) => {
                setTypeFilt(e.target.value);
                setPage(0);
              }}
              style={{
                background: "rgba(10,10,28,0.98)",
                border: "1.5px solid rgba(255,255,255,0.12)",
                borderRadius: 10,
                padding: "clamp(9px,1.8vw,12px)",
                color: "#888",
                fontSize: "clamp(9px,1.6vw,12px)",
                fontFamily: "'Press Start 2P',monospace",
              }}
            >
              <option value="all">All Types</option>
              {Object.keys(TC).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <button
              onClick={() => setShowLeg((l) => !l)}
              className="btn"
              style={{
                background: showLeg ? "rgba(255,213,79,0.15)" : "transparent",
                border: `1.5px solid ${showLeg ? "#FFD54F55" : "rgba(255,255,255,0.1)"}`,
                borderRadius: 10,
                padding: "clamp(9px,1.8vw,12px)",
                color: showLeg ? "#FFD54F" : "#444",
                cursor: "pointer",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "clamp(9px,1.6vw,12px)",
              }}
            >
              ⭐ LEGENDS
            </button>
          </div>

          <div style={{ display: "flex", gap: 5, marginBottom: 10, flexWrap: "wrap" }}>
            <button
              onClick={() => {
                setGenFilt("all");
                setPage(0);
              }}
              className="btn"
              style={{
                background: genFilt === "all" ? "rgba(255,255,255,0.08)" : "transparent",
                border: `1px solid ${genFilt === "all" ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.06)"}`,
                borderRadius: 8,
                padding: "clamp(5px,1vw,7px) clamp(8px,1.5vw,11px)",
                color: genFilt === "all" ? "#ccc" : "#333",
                cursor: "pointer",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "clamp(7px,1.3vw,9px)",
              }}
            >
              ALL
            </button>
            {Object.entries(GENS).map(([g, d]) => (
              <button
                key={g}
                onClick={() => {
                  setGenFilt(genFilt === g ? "all" : g);
                  setPage(0);
                }}
                className="btn"
                style={{
                  background: genFilt === g ? `${d.col}22` : "transparent",
                  border: `1px solid ${genFilt === g ? d.col + "55" : "rgba(255,255,255,0.06)"}`,
                  borderRadius: 8,
                  padding: "clamp(5px,1vw,7px) clamp(7px,1.3vw,10px)",
                  color: genFilt === g ? d.col : "#2a2a3a",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "clamp(7px,1.3vw,9px)",
                }}
              >
                G{g}
              </button>
            ))}
          </div>

          {loading && (
            <div style={{ marginBottom: 10, textAlign: "center" }}>
              <div
                style={{
                  color: "#333",
                  fontSize: "clamp(8px,1.5vw,10px)",
                  fontFamily: "'Press Start 2P',monospace",
                  animation: "pulse 1.5s infinite",
                  marginBottom: 6,
                }}
              >
                Loading Pokédex {loadPct}%…
              </div>
              <div
                style={{
                  background: "rgba(255,255,255,0.04)",
                  borderRadius: 4,
                  height: 4,
                  overflow: "hidden",
                  maxWidth: 300,
                  margin: "0 auto",
                }}
              >
                <div
                  style={{
                    width: `${loadPct}%`,
                    background: "linear-gradient(90deg,#7C4DFF,#4FC3F7)",
                    height: "100%",
                    transition: "width 0.3s",
                  }}
                />
              </div>
            </div>
          )}

          <div
            style={{
              color: "#1a1a2e",
              fontSize: "clamp(8px,1.5vw,10px)",
              fontFamily: "'Press Start 2P',monospace",
              marginBottom: 10,
            }}
          >
            {filteredPokemon.length} Pokémon • page {page + 1}/
            {Math.max(1, Math.ceil(filteredPokemon.length / PAGE))}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(clamp(120px,16vw,160px),1fr))",
              gap: "clamp(8px,1.5vw,12px)",
              marginBottom: 16,
            }}
          >
            {pagedPokemon.map((p) => (
              <div key={p.id} className="pcard">
                <PokemonCard
                  mon={p}
                  onSelect={(m) => startBattle(m)}
                  selected={false}
                  unlocked={isUnlocked(p)}
                  coins={profile?.coins || 0}
                  onUnlock={unlockPokemon}
                  cost={p.legendary ? UNLOCK_COST * 3 : p.canMega ? UNLOCK_COST * 2 : UNLOCK_COST}
                  shopMode={true}
                />
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            {page > 0 && (
              <button
                onClick={() => setPage((p) => p - 1)}
                className="btn"
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1.5px solid rgba(255,255,255,0.1)",
                  borderRadius: 10,
                  padding: "clamp(9px,1.8vw,12px) clamp(14px,2.5vw,20px)",
                  color: "#777",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "clamp(9px,1.8vw,12px)",
                }}
              >
                ← PREV
              </button>
            )}
            {(page + 1) * PAGE < filteredPokemon.length && (
              <button
                onClick={() => setPage((p) => p + 1)}
                className="btn"
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1.5px solid rgba(255,255,255,0.1)",
                  borderRadius: 10,
                  padding: "clamp(9px,1.8vw,12px) clamp(14px,2.5vw,20px)",
                  color: "#777",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "clamp(9px,1.8vw,12px)",
                }}
              >
                NEXT →
              </button>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TEAM MANAGEMENT
      ══════════════════════════════════════════════════ */}
      {screen === MODES.TEAM && (
        <div style={{ width: "100%", maxWidth: 900, paddingTop: "clamp(52px,11vw,68px)" }}>
          <div
            style={{
              color: "#FFD54F",
              fontSize: "clamp(11px,2.5vw,16px)",
              fontFamily: "'Press Start 2P',monospace",
              marginBottom: 4,
              textAlign: "center",
            }}
          >
            YOUR TEAM ({team.length}/6)
          </div>
          {team.length > 0 && (
            <div
              style={{
                background: "rgba(10,10,28,0.98)",
                border: "1px solid rgba(255,255,255,0.07)",
                borderRadius: 14,
                padding: "14px",
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  color: "#888",
                  fontSize: "9px",
                  fontFamily: "'Press Start 2P',monospace",
                  marginBottom: 10,
                }}
              >
                ACTIVE TEAM
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {team.map((m) => {
                  const isFainted = faintedTeam.some((f) => f.id === m.id);
                  const lvl = teamLevels[m.id] || 5;
                  return (
                    <div
                      key={m.id}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 4,
                        opacity: isFainted ? 0.4 : 1,
                      }}
                    >
                      <img
                        src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${m.id}.png`}
                        style={{ width: 44, imageRendering: "pixelated" }}
                      />
                      <div
                        style={{
                          color: "#ccc",
                          fontSize: "7px",
                          fontFamily: "'Press Start 2P',monospace",
                          textTransform: "capitalize",
                          textAlign: "center",
                        }}
                      >
                        {m.name}
                      </div>
                      <div
                        style={{
                          color: "#FFD54F",
                          fontSize: "7px",
                          fontFamily: "'Press Start 2P',monospace",
                        }}
                      >
                        Lv{lvl}
                      </div>
                      {isFainted && (
                        <div
                          style={{
                            color: "#f44336",
                            fontSize: "6px",
                            fontFamily: "'Press Start 2P',monospace",
                          }}
                        >
                          💀FAINT
                        </div>
                      )}
                      <button
                        onClick={() => toggleTeam(m)}
                        style={{
                          background: "rgba(244,67,54,0.1)",
                          border: "1px solid rgba(244,67,54,0.3)",
                          borderRadius: 5,
                          padding: "3px 7px",
                          color: "#f44336",
                          cursor: "pointer",
                          fontFamily: "'Press Start 2P',monospace",
                          fontSize: "6px",
                        }}
                      >
                        REMOVE
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <div
            style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(110px,1fr))", gap: 8 }}
          >
            {allPokemon.filter(isUnlocked).map((p) => (
              <div
                key={p.id}
                className="pcard"
                onClick={() => toggleTeam(p)}
                style={{
                  background: team.some((t) => t.id === p.id)
                    ? "rgba(79,195,247,0.08)"
                    : "rgba(10,10,24,0.98)",
                  border: `1px solid ${team.some((t) => t.id === p.id) ? "#4FC3F7" : "rgba(255,255,255,0.06)"}`,
                  borderRadius: 11,
                  padding: "10px 8px",
                  cursor: "pointer",
                  textAlign: "center",
                  transition: "all 0.15s",
                }}
              >
                <img
                  src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`}
                  style={{ width: 48, imageRendering: "pixelated" }}
                />
                <div
                  style={{
                    color: "#ccc",
                    fontSize: "9px",
                    fontFamily: "'Press Start 2P',monospace",
                    textTransform: "capitalize",
                  }}
                >
                  {p.name}
                </div>
                {team.some((t) => t.id === p.id) && <div style={{ fontSize: "14px", marginTop: 2 }}>✅</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          SHOP
      ══════════════════════════════════════════════════ */}
      {screen === MODES.SHOP && (
        <div style={{ width: "100%", maxWidth: 680, paddingTop: "clamp(52px,11vw,68px)" }}>
          <div
            style={{
              color: "#FFD54F",
              fontSize: "clamp(11px,2.5vw,16px)",
              fontFamily: "'Press Start 2P',monospace",
              marginBottom: 4,
              textAlign: "center",
            }}
          >
            🛒 SHOP
          </div>
          <div
            style={{
              color: "#555",
              fontSize: "9px",
              fontFamily: "'Press Start 2P',monospace",
              marginBottom: 16,
              textAlign: "center",
            }}
          >
            Balance: <span style={{ color: "#FFD54F" }}>{profile?.coins || 0}🪙</span>
          </div>
          <div
            style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 10 }}
          >
            {SHOP_ITEMS.map((item) => {
              const owned = inventory[item.id] || 0;
              const canBuy = (profile?.coins || 0) >= item.cost;
              return (
                <div
                  key={item.id}
                  style={{
                    background: "rgba(10,10,28,0.98)",
                    border: "1px solid rgba(255,255,255,0.06)",
                    borderRadius: 13,
                    padding: "14px 12px",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "24px", marginBottom: 6 }}>{item.emoji}</div>
                  <div
                    style={{
                      color: "#fff",
                      fontSize: "9px",
                      fontFamily: "'Press Start 2P',monospace",
                      marginBottom: 4,
                    }}
                  >
                    {item.name}
                  </div>
                  <div
                    style={{
                      color: "#333",
                      fontSize: "7px",
                      fontFamily: "'Press Start 2P',monospace",
                      marginBottom: 8,
                    }}
                  >
                    {item.desc}
                  </div>
                  <div
                    style={{
                      color: "#4FC3F7",
                      fontSize: "8px",
                      fontFamily: "'Press Start 2P',monospace",
                      marginBottom: 6,
                    }}
                  >
                    Owned: {owned}
                  </div>
                  <button
                    onClick={() => buyItem(item)}
                    disabled={!canBuy}
                    className="btn"
                    style={{
                      width: "100%",
                      background: canBuy ? "rgba(124,77,255,0.15)" : "rgba(255,255,255,0.02)",
                      border: `1px solid ${canBuy ? "rgba(124,77,255,0.4)" : "rgba(255,255,255,0.06)"}`,
                      borderRadius: 8,
                      padding: "7px",
                      color: canBuy ? "#fff" : "#333",
                      cursor: canBuy ? "pointer" : "not-allowed",
                      fontFamily: "'Press Start 2P',monospace",
                      fontSize: "8px",
                    }}
                  >
                    {item.cost}🪙
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          HEAL CENTER
      ══════════════════════════════════════════════════ */}
      {screen === MODES.HEAL && (
        <div
          style={{ width: "100%", maxWidth: 560, textAlign: "center", paddingTop: "clamp(52px,11vw,68px)" }}
        >
          <div
            style={{
              color: "#4FC3F7",
              fontSize: "13px",
              fontFamily: "'Press Start 2P',monospace",
              marginBottom: 4,
            }}
          >
            🏥 POKÉMON CENTER
          </div>
          <div
            style={{
              color: "#1a2a3a",
              fontSize: "8px",
              fontFamily: "'Press Start 2P',monospace",
              marginBottom: 18,
            }}
          >
            — NURSE JOY WELCOMES YOU —
          </div>

          {/* Healing in progress */}
          {healQueue.length > 0 && (
            <div
              style={{
                background: "rgba(4,4,14,0.97)",
                border: "1px solid rgba(79,195,247,0.3)",
                borderRadius: 16,
                padding: 28,
                marginBottom: 16,
                animation: "slideIn 0.3s ease",
              }}
            >
              <div style={{ fontSize: "36px", marginBottom: 10, animation: "pulse 0.7s infinite" }}>⚕️</div>
              <div
                style={{
                  color: "#4FC3F7",
                  fontSize: "12px",
                  fontFamily: "'Press Start 2P',monospace",
                  marginBottom: 14,
                }}
              >
                HEALING…
              </div>
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
                {healQueue.map((m) => (
                  <div key={m.id} style={{ textAlign: "center" }}>
                    <img
                      src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${m.id}.png`}
                      style={{
                        width: 44,
                        imageRendering: "pixelated",
                        filter: "drop-shadow(0 0 12px #4FC3F7) brightness(1.2)",
                        animation: "pulse 0.9s infinite",
                      }}
                    />
                    <div
                      style={{
                        color: "#4FC3F7",
                        fontSize: "8px",
                        fontFamily: "'Press Start 2P',monospace",
                        marginTop: 4,
                        textTransform: "capitalize",
                      }}
                    >
                      {m.name}
                    </div>
                    <div
                      style={{ color: "#2a6a8a", fontSize: "7px", fontFamily: "'Press Start 2P',monospace" }}
                    >
                      restoring…
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Healed success */}
          {healDone && healQueue.length === 0 && (
            <div
              style={{
                background: "rgba(76,175,80,0.08)",
                border: "1px solid rgba(76,175,80,0.3)",
                borderRadius: 16,
                padding: 28,
                marginBottom: 16,
                animation: "slideIn 0.4s ease",
              }}
            >
              <div style={{ fontSize: "36px", marginBottom: 8 }}>💚</div>
              <div
                style={{
                  color: "#4CAF50",
                  fontSize: "12px",
                  fontFamily: "'Press Start 2P',monospace",
                  marginBottom: 4,
                }}
              >
                HEALED!
              </div>
              <div style={{ color: "#2a6a2a", fontSize: "8px", fontFamily: "'Press Start 2P',monospace" }}>
                Come back anytime!
              </div>
            </div>
          )}

          {/* Selection panel — shown when not healing */}
          {healQueue.length === 0 && (
            <div
              style={{
                background: "rgba(4,4,14,0.98)",
                border: "1px solid rgba(79,195,247,0.15)",
                borderRadius: 16,
                padding: "20px 18px",
                marginBottom: 14,
              }}
            >
              {/* Header row */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 14,
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <div style={{ color: "#888", fontSize: "10px", fontFamily: "'Press Start 2P',monospace" }}>
                  SELECT POKÉMON TO HEAL
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    onClick={() => setSelectedToHeal(new Set(faintedTeam.map((m) => m.id)))}
                    className="btn"
                    style={{
                      background: "rgba(79,195,247,0.1)",
                      border: "1px solid rgba(79,195,247,0.3)",
                      borderRadius: 7,
                      padding: "5px 9px",
                      color: "#4FC3F7",
                      cursor: "pointer",
                      fontFamily: "'Press Start 2P',monospace",
                      fontSize: "7px",
                    }}
                  >
                    ALL
                  </button>
                  <button
                    onClick={() => setSelectedToHeal(new Set())}
                    className="btn"
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 7,
                      padding: "5px 9px",
                      color: "#555",
                      cursor: "pointer",
                      fontFamily: "'Press Start 2P',monospace",
                      fontSize: "7px",
                    }}
                  >
                    NONE
                  </button>
                </div>
              </div>

              {/* Pokémon list — fainted team members */}
              {faintedTeam.length === 0 ? (
                <div style={{ padding: "28px 0", textAlign: "center" }}>
                  <div style={{ fontSize: "32px", marginBottom: 10 }}>💚</div>
                  <div
                    style={{
                      color: "#4CAF50",
                      fontSize: "10px",
                      fontFamily: "'Press Start 2P',monospace",
                      marginBottom: 4,
                    }}
                  >
                    All Pokémon are healthy!
                  </div>
                  <div
                    style={{ color: "#1a3a1a", fontSize: "8px", fontFamily: "'Press Start 2P',monospace" }}
                  >
                    No healing needed right now.
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill,minmax(130px,1fr))",
                    gap: 9,
                    marginBottom: 16,
                  }}
                >
                  {faintedTeam.map((m) => {
                    const sel = selectedToHeal.has(m.id);
                    return (
                      <div
                        key={m.id}
                        onClick={() => toggleHealSelect(m.id)}
                        style={{
                          background: sel ? "rgba(79,195,247,0.12)" : "rgba(255,255,255,0.02)",
                          border: sel
                            ? "1.5px solid rgba(79,195,247,0.6)"
                            : "1px solid rgba(255,255,255,0.07)",
                          borderRadius: 12,
                          padding: "12px 8px",
                          cursor: "pointer",
                          textAlign: "center",
                          transition: "all 0.15s",
                          boxShadow: sel ? "0 0 16px rgba(79,195,247,0.2)" : "none",
                          position: "relative",
                        }}
                      >
                        {/* Checkbox */}
                        <div
                          style={{
                            position: "absolute",
                            top: 6,
                            right: 6,
                            width: 16,
                            height: 16,
                            borderRadius: 4,
                            background: sel ? "#4FC3F7" : "rgba(255,255,255,0.06)",
                            border: sel ? "1.5px solid #4FC3F7" : "1px solid rgba(255,255,255,0.15)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "10px",
                            transition: "all 0.12s",
                          }}
                        >
                          {sel ? "✓" : ""}
                        </div>

                        <img
                          src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${m.id}.png`}
                          style={{
                            width: 48,
                            imageRendering: "pixelated",
                            filter: m.fainted
                              ? "grayscale(0.9) brightness(0.55)"
                              : "grayscale(0.4) brightness(0.75)",
                            transition: "filter 0.2s",
                          }}
                        />
                        <div
                          style={{
                            color: sel ? "#4FC3F7" : "#ccc",
                            fontSize: "8px",
                            fontFamily: "'Press Start 2P',monospace",
                            textTransform: "capitalize",
                            marginTop: 5,
                            marginBottom: 3,
                          }}
                        >
                          {m.name}
                        </div>
                        <div
                          style={{
                            color: m.fainted ? "#f44336" : "#FFC107",
                            fontSize: "7px",
                            fontFamily: "'Press Start 2P',monospace",
                            background: m.fainted ? "rgba(244,67,54,0.12)" : "rgba(255,193,7,0.1)",
                            borderRadius: 4,
                            padding: "2px 5px",
                            display: "inline-block",
                            marginBottom: 2,
                          }}
                        >
                          {m.fainted ? "💀 FAINTED" : "❤️ INJURED"}
                        </div>
                        {/* Show remaining HP if not fully fainted */}
                        {!m.fainted && m.hp > 0 && (
                          <div
                            style={{
                              color: "#888",
                              fontSize: "6px",
                              fontFamily: "'Press Start 2P',monospace",
                              marginTop: 2,
                            }}
                          >
                            HP: {m.hp} left
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Heal button */}
              {faintedTeam.length > 0 && (
                <>
                  <div
                    style={{
                      color: "#1a3a4a",
                      fontSize: "8px",
                      fontFamily: "'Press Start 2P',monospace",
                      marginBottom: 10,
                    }}
                  >
                    {selectedToHeal.size > 0
                      ? `${selectedToHeal.size} Pokémon selected`
                      : "Tap Pokémon to select, or HEAL ALL"}
                  </div>
                  <button
                    onClick={() => {
                      // Pass the target list directly — avoids stale closure on selectedToHeal
                      const selected = faintedTeam.filter((m) => selectedToHeal.has(m.id));
                      submitHeal(selected.length > 0 ? selected : faintedTeam);
                    }}
                    className="btn"
                    style={{
                      width: "100%",
                      background: "linear-gradient(135deg,rgba(79,195,247,0.2),rgba(124,77,255,0.14))",
                      border: "1.5px solid rgba(79,195,247,0.5)",
                      borderRadius: 12,
                      padding: "13px",
                      color: "#fff",
                      cursor: "pointer",
                      fontFamily: "'Press Start 2P',monospace",
                      fontSize: "11px",
                      transition: "all 0.15s",
                    }}
                  >
                    ⚕️ {selectedToHeal.size > 0 ? `HEAL ${selectedToHeal.size} POKÉMON` : "HEAL ALL"}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          BATTLE SCREEN
      ══════════════════════════════════════════════════ */}
      {screen === MODES.BATTLE && pMon && eMon && (
        <div style={{ width: "100%", maxWidth: 740, paddingTop: "clamp(52px,11vw,68px)" }}>
          <div
            style={{
              background: "linear-gradient(180deg,#070714,#0a0a1e)",
              border: "1px solid rgba(255,255,255,0.04)",
              borderRadius: 16,
              padding: "18px",
              marginBottom: 12,
              position: "relative",
              overflow: "hidden",
              boxShadow: "0 0 50px rgba(124,77,255,0.07)",
            }}
          >
            {/* Weather + status row */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
                flexWrap: "wrap",
                gap: 6,
              }}
            >
              {weather && weather.id !== "clear" ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    background: "rgba(0,0,0,0.4)",
                    borderRadius: 7,
                    padding: "4px 8px",
                  }}
                >
                  <span style={{ fontSize: "14px" }}>{weather.icon}</span>
                  <span
                    style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "8px", color: "#FFD54F" }}
                  >
                    {weather.name}
                  </span>
                </div>
              ) : (
                <div />
              )}
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <span style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "8px", color: "#555" }}>
                  YOU
                </span>
                <StatusBadge status={pStatus} />
                <span
                  style={{
                    fontFamily: "'Press Start 2P',monospace",
                    fontSize: "8px",
                    color: "#555",
                    marginLeft: 8,
                  }}
                >
                  ENEMY
                </span>
                <StatusBadge status={eStatus} />
              </div>
            </div>
            <div
              className="battle-arena"
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 10,
                marginBottom: 14,
                flexWrap: "wrap",
              }}
            >
              <BattleStatCard
                mon={pMon}
                hp={pHP}
                maxHP={pMaxHP}
                level={pLevel}
                isMega={pMega}
                isGiga={pGiga}
              />
              <BattleStatCard mon={eMon} hp={eHP} maxHP={eMaxHP} level={eMon?._eLvl || 50} />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                padding: "0 20px",
                minHeight: 140,
                position: "relative",
              }}
            >
              <WeatherCanvas weather={weather} />
              <PokemonSprite
                id={pMon.id}
                isPlayer
                shake={shakeP}
                hit={hitP}
                faint={faintP}
                isMega={pMega}
                isGiga={pGiga}
                megaSlug={pMegaSlug}
              />
              <PokemonSprite id={eMon.id} isPlayer={false} shake={shakeE} hit={hitE} faint={faintE} />
              {anim && (
                <AttackAnimation
                  key={anim.key}
                  type={anim.type}
                  fromPlayer={anim.fromPlayer}
                  onDone={() => setAnim(null)}
                  isZMove={anim.isZMove}
                  isMega={anim.isMega || pMega}
                  isGiga={anim.isGiga || pGiga}
                />
              )}
              {showMegaAnim && <MegaEvolutionAnim onDone={onMegaDone} isGiga={false} />}
              {showGigaAnim && <MegaEvolutionAnim onDone={onGigaDone} isGiga={true} />}
            </div>
          </div>

          {/* Weather desc strip */}
          {weather && weather.id !== "clear" && <WeatherBanner weather={weather} />}

          <div
            ref={logRef}
            style={{
              background: "rgba(3,3,10,0.97)",
              border: "1px solid rgba(255,255,255,0.04)",
              borderRadius: 10,
              padding: "10px 14px",
              height: "clamp(70px,12vw,90px)",
              overflowY: "auto",
              marginBottom: 12,
              fontSize: "clamp(10px,2vw,13px)",
              lineHeight: 2.4,
              fontFamily: "'Press Start 2P',monospace",
            }}
          >
            {log.map((l, i) => (
              <div
                key={i}
                style={{
                  color: i === log.length - 1 ? "#eee" : i === log.length - 2 ? "#555" : "#1a1a2e",
                  animation: i === log.length - 1 ? "slideIn 0.25s ease" : "none",
                }}
              >
                {l}
              </div>
            ))}
          </div>

          {/* Special action buttons */}
          <div style={{ display: "flex", gap: 7, marginBottom: 10, flexWrap: "wrap" }}>
            {canMega && (
              <button
                onClick={doMega}
                disabled={busy}
                className="btn"
                style={{
                  flex: 1,
                  background: "rgba(124,77,255,0.15)",
                  border: "1.5px solid rgba(124,77,255,0.5)",
                  borderRadius: 9,
                  padding: "9px 10px",
                  color: "#9C7DFF",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "10px",
                  animation: "megaGlow 2s ease-in-out infinite",
                }}
              >
                💎 MEGA
              </button>
            )}
            {canGiga && (
              <button
                onClick={doGiga}
                disabled={busy}
                className="btn"
                style={{
                  flex: 1,
                  background: "rgba(255,213,79,0.12)",
                  border: "1.5px solid rgba(255,213,79,0.4)",
                  borderRadius: 9,
                  padding: "9px 10px",
                  color: "#FFD54F",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "10px",
                  animation: "gigaGlow 2s ease-in-out infinite",
                }}
              >
                ⭕ G-MAX
              </button>
            )}
            {pGiga && pMon.gigaMove && (
              <button
                onClick={useGigaMove}
                disabled={busy}
                className="btn"
                style={{
                  flex: 1,
                  background: "rgba(255,171,64,0.18)",
                  border: "1.5px solid rgba(255,171,64,0.5)",
                  borderRadius: 9,
                  padding: "9px 10px",
                  color: "#FFAB40",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "9px",
                  animation: "gigaGlow 1.5s ease-in-out infinite",
                }}
              >
                ⭕ {pMon.gigaMove.name.split(" ").slice(0, 2).join(" ")}
              </button>
            )}
            {canUseZ && (
              <button
                onClick={useZMove}
                disabled={busy}
                className="btn"
                style={{
                  flex: 1,
                  background: "rgba(255,107,53,0.12)",
                  border: "1.5px solid rgba(255,107,53,0.4)",
                  borderRadius: 9,
                  padding: "9px 10px",
                  color: "#FF6B35",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "10px",
                  animation: "zPulse 2s ease-in-out infinite",
                }}
              >
                💎 Z-MOVE
              </button>
            )}
          </div>

          {showSwitch ? (
            <div
              style={{
                background: "rgba(4,4,14,0.98)",
                border: "1px solid rgba(79,195,247,0.3)",
                borderRadius: 12,
                padding: "14px",
              }}
            >
              <div
                style={{
                  color: "#4FC3F7",
                  fontSize: "10px",
                  fontFamily: "'Press Start 2P',monospace",
                  marginBottom: 10,
                }}
              >
                🔄 SWITCH POKÉMON
              </div>
              <div
                style={{
                  color: "#444",
                  fontSize: "8px",
                  fontFamily: "'Press Start 2P',monospace",
                  marginBottom: 10,
                }}
              >
                Enemy gets a free attack!
              </div>
              <div
                style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(90px,1fr))", gap: 7 }}
              >
                {allPokemon
                  .filter(
                    (p) =>
                      isUnlocked(p) &&
                      p.id !== pMon?.id &&
                      !faintedTeam.some((f) => f.id === p.id && f.fainted),
                  )
                  .map((p) => (
                    <button
                      key={p.id}
                      onClick={() => switchPokemon(p)}
                      disabled={busy}
                      className="btn"
                      style={{
                        background: "rgba(79,195,247,0.06)",
                        border: "1px solid rgba(79,195,247,0.2)",
                        borderRadius: 10,
                        padding: "8px 4px",
                        cursor: "pointer",
                        textAlign: "center",
                        opacity: busy ? 0.4 : 1,
                      }}
                    >
                      <img
                        src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`}
                        style={{ width: 40, imageRendering: "pixelated" }}
                      />
                      <div
                        style={{
                          color: "#ccc",
                          fontSize: "6px",
                          fontFamily: "'Press Start 2P',monospace",
                          textTransform: "capitalize",
                          marginTop: 2,
                          lineHeight: 1.3,
                        }}
                      >
                        {p.name}
                      </div>
                      <div
                        style={{
                          color: "#FFD54F",
                          fontSize: "6px",
                          fontFamily: "'Press Start 2P',monospace",
                        }}
                      >
                        Lv{teamLevels[p.id] || 5}
                      </div>
                    </button>
                  ))}
              </div>
              <button
                onClick={() => setShowSwitch(false)}
                style={{
                  width: "100%",
                  marginTop: 8,
                  background: "rgba(255,255,255,0.02)",
                  border: "1px solid rgba(255,255,255,0.07)",
                  borderRadius: 8,
                  padding: "8px",
                  color: "#444",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "9px",
                }}
              >
                ← BACK
              </button>
            </div>
          ) : showItems ? (
            <div
              style={{
                background: "rgba(4,4,14,0.98)",
                border: "1px solid rgba(255,255,255,0.06)",
                borderRadius: 12,
                padding: "14px",
              }}
            >
              <div
                style={{
                  color: "#888",
                  fontSize: "10px",
                  fontFamily: "'Press Start 2P',monospace",
                  marginBottom: 10,
                }}
              >
                🎒 ITEMS & POKÉ BALLS
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))",
                  gap: 7,
                }}
              >
                {SHOP_ITEMS.map((it) => {
                  const cnt = bagItems[it.id] || 0;
                  if (cnt <= 0) return null;
                  const isBall = it.isBall;
                  if (isBall && isMpBattle) return null;
                  return (
                    <button
                      key={it.id}
                      onClick={() => (isBall ? throwPokeball(it) : applyBattleItem(it))}
                      disabled={busy || cnt <= 0}
                      className="btn"
                      style={{
                        background: "rgba(255,255,255,0.03)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: 9,
                        padding: "10px",
                        cursor: "pointer",
                        opacity: cnt > 0 ? 1 : 0.3,
                        textAlign: "left",
                      }}
                    >
                      <div style={{ fontSize: "16px", marginBottom: 3 }}>{it.emoji}</div>
                      <div
                        style={{
                          color: "#fff",
                          fontSize: "9px",
                          fontFamily: "'Press Start 2P',monospace",
                          marginBottom: 2,
                        }}
                      >
                        {it.name}
                      </div>
                      <div
                        style={{ color: "#444", fontSize: "7px", fontFamily: "'Press Start 2P',monospace" }}
                      >
                        {it.desc}
                      </div>
                      <div
                        style={{
                          color: "#4FC3F7",
                          fontSize: "9px",
                          fontFamily: "'Press Start 2P',monospace",
                          marginTop: 3,
                        }}
                      >
                        ×{cnt}
                      </div>
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setShowItems(false)}
                style={{
                  width: "100%",
                  marginTop: 8,
                  background: "rgba(255,255,255,0.02)",
                  border: "1px solid rgba(255,255,255,0.07)",
                  borderRadius: 8,
                  padding: "8px",
                  color: "#444",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "9px",
                }}
              >
                ← BACK
              </button>
            </div>
          ) : (
            <div>
              <div
                className="move-grid"
                style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9, marginBottom: 9 }}
              >
                {pMon.moves.map((m) => {
                  const mc = TC[m.type] || "#888";
                  const actualPower = pGiga
                    ? Math.round(m.power * 1.5)
                    : pMega
                      ? Math.round(m.power * 1.2)
                      : m.power;
                  const isHovered = hoverMove === m.name;
                  return (
                    <button
                      key={m.name}
                      className="btn"
                      onClick={() => handleMove(m)}
                      disabled={busy}
                      onMouseEnter={() => setHoverMove(m.name)}
                      onMouseLeave={() => setHoverMove(null)}
                      style={{
                        background: `linear-gradient(135deg,${mc}22,${mc}0a)`,
                        border: `1px solid ${isHovered ? mc + "88" : mc + "44"}`,
                        borderRadius: 11,
                        padding: "13px 14px",
                        cursor: busy ? "not-allowed" : "pointer",
                        transition: "all 0.14s",
                        textAlign: "left",
                        opacity: busy ? 0.45 : 1,
                        position: "relative",
                      }}
                    >
                      {isHovered && eMon && <MatchupPreview move={m} enemyTypes={eMon.types} />}
                      <div
                        style={{
                          color: "#fff",
                          fontSize: "clamp(11px,2vw,15px)",
                          marginBottom: 8,
                          fontFamily: "'Press Start 2P',monospace",
                          lineHeight: 1.5,
                        }}
                      >
                        {m.name}
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <Badge type={m.type} small />
                        <span
                          style={{ color: "#333", fontSize: "9px", fontFamily: "'Press Start 2P',monospace" }}
                        >
                          PWR {actualPower}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => {
                    setShowItems(true);
                    setShowSwitch(false);
                  }}
                  disabled={busy}
                  className="btn"
                  style={{
                    flex: 1,
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 10,
                    padding: "10px",
                    color: "#777",
                    cursor: "pointer",
                    fontFamily: "'Press Start 2P',monospace",
                    fontSize: "10px",
                  }}
                >
                  🎒 ITEMS
                </button>
                {!isMpBattle &&
                  allPokemon.filter(
                    (p) =>
                      isUnlocked(p) &&
                      p.id !== pMon?.id &&
                      !faintedTeam.some((f) => f.id === p.id && f.fainted),
                  ).length > 0 && (
                    <button
                      onClick={() => {
                        setShowSwitch(true);
                        setShowItems(false);
                      }}
                      disabled={busy}
                      className="btn"
                      style={{
                        flex: 1,
                        background: "rgba(79,195,247,0.06)",
                        border: "1px solid rgba(79,195,247,0.25)",
                        borderRadius: 10,
                        padding: "10px",
                        color: "#4FC3F7",
                        cursor: "pointer",
                        fontFamily: "'Press Start 2P',monospace",
                        fontSize: "10px",
                      }}
                    >
                      🔄 SWITCH
                    </button>
                  )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          WAIT FOR MULTIPLAYER OPPONENT
      ══════════════════════════════════════════════════ */}
      {screen === MODES.WAIT && (
        <div style={{ width: "100%", maxWidth: 460, textAlign: "center" }}>
          <div
            style={{
              color: "#666",
              fontSize: "11px",
              fontFamily: "'Press Start 2P',monospace",
              marginBottom: 18,
              animation: "pulse 1.5s infinite",
            }}
          >
            ⏳ WAITING FOR OPPONENT…
          </div>
          <div
            style={{
              background: "rgba(10,10,28,0.98)",
              border: "1px solid rgba(124,77,255,0.2)",
              borderRadius: 14,
              padding: 24,
              marginBottom: 14,
            }}
          >
            <div
              style={{
                color: "#333",
                fontSize: "9px",
                fontFamily: "'Press Start 2P',monospace",
                marginBottom: 8,
              }}
            >
              YOUR ROOM CODE
            </div>
            <div
              style={{
                color: "#7C4DFF",
                fontSize: "28px",
                letterSpacing: 10,
                fontFamily: "'Press Start 2P',monospace",
                marginBottom: 8,
              }}
            >
              {roomId}
            </div>
            <div
              style={{
                color: "#1a1a2a",
                fontSize: "8px",
                fontFamily: "'Press Start 2P',monospace",
                marginBottom: 16,
              }}
            >
              Share this code with your opponent
            </div>
            <button
              onClick={copyInvite}
              className="btn"
              style={{
                width: "100%",
                background: copySuccess ? "rgba(76,175,80,0.2)" : "rgba(124,77,255,0.15)",
                border: `1px solid ${copySuccess ? "rgba(76,175,80,0.5)" : "rgba(124,77,255,0.35)"}`,
                borderRadius: 10,
                padding: "11px",
                color: copySuccess ? "#4CAF50" : "#9C7DFF",
                cursor: "pointer",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "10px",
                transition: "all 0.2s",
              }}
            >
              {copySuccess ? "✅ COPIED!" : "📋 COPY INVITE LINK"}
            </button>
          </div>
          <div
            ref={logRef}
            style={{
              background: "rgba(3,3,10,0.97)",
              border: "1px solid rgba(255,255,255,0.04)",
              borderRadius: 10,
              padding: "10px 14px",
              height: 80,
              overflowY: "auto",
              fontSize: "9px",
              lineHeight: 2,
              fontFamily: "'Press Start 2P',monospace",
            }}
          >
            {mpLog.map((l, i) => (
              <div key={i} style={{ color: "#555" }}>
                {l}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          MULTIPLAYER BATTLE
      ══════════════════════════════════════════════════ */}
      {screen === MODES.MP && pMon && oppMon && (
        <div style={{ width: "100%", maxWidth: 740 }}>
          <div
            style={{
              background: "rgba(7,7,20,0.98)",
              border: "1px solid rgba(255,255,255,0.04)",
              borderRadius: 16,
              padding: "18px",
              marginBottom: 12,
              position: "relative",
            }}
          >
            <div
              className="battle-arena"
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 10,
                marginBottom: 14,
                flexWrap: "wrap",
              }}
            >
              <BattleStatCard mon={pMon} hp={pHP} maxHP={pMon.hp * 2} level={pLevel} />
              <BattleStatCard mon={oppMon} hp={oppHP} maxHP={oppMon.hp * 2} level={50} />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                padding: "0 20px",
                minHeight: 140,
                position: "relative",
              }}
            >
              <PokemonSprite id={pMon.id} isPlayer shake={shakeP} hit={hitP} faint={false} />
              <PokemonSprite id={oppMon.id} isPlayer={false} shake={shakeE} hit={hitE} faint={false} />
              {anim && (
                <AttackAnimation
                  key={anim.key}
                  type={anim.type}
                  fromPlayer={anim.fromPlayer}
                  onDone={() => setAnim(null)}
                />
              )}
            </div>
          </div>
          <div
            style={{
              textAlign: "center",
              marginBottom: 10,
              fontSize: "12px",
              fontFamily: "'Press Start 2P',monospace",
              color: myTurn ? "#FFD54F" : "#222",
              animation: myTurn ? "pulse 1s infinite" : "none",
            }}
          >
            {myTurn ? "⚡ YOUR TURN" : "⏳ Waiting for opponent…"}
          </div>
          <div
            ref={logRef}
            style={{
              background: "rgba(3,3,10,0.97)",
              border: "1px solid rgba(255,255,255,0.04)",
              borderRadius: 10,
              padding: "10px 14px",
              height: 70,
              overflowY: "auto",
              marginBottom: 12,
              fontSize: "9px",
              lineHeight: 2,
              fontFamily: "'Press Start 2P',monospace",
            }}
          >
            {mpLog.map((l, i) => (
              <div key={i} style={{ color: i === mpLog.length - 1 ? "#eee" : "#333" }}>
                {l}
              </div>
            ))}
          </div>
          {/* NO pokeball in multiplayer */}
          <div className="move-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
            {pMon.moves.map((m) => {
              const mc = TC[m.type] || "#888";
              return (
                <button
                  key={m.name}
                  className="btn"
                  onClick={() => sendMove(m)}
                  disabled={!myTurn}
                  style={{
                    background: `linear-gradient(135deg,${mc}22,${mc}0a)`,
                    border: `1px solid ${mc}44`,
                    borderRadius: 11,
                    padding: "13px 14px",
                    cursor: !myTurn ? "not-allowed" : "pointer",
                    opacity: !myTurn ? 0.35 : 1,
                    textAlign: "left",
                  }}
                >
                  <div
                    style={{
                      color: "#fff",
                      fontSize: "11px",
                      marginBottom: 5,
                      fontFamily: "'Press Start 2P',monospace",
                    }}
                  >
                    {m.name}
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Badge type={m.type} small />
                    <span style={{ color: "#333", fontSize: "9px" }}>PWR {m.power}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          GAME OVER
      ══════════════════════════════════════════════════ */}
      {screen === MODES.OVER && (
        <div
          style={{
            textAlign: "center",
            animation: "slideIn 0.5s ease",
            maxWidth: 500,
            width: "100%",
            padding: "0 8px",
          }}
        >
          {winner === "player" ? (
            <>
              <div
                style={{
                  fontSize: "clamp(18px,4vw,28px)",
                  color: "#FFD54F",
                  marginBottom: 6,
                  animation: "glow 1.5s ease-in-out infinite",
                  fontFamily: "'Press Start 2P',monospace",
                  letterSpacing: 2,
                }}
              >
                🏆 VICTORY!
              </div>
              <div
                style={{
                  fontSize: "12px",
                  color: "#555",
                  fontFamily: "'Press Start 2P',monospace",
                  marginBottom: 4,
                }}
              >
                ★ ★ ★ ★ ★
              </div>
            </>
          ) : (
            <div
              style={{
                fontSize: "20px",
                color: "#f44336",
                marginBottom: 6,
                fontFamily: "'Press Start 2P',monospace",
                letterSpacing: 2,
              }}
            >
              💀 DEFEATED!
            </div>
          )}
          <div
            style={{
              color: "#333",
              fontSize: "10px",
              fontFamily: "'Press Start 2P',monospace",
              marginBottom: 6,
            }}
          >
            {winner === "player"
              ? `${pMon?.name.toUpperCase()} stood victorious!`
              : `${(eMon || oppMon)?.name.toUpperCase()} won this time…`}
          </div>
          {winner === "enemy" && (
            <div
              style={{
                color: "#f44336",
                fontSize: "9px",
                fontFamily: "'Press Start 2P',monospace",
                marginBottom: 8,
              }}
            >
              Visit Pokémon Center to heal! 🏥
            </div>
          )}
          <div
            style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginBottom: 12 }}
          >
            <button
              onClick={() => setScreen(MODES.SELECT)}
              className="btn"
              style={{
                background: "rgba(124,77,255,0.1)",
                border: "1px solid rgba(124,77,255,0.25)",
                borderRadius: 10,
                padding: "11px 16px",
                color: "#fff",
                cursor: "pointer",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "10px",
              }}
            >
              ← CHOOSE
            </button>
            {pMon && winner === "player" && (
              <button
                onClick={() => startBattle(pMon)}
                disabled={faintedTeam.some((f) => f.id === pMon?.id)}
                className="btn"
                style={{
                  background: "rgba(255,107,53,0.1)",
                  border: "1px solid rgba(255,107,53,0.25)",
                  borderRadius: 10,
                  padding: "11px 16px",
                  color: "#fff",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "10px",
                }}
              >
                ⚡ REMATCH
              </button>
            )}
            <button
              onClick={() => setShowBoard(true)}
              className="btn"
              style={{
                background: "rgba(255,213,79,0.07)",
                border: "1px solid rgba(255,213,79,0.2)",
                borderRadius: 10,
                padding: "11px 16px",
                color: "#FFD54F",
                cursor: "pointer",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "10px",
              }}
            >
              🏆 HALL
            </button>
            <button
              onClick={() => setScreen(MODES.HOME)}
              className="btn"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 10,
                padding: "11px 16px",
                color: "#888",
                cursor: "pointer",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "10px",
              }}
            >
              🏠 HOME
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          MULTIPLAYER — COMING SOON FULL PAGE
      ══════════════════════════════════════════════════ */}
      {screen === MODES.MP_SOON && <MultiplayerComingSoonPage onBack={() => setScreen(MODES.HOME)} />}

      {/* ══════════════════════════════════════════════════
          STORY MODE
      ══════════════════════════════════════════════════ */}
      {screen === MODES.STORY && (
        <StoryScreen
          profile={profile}
          storyProgress={storyProgress}
          allPokemon={allPokemon}
          onStartGym={(gym) => {
            if (!pMon) {
              alert("Go to TEAM and pick a Pokémon first!");
              return;
            }
            startStoryBattle(gym, allPokemon);
          }}
          onBack={() => setScreen(MODES.HOME)}
        />
      )}

      {/* ══════════════════════════════════════════════════
          BATTLE HISTORY
      ══════════════════════════════════════════════════ */}
      {screen === MODES.HISTORY && (
        <HistoryScreen history={battleHistory} onBack={() => setScreen(MODES.HOME)} />
      )}

      {/* ══════════════════════════════════════════════════
          PROFILE
      ══════════════════════════════════════════════════ */}
      {screen === MODES.PROFILE && (
        <ProfileScreen
          profile={profile}
          onBack={() => setScreen(MODES.HOME)}
          onSave={(updated, navigateHome = true) => {
            setProfile(updated);
            // updateProfile must use old name lookup if name changed
            const profiles = JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");
            // Remove ALL entries matching either old or new name, then push fresh
            const filtered = profiles.filter((p) => p.name !== updated.name && p.name !== profile.name);
            localStorage.setItem("pkmn_profiles", JSON.stringify([...filtered, updated]));
            // Update active session
            localStorage.setItem(
              "pkmn_active_session",
              JSON.stringify({ name: updated.name, ts: Date.now() }),
            );
            if (navigateHome) setScreen(MODES.HOME);
          }}
        />
      )}

      {/* ══════════════════════════════════════════════════
          TRADE CENTER (modal overlay)
      ══════════════════════════════════════════════════ */}
      {showTrade && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.92)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 400,
            padding: 16,
          }}
          onClick={() => setShowTrade(false)}
        >
          <div
            style={{
              background: "#07070f",
              border: "1px solid rgba(102,187,106,0.3)",
              borderRadius: 18,
              padding: "24px 20px",
              maxWidth: 740,
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <TradeScreen
              allPokemon={allPokemon}
              unlockedIds={unlockedIds}
              starterPokemon={starterPokemon}
              profile={profile}
              onTrade={handleTrade}
            />
            <button
              onClick={() => setShowTrade(false)}
              style={{
                width: "100%",
                marginTop: 14,
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 8,
                padding: "10px",
                color: "#555",
                cursor: "pointer",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "9px",
              }}
            >
              ✕ CLOSE
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          EVOLUTION ANIMATION
      ══════════════════════════════════════════════════ */}
      {pendingEvo && showEvoAnim && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.85)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 500,
          }}
        >
          <div style={{ position: "relative", width: 320, height: 220, textAlign: "center" }}>
            <EvolutionAnim
              oldMon={pendingEvo.oldMon}
              newId={pendingEvo.newId}
              onDone={() => {
                setShowEvoAnim(false);
                // Swap pokemon in allPokemon lookup
                const newMon = allPokemon.find((p) => p.id === pendingEvo.newId);
                if (newMon) {
                  // Unlock the evolved form
                  const nu = new Set([...unlockedIds, pendingEvo.newId]);
                  setUnlockedIds(nu);
                  localStorage.setItem(`pkmn_unlocked_${profile?.name}`, JSON.stringify([...nu]));
                  pushLog(
                    `🎉 ${pendingEvo.oldMon.name.toUpperCase()} evolved into ${newMon.name.toUpperCase()}!`,
                  );
                }
                setPendingEvo(null);
              }}
            />
            <div style={{ position: "absolute", bottom: 10, left: 0, right: 0 }}>
              <div
                style={{
                  color: "#FFD54F",
                  fontSize: "11px",
                  fontFamily: "'Press Start 2P',monospace",
                  animation: "pulse 0.8s infinite",
                }}
              >
                {pendingEvo.oldMon.name.toUpperCase()} → ?
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
