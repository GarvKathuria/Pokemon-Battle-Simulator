import { GOOGLE_CLIENT_ID, HAS_GOOGLE } from "../config";
import { useEffect, useState } from "react";
import { AvatarPreview } from "../components/Avatar";
import { supaGuest, supaLogin, supaRegister } from "../services/supabase";

// ══════════════════════════════════════════════════════════════════════
//  AUTH / LOGIN SCREEN — email+password, no external OAuth needed
// ══════════════════════════════════════════════════════════════════════
export function CharacterScreen({ onDone, onBack }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [pendingProfile, setPendingProfile] = useState(null);
  const [builderMode, setBuilderMode] = useState(false);
  const [emojiAvatar, setEmojiAvatar] = useState("🔴");
  const [hair, setHair] = useState("short-dark");
  const [face, setFace] = useState("round");
  const [skin, setSkin] = useState("#FDDBB4");
  const [hairColor, setHairColor] = useState("#1a0a00");
  const [eyes, setEyes] = useState("👀");

  const EMOJIS = [
    "🔴",
    "🔵",
    "🟡",
    "🟢",
    "🟣",
    "🟠",
    "⚫",
    "⚪",
    "🌟",
    "🔥",
    "💧",
    "⚡",
    "🌿",
    "❄️",
    "👾",
    "🎮",
    "🦊",
    "🐉",
    "🦁",
    "🐺",
    "🦅",
    "🌙",
    "☀️",
    "🎯",
    "💀",
    "👑",
    "🎃",
    "🤖",
    "🦋",
    "🐬",
  ];
  const RESERVED = ["ash", "misty", "brock", "gary", "red", "blue", "trainer", "admin", "god", "test"];
  const HAIR_OPTS = [
    "short-dark",
    "long-dark",
    "short-blonde",
    "long-blonde",
    "short-red",
    "curly-brown",
    "afro-black",
    "braids-brown",
    "spiky-blue",
  ];
  const HAIR_COLS = [
    "#1a0a00",
    "#3b1f00",
    "#8B4513",
    "#D4A017",
    "#C0392B",
    "#F0F0F0",
    "#2C3E50",
    "#9B59B6",
    "#1ABC9C",
  ];
  const SKIN_OPTS = ["#FDDBB4", "#EDB98A", "#D08B5B", "#AE5D29", "#694C3B", "#F2DCC9", "#FDEDCA", "#C68642"];
  const EYE_OPTS = ["👀", "🔵", "🟤", "🟢", "⚫", "🔴", "💜", "🌟"];

  function getDB() {
    try {
      return JSON.parse(localStorage.getItem("pkmn_auth_db") || "{}");
    } catch {
      return {};
    }
  }
  function saveDB(db) {
    localStorage.setItem("pkmn_auth_db", JSON.stringify(db));
  }
  function hash(p) {
    let h = 0;
    for (let i = 0; i < p.length; i++) {
      h = (h << 5) - h + p.charCodeAt(i);
      h |= 0;
    }
    return String(h);
  }

  // Login screen music
  useEffect(() => {
    let ctx, master, tid;
    function start() {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value = 0.3;
        master.connect(ctx.destination);
        function note(f, t, dur, wave = "triangle", v = 0.15) {
          const o = ctx.createOscillator(),
            g = ctx.createGain();
          o.type = wave;
          o.frequency.value = f;
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(v, t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, t + dur);
          o.connect(g);
          g.connect(master);
          try {
            o.start(t);
            o.stop(t + dur + 0.05);
          } catch {}
        }
        function loop() {
          const now = ctx.currentTime,
            b = 60 / 95;
          const mel = [
            523, 2, 440, 1, 494, 1, 523, 2, 587, 2, 523, 2, 440, 4, 392, 2, 440, 1, 494, 1, 440, 2, 392, 2,
            349, 4,
          ];
          let t = now;
          for (let i = 0; i < mel.length; i += 2) {
            if (mel[i]) note(mel[i], t, b * mel[i + 1] * 0.85, "triangle", 0.14);
            t += b * mel[i + 1];
          }
          [130, 110, 123, 110].forEach((f, i) => note(f, now + i * b * 4, b * 3.5, "sine", 0.09));
          const dur = mel.reduce((s, v, i) => (i % 2 === 1 ? s + v : s), 0) * b * 1000;
          tid = setTimeout(loop, dur - 200);
        }
        loop();
      } catch {}
    }
    function onInteract() {
      start();
      document.removeEventListener("click", onInteract);
      document.removeEventListener("keydown", onInteract);
    }
    document.addEventListener("click", onInteract);
    document.addEventListener("keydown", onInteract);
    return () => {
      document.removeEventListener("click", onInteract);
      document.removeEventListener("keydown", onInteract);
      if (tid) clearTimeout(tid);
      if (ctx)
        try {
          ctx.close();
        } catch {}
    };
  }, []);

  // Google Sign-In
  useEffect(() => {
    if (mode === "avatar") return;
    function initGoogle() {
      if (!HAS_GOOGLE || !window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredential,
        auto_select: false,
      });
      const btn = document.getElementById("google-signin-btn");
      if (btn) {
        btn.innerHTML = "";
        window.google.accounts.id.renderButton(btn, {
          theme: "filled_black",
          size: "large",
          width: Math.min(btn.offsetWidth || 400, 400),
          text: mode === "register" ? "signup_with" : "signin_with",
          shape: "rectangular",
        });
      }
    }
    if (window.google?.accounts?.id) {
      initGoogle();
      return;
    }
    const t = setInterval(() => {
      if (window.google?.accounts?.id) {
        initGoogle();
        clearInterval(t);
      }
    }, 300);
    return () => clearInterval(t);
  }, [mode]);

  function handleGoogleCredential(resp) {
    if (!resp?.credential) {
      setError("Google sign-in failed. Try again.");
      return;
    }
    try {
      const payload = JSON.parse(atob(resp.credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      const { email: gEmail, name: gName, sub: googleSub } = payload;
      const db = getDB();
      const existing = db[gEmail] || Object.values(db).find((u) => u.googleId === googleSub);
      if (existing) {
        const profiles = JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");
        const prof = profiles.find((p) => p.name === existing.username);
        // Track returning Google login to Supabase
        supaLogin(existing.username, gEmail);
        if (prof) {
          onDone(prof);
          return;
        }
        const np = {
          name: existing.username,
          avatar: existing.avatar || "🌟",
          avatarData: existing.avatarData,
          coins: 500,
          wins: 0,
          losses: 0,
          createdAt: Date.now(),
        };
        localStorage.setItem("pkmn_profiles", JSON.stringify([...profiles, np]));
        onDone(np);
        return;
      }
      const suggested =
        (gName || gEmail.split("@")[0]).replace(/[^a-zA-Z0-9]/g, "").slice(0, 12) || "Trainer";
      setUsername(suggested);
      setPendingProfile({ email: gEmail, googleId: googleSub, isGoogle: true });
      setMode("avatar");
    } catch (e) {
      setError("Google sign-in failed. Please use email/password.");
    }
  }

  function handleLogin() {
    const key = email.trim().toLowerCase();
    if (!key || !password) {
      setError("Fill in all fields");
      return;
    }
    setLoading(true);
    setError("");
    setTimeout(() => {
      const db = getDB();
      const user = db[key] || Object.values(db).find((u) => u.username.toLowerCase() === key);
      if (!user) {
        setError("No account found. Please register!");
        setLoading(false);
        return;
      }
      if (user.password !== hash(password)) {
        setError("Wrong password. Try again!");
        setLoading(false);
        return;
      }
      // Check if profile already exists on this device
      const profiles = JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");
      const prof = profiles.find((p) => p.name === user.username);
      if (prof) {
        // Returning user on this device — go straight in, no need to re-pick avatar
        setLoading(false);
        supaLogin(user.username, user.email || "");
        onDone(prof);
        return;
      }
      // First login on this device — send to avatar screen so they can customise their look
      setLoading(false);
      setUsername(user.username);
      setPendingProfile({
        email: user.email || key,
        username: user.username,
        password: user.password,
        isGoogle: false,
        isReturning: true,
      });
      setMode("avatar");
    }, 500);
  }

  function handleRegister() {
    const e = email.trim().toLowerCase(),
      u = username.trim(),
      p = password;
    if (!e || !u || !p) {
      setError("Fill in all fields");
      return;
    }
    if (u.length < 2 || u.length > 16) {
      setError("Username: 2-16 characters");
      return;
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(u)) {
      setError("Username: letters, numbers, _ - only");
      return;
    }
    if (p.length < 6) {
      setError("Password needs 6+ characters");
      return;
    }
    if (!e.includes("@") || !e.includes(".")) {
      setError("Enter a valid email");
      return;
    }
    if (RESERVED.includes(u.toLowerCase())) {
      setError(`"${u}" is reserved`);
      return;
    }
    const db = getDB();
    if (db[e]) {
      setError("Email already registered!");
      return;
    }
    if (Object.values(db).find((x) => x.username.toLowerCase() === u.toLowerCase())) {
      setError(`Username "${u}" is taken`);
      return;
    }
    setError("");
    setPendingProfile({ email: e, username: u, password: hash(p), isGoogle: false });
    setMode("avatar");
  }

  function finishCreate() {
    const avatarData = builderMode
      ? { type: "built", hair, face, skin, hairColor, eyes }
      : { type: "emoji", emoji: emojiAvatar };
    const av = builderMode ? "[built]" : emojiAvatar;
    const db = getDB();
    const uname = pendingProfile?.username || username.trim() || "Trainer";
    // Save avatar back to auth db
    db[pendingProfile.email] = {
      ...(db[pendingProfile.email] || {}),
      username: uname,
      email: pendingProfile.email,
      password: pendingProfile.password || null,
      googleId: pendingProfile.googleId || null,
      avatar: av,
      avatarData,
    };
    saveDB(db);

    // For returning login users: restore existing profile stats if any
    const all = JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");
    const existingProf = all.find((p) => p.name === uname);
    const profile = {
      name: uname,
      avatar: av,
      avatarData,
      coins: existingProf?.coins ?? 500,
      wins: existingProf?.wins ?? 0,
      losses: existingProf?.losses ?? 0,
      createdAt: existingProf?.createdAt ?? Date.now(),
    };

    // Update or add the profile
    const updated = existingProf ? all.map((p) => (p.name === uname ? profile : p)) : [...all, profile];
    localStorage.setItem("pkmn_profiles", JSON.stringify(updated));

    // Track to Supabase
    if (pendingProfile.isReturning) {
      supaLogin(uname, pendingProfile.email || "");
    } else if (pendingProfile.isGoogle) {
      supaLogin(uname, pendingProfile.email || "");
    } else {
      supaRegister(uname, pendingProfile.email || "", pendingProfile.password || "", av);
    }
    onDone(profile);
  }

  const existing = JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");

  // ── AVATAR SCREEN ───────────────────────────────────────
  if (mode === "avatar") {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "linear-gradient(160deg,#05050d,#0a0520,#05050d)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "clamp(16px,4vw,28px)",
        }}
      >
        <div style={{ width: "100%", maxWidth: 560 }}>
          <div style={{ textAlign: "center", marginBottom: "clamp(20px,4vw,32px)" }}>
            <div style={{ fontSize: "clamp(28px,7vw,48px)", marginBottom: 8 }}>⚡</div>
            <div
              style={{
                fontSize: "clamp(14px,3.5vw,22px)",
                fontFamily: "'Press Start 2P',monospace",
                background: "linear-gradient(135deg,#FF6B35,#FFD54F,#4FC3F7,#7C4DFF)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                marginBottom: 8,
              }}
            >
              {pendingProfile?.isReturning ? "WELCOME BACK!" : "PICK YOUR LOOK"}
            </div>
            <div
              style={{
                fontSize: "clamp(9px,1.8vw,12px)",
                color: "#555",
                fontFamily: "'Press Start 2P',monospace",
              }}
            >
              {pendingProfile?.isReturning
                ? `Set your avatar, ${pendingProfile?.username || username}!`
                : `Welcome, ${pendingProfile?.username || username}!`}
            </div>
          </div>
          <div
            style={{
              background: "rgba(8,8,24,0.97)",
              border: "1px solid rgba(124,77,255,0.3)",
              borderRadius: 24,
              padding: "clamp(20px,5vw,36px)",
              boxShadow: "0 0 80px rgba(124,77,255,0.1)",
            }}
          >
            <div
              style={{
                display: "flex",
                gap: 8,
                marginBottom: "clamp(16px,3.5vw,24px)",
                background: "rgba(0,0,0,0.3)",
                borderRadius: 12,
                padding: 4,
              }}
            >
              {[
                ["🎭 EMOJI", false],
                ["✏️ BUILD", true],
              ].map(([lbl, bm]) => (
                <button
                  key={lbl}
                  onClick={() => setBuilderMode(bm)}
                  style={{
                    flex: 1,
                    padding: "clamp(10px,2vw,13px)",
                    background: builderMode === bm ? "rgba(124,77,255,0.4)" : "transparent",
                    border: `1.5px solid ${builderMode === bm ? "rgba(124,77,255,0.7)" : "transparent"}`,
                    borderRadius: 10,
                    color: builderMode === bm ? "#fff" : "#555",
                    cursor: "pointer",
                    fontFamily: "'Press Start 2P',monospace",
                    fontSize: "clamp(8px,1.6vw,11px)",
                    transition: "all 0.18s",
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>
            {!builderMode && (
              <div>
                <div
                  style={{
                    color: "#555",
                    fontSize: "clamp(8px,1.5vw,10px)",
                    fontFamily: "'Press Start 2P',monospace",
                    marginBottom: 12,
                    textAlign: "center",
                  }}
                >
                  SELECT YOUR AVATAR
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(6,1fr)",
                    gap: "clamp(6px,1.5vw,10px)",
                    marginBottom: 20,
                  }}
                >
                  {EMOJIS.map((a) => (
                    <button
                      key={a}
                      onClick={() => setEmojiAvatar(a)}
                      style={{
                        aspectRatio: "1",
                        background: emojiAvatar === a ? "rgba(124,77,255,0.3)" : "rgba(255,255,255,0.04)",
                        border: `2px solid ${emojiAvatar === a ? "rgba(124,77,255,0.8)" : "rgba(255,255,255,0.08)"}`,
                        borderRadius: 12,
                        cursor: "pointer",
                        fontSize: "clamp(20px,4vw,28px)",
                        transform: emojiAvatar === a ? "scale(1.15)" : "scale(1)",
                        transition: "all 0.15s",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: emojiAvatar === a ? "0 0 16px rgba(124,77,255,0.4)" : "none",
                      }}
                    >
                      {a}
                    </button>
                  ))}
                </div>
                <div style={{ textAlign: "center", marginBottom: 20 }}>
                  <div
                    style={{
                      display: "inline-flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 8,
                      background: "rgba(124,77,255,0.08)",
                      border: "1px solid rgba(124,77,255,0.2)",
                      borderRadius: 16,
                      padding: "16px 28px",
                    }}
                  >
                    <div style={{ fontSize: "clamp(40px,8vw,60px)" }}>{emojiAvatar}</div>
                    <div
                      style={{
                        color: "#ccc",
                        fontSize: "clamp(9px,1.8vw,12px)",
                        fontFamily: "'Press Start 2P',monospace",
                      }}
                    >
                      {pendingProfile?.username || username || "Trainer"}
                    </div>
                  </div>
                </div>
              </div>
            )}
            {builderMode && (
              <div>
                <div
                  style={{ display: "flex", justifyContent: "center", marginBottom: "clamp(16px,3vw,24px)" }}
                >
                  <div
                    style={{
                      background: "rgba(124,77,255,0.08)",
                      border: "1px solid rgba(124,77,255,0.2)",
                      borderRadius: 20,
                      padding: "clamp(16px,3vw,24px)",
                      display: "inline-flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <AvatarPreview
                      hair={hair}
                      face={face}
                      skin={skin}
                      hairColor={hairColor}
                      eyes={eyes}
                      size={100}
                    />
                    <div
                      style={{
                        color: "#ccc",
                        fontSize: "clamp(9px,1.8vw,12px)",
                        fontFamily: "'Press Start 2P',monospace",
                      }}
                    >
                      {pendingProfile?.username || username || "Trainer"}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "clamp(12px,2.5vw,18px)" }}>
                  <div>
                    <div
                      style={{
                        color: "#666",
                        fontSize: "clamp(8px,1.5vw,10px)",
                        fontFamily: "'Press Start 2P',monospace",
                        marginBottom: 8,
                      }}
                    >
                      FACE SHAPE
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {["round", "oval", "square", "heart"].map((o) => (
                        <button
                          key={o}
                          onClick={() => setFace(o)}
                          style={{
                            padding: "clamp(7px,1.5vw,10px) clamp(10px,2vw,14px)",
                            background: face === o ? "rgba(124,77,255,0.35)" : "rgba(255,255,255,0.04)",
                            border: `1.5px solid ${face === o ? "rgba(124,77,255,0.7)" : "rgba(255,255,255,0.1)"}`,
                            borderRadius: 9,
                            color: face === o ? "#fff" : "#777",
                            cursor: "pointer",
                            fontFamily: "'Press Start 2P',monospace",
                            fontSize: "clamp(8px,1.5vw,10px)",
                            textTransform: "capitalize",
                          }}
                        >
                          {o}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div
                      style={{
                        color: "#666",
                        fontSize: "clamp(8px,1.5vw,10px)",
                        fontFamily: "'Press Start 2P',monospace",
                        marginBottom: 8,
                      }}
                    >
                      HAIR STYLE
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {HAIR_OPTS.map((h) => (
                        <button
                          key={h}
                          onClick={() => setHair(h)}
                          style={{
                            padding: "clamp(6px,1.2vw,8px) clamp(8px,1.5vw,12px)",
                            background: hair === h ? "rgba(124,77,255,0.35)" : "rgba(255,255,255,0.04)",
                            border: `1.5px solid ${hair === h ? "rgba(124,77,255,0.7)" : "rgba(255,255,255,0.1)"}`,
                            borderRadius: 8,
                            color: hair === h ? "#fff" : "#777",
                            cursor: "pointer",
                            fontFamily: "'Press Start 2P',monospace",
                            fontSize: "clamp(7px,1.3vw,9px)",
                          }}
                        >
                          {h.replace(/-/g, " ")}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div
                      style={{
                        color: "#666",
                        fontSize: "clamp(8px,1.5vw,10px)",
                        fontFamily: "'Press Start 2P',monospace",
                        marginBottom: 8,
                      }}
                    >
                      HAIR COLOR
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {HAIR_COLS.map((col) => (
                        <button
                          key={col}
                          onClick={() => setHairColor(col)}
                          style={{
                            width: "clamp(28px,4vw,36px)",
                            height: "clamp(28px,4vw,36px)",
                            background: col,
                            border: `2.5px solid ${hairColor === col ? "#fff" : "rgba(255,255,255,0.12)"}`,
                            borderRadius: "50%",
                            cursor: "pointer",
                            transform: hairColor === col ? "scale(1.3)" : "scale(1)",
                            transition: "transform 0.15s",
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div
                      style={{
                        color: "#666",
                        fontSize: "clamp(8px,1.5vw,10px)",
                        fontFamily: "'Press Start 2P',monospace",
                        marginBottom: 8,
                      }}
                    >
                      SKIN TONE
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {SKIN_OPTS.map((col) => (
                        <button
                          key={col}
                          onClick={() => setSkin(col)}
                          style={{
                            width: "clamp(28px,4vw,36px)",
                            height: "clamp(28px,4vw,36px)",
                            background: col,
                            border: `2.5px solid ${skin === col ? "#fff" : "rgba(255,255,255,0.12)"}`,
                            borderRadius: "50%",
                            cursor: "pointer",
                            transform: skin === col ? "scale(1.3)" : "scale(1)",
                            transition: "transform 0.15s",
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div
                      style={{
                        color: "#666",
                        fontSize: "clamp(8px,1.5vw,10px)",
                        fontFamily: "'Press Start 2P',monospace",
                        marginBottom: 8,
                      }}
                    >
                      EYES
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {EYE_OPTS.map((e) => (
                        <button
                          key={e}
                          onClick={() => setEyes(e)}
                          style={{
                            padding: "clamp(7px,1.5vw,10px)",
                            background: eyes === e ? "rgba(124,77,255,0.3)" : "rgba(255,255,255,0.04)",
                            border: `1.5px solid ${eyes === e ? "rgba(124,77,255,0.7)" : "rgba(255,255,255,0.08)"}`,
                            borderRadius: 10,
                            cursor: "pointer",
                            fontSize: "clamp(18px,3.5vw,24px)",
                            transition: "all 0.15s",
                            transform: eyes === e ? "scale(1.15)" : "scale(1)",
                          }}
                        >
                          {e}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
            <button
              onClick={finishCreate}
              style={{
                width: "100%",
                marginTop: "clamp(20px,4vw,28px)",
                background: "linear-gradient(135deg,rgba(76,175,80,0.4),rgba(79,195,247,0.25))",
                border: "2px solid rgba(76,175,80,0.65)",
                borderRadius: 14,
                padding: "clamp(14px,3vw,18px)",
                color: "#fff",
                cursor: "pointer",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "clamp(12px,2.5vw,16px)",
                letterSpacing: 1,
                boxShadow: "0 0 30px rgba(76,175,80,0.15)",
              }}
            >
              ✅ START MY JOURNEY!
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── LOGIN / REGISTER ────────────────────────────────────
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "clamp(16px,4vw,24px)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background — animated aurora gradient */}
      <div style={{ position: "fixed", inset: 0, zIndex: 0, overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(135deg,#05050d 0%,#0d0520 30%,#070318 60%,#05050d 100%)",
          }}
        />
        {/* Animated aurora blobs */}
        <div
          style={{
            position: "absolute",
            top: "-20%",
            left: "-10%",
            width: "60%",
            height: "60%",
            borderRadius: "50%",
            background: "radial-gradient(circle,rgba(124,77,255,0.18),transparent 70%)",
            animation: "loginBlob1 8s ease-in-out infinite alternate",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "10%",
            right: "-15%",
            width: "55%",
            height: "55%",
            borderRadius: "50%",
            background: "radial-gradient(circle,rgba(79,195,247,0.12),transparent 70%)",
            animation: "loginBlob2 10s ease-in-out infinite alternate",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: "-10%",
            left: "20%",
            width: "50%",
            height: "50%",
            borderRadius: "50%",
            background: "radial-gradient(circle,rgba(240,98,146,0.10),transparent 70%)",
            animation: "loginBlob3 12s ease-in-out infinite alternate",
          }}
        />
        {/* Grid overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "linear-gradient(rgba(124,77,255,0.03)1px,transparent 1px),linear-gradient(90deg,rgba(124,77,255,0.03)1px,transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        {/* Floating particles */}
        {[...Array(18)].map((_, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              width: i % 3 === 0 ? "3px" : "2px",
              height: i % 3 === 0 ? "3px" : "2px",
              borderRadius: "50%",
              background: [
                "rgba(124,77,255,0.6)",
                "rgba(79,195,247,0.5)",
                "rgba(255,213,79,0.4)",
                "rgba(240,98,146,0.5)",
              ][i % 4],
              left: `${5 + i * 5.2}%`,
              top: `${10 + ((i * 37) % 75)}%`,
              animation: `floatParticle${i % 4} ${4 + (i % 5)}s ease-in-out ${i * 0.4}s infinite alternate`,
              boxShadow: `0 0 6px ${["rgba(124,77,255,0.8)", "rgba(79,195,247,0.7)", "rgba(255,213,79,0.6)", "rgba(240,98,146,0.7)"][i % 4]}`,
            }}
          />
        ))}
      </div>

      {/* Content */}
      <div style={{ width: "100%", maxWidth: 460, position: "relative", zIndex: 1 }}>
        {/* Back to game button — shown only for guests who already have a game going */}
        {onBack && (
          <div style={{ marginBottom: 14, textAlign: "center" }}>
            <button
              onClick={onBack}
              className="btn"
              style={{
                background: "rgba(79,195,247,0.08)",
                border: "1.5px solid rgba(79,195,247,0.3)",
                borderRadius: 10,
                padding: "10px 20px",
                color: "#4FC3F7",
                cursor: "pointer",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "clamp(8px,1.5vw,10px)",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              ← BACK TO MY GAME
            </button>
          </div>
        )}
        {/* Pokéball logo */}
        <div style={{ textAlign: "center", marginBottom: "clamp(16px,4vw,28px)" }}>
          <svg
            viewBox="0 0 200 200"
            xmlns="http://www.w3.org/2000/svg"
            style={{
              width: "clamp(80px,18vw,120px)",
              height: "clamp(80px,18vw,120px)",
              filter: "drop-shadow(0 0 18px rgba(229,57,53,0.7)) drop-shadow(0 0 40px rgba(229,57,53,0.3))",
            }}
          >
            <circle cx="100" cy="104" r="90" fill="rgba(0,0,0,0.3)" />
            <circle cx="100" cy="100" r="90" fill="#e53935" />
            <path d="M10 100 A90 90 0 0 0 190 100 Z" fill="#f5f5f5" />
            <rect x="10" y="92" width="180" height="16" fill="#212121" rx="3" />
            <ellipse
              cx="68"
              cy="55"
              rx="22"
              ry="13"
              fill="rgba(255,255,255,0.22)"
              transform="rotate(-30,68,55)"
            />
            <circle cx="100" cy="100" r="22" fill="#212121" />
            <circle cx="100" cy="100" r="15" fill="#f5f5f5" />
            <circle cx="100" cy="100" r="7" fill="#e0e0e0" />
          </svg>
          <div
            style={{
              fontSize: "clamp(18px,5vw,32px)",
              background: "linear-gradient(135deg,#FF6B35,#FFD54F,#4FC3F7,#7C4DFF,#F06292)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              fontFamily: "'Press Start 2P',monospace",
              marginBottom: 6,
              letterSpacing: 2,
              marginTop: 10,
            }}
          >
            POKÉMON
          </div>
          <div
            style={{
              fontSize: "clamp(8px,2vw,12px)",
              color: "#2a2a4a",
              letterSpacing: 6,
              fontFamily: "'Press Start 2P',monospace",
            }}
          >
            BATTLE ARENA
          </div>
        </div>
        {/* Card */}
        <div
          style={{
            background: "rgba(8,8,28,0.55)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            border: "1px solid rgba(124,77,255,0.35)",
            borderRadius: 24,
            padding: "clamp(18px,4.5vw,32px)",
            boxShadow: "0 8px 40px rgba(0,0,0,0.6),inset 0 1px 0 rgba(255,255,255,0.06)",
          }}
        >
          {/* Tabs */}
          <div
            style={{
              display: "flex",
              gap: 4,
              marginBottom: 20,
              background: "rgba(0,0,0,0.3)",
              backdropFilter: "blur(10px)",
              borderRadius: 12,
              padding: 4,
            }}
          >
            {[
              ["login", "SIGN IN"],
              ["register", "REGISTER"],
            ].map(([m, lbl]) => (
              <button
                key={m}
                onClick={() => {
                  setMode(m);
                  setError("");
                }}
                style={{
                  flex: 1,
                  padding: "clamp(10px,2vw,14px)",
                  background: mode === m ? "rgba(124,77,255,0.4)" : "transparent",
                  border: `1px solid ${mode === m ? "rgba(124,77,255,0.6)" : "transparent"}`,
                  borderRadius: 10,
                  color: mode === m ? "#fff" : "#555",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "clamp(10px,2vw,13px)",
                  transition: "all 0.18s",
                }}
              >
                {lbl}
              </button>
            ))}
          </div>
          {/* Google */}
          <div id="google-signin-btn" style={{ width: "100%", minHeight: 44, marginBottom: 14 }} />
          {/* OR */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.08)" }} />
            <span
              style={{
                color: "#333",
                fontSize: "clamp(7px,1.3vw,9px)",
                fontFamily: "'Press Start 2P',monospace",
                letterSpacing: 2,
              }}
            >
              OR
            </span>
            <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.08)" }} />
          </div>
          {/* Fields */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {mode === "register" && (
              <div>
                <div
                  style={{
                    color: "#555",
                    fontSize: "clamp(8px,1.5vw,10px)",
                    fontFamily: "'Press Start 2P',monospace",
                    marginBottom: 6,
                  }}
                >
                  USERNAME
                </div>
                <input
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setError("");
                  }}
                  placeholder="e.g. AshKetchum99"
                  maxLength={16}
                  style={{
                    width: "100%",
                    background: "rgba(255,255,255,0.08)",
                    backdropFilter: "blur(4px)",
                    border: `1.5px solid ${error && !username.trim() ? "#f44336" : "rgba(124,77,255,0.4)"}`,
                    borderRadius: 11,
                    padding: "clamp(12px,2.5vw,15px)",
                    color: "#fff",
                    fontSize: "clamp(12px,2.2vw,15px)",
                    fontFamily: "'Press Start 2P',monospace",
                    display: "block",
                  }}
                />
              </div>
            )}
            <div>
              <div
                style={{
                  color: "#555",
                  fontSize: "clamp(8px,1.5vw,10px)",
                  fontFamily: "'Press Start 2P',monospace",
                  marginBottom: 6,
                }}
              >
                {mode === "login" ? "EMAIL OR USERNAME" : "EMAIL"}
              </div>
              <input
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                placeholder={mode === "login" ? "trainer@email.com or Username" : "trainer@email.com"}
                style={{
                  width: "100%",
                  background: "rgba(255,255,255,0.06)",
                  border: `1.5px solid ${error ? "rgba(244,67,54,0.5)" : "rgba(124,77,255,0.35)"}`,
                  borderRadius: 11,
                  padding: "clamp(12px,2.5vw,15px)",
                  color: "#fff",
                  fontSize: "clamp(12px,2.2vw,15px)",
                  fontFamily: "'Press Start 2P',monospace",
                  display: "block",
                }}
              />
            </div>
            <div>
              <div
                style={{
                  color: "#555",
                  fontSize: "clamp(8px,1.5vw,10px)",
                  fontFamily: "'Press Start 2P',monospace",
                  marginBottom: 6,
                }}
              >
                PASSWORD
              </div>
              <div style={{ position: "relative" }}>
                <input
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  type={showPass ? "text" : "password"}
                  placeholder="••••••••"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") mode === "login" ? handleLogin() : handleRegister();
                  }}
                  style={{
                    width: "100%",
                    background: "rgba(255,255,255,0.06)",
                    border: `1.5px solid ${error ? "rgba(244,67,54,0.5)" : "rgba(124,77,255,0.35)"}`,
                    borderRadius: 11,
                    padding: `clamp(12px,2.5vw,15px) 52px clamp(12px,2.5vw,15px) clamp(12px,2.5vw,15px)`,
                    color: "#fff",
                    fontSize: "clamp(12px,2.2vw,15px)",
                    fontFamily: "'Press Start 2P',monospace",
                  }}
                />
                <button
                  onClick={() => setShowPass(!showPass)}
                  style={{
                    position: "absolute",
                    right: 14,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    color: "#555",
                    cursor: "pointer",
                    fontSize: "clamp(16px,3vw,20px)",
                    padding: "4px",
                    lineHeight: 1,
                  }}
                >
                  {showPass ? "🙈" : "👁️"}
                </button>
              </div>
            </div>
          </div>
          {error && (
            <div
              style={{
                color: "#f44336",
                fontSize: "clamp(9px,1.8vw,11px)",
                fontFamily: "'Press Start 2P',monospace",
                marginTop: 12,
                padding: "10px 14px",
                background: "rgba(244,67,54,0.08)",
                borderRadius: 9,
                border: "1px solid rgba(244,67,54,0.2)",
                lineHeight: 1.8,
              }}
            >
              ⚠️ {error}
            </div>
          )}
          <button
            onClick={mode === "login" ? handleLogin : handleRegister}
            disabled={loading}
            style={{
              width: "100%",
              marginTop: 18,
              background: "linear-gradient(135deg,rgba(124,77,255,0.45),rgba(79,195,247,0.28))",
              border: "2px solid rgba(124,77,255,0.7)",
              borderRadius: 12,
              padding: "clamp(13px,2.8vw,17px)",
              color: "#fff",
              cursor: loading ? "wait" : "pointer",
              fontFamily: "'Press Start 2P',monospace",
              fontSize: "clamp(11px,2.2vw,14px)",
              opacity: loading ? 0.7 : 1,
              letterSpacing: 1,
              boxShadow: "0 0 24px rgba(124,77,255,0.2)",
            }}
          >
            {loading ? "⏳ LOADING…" : mode === "login" ? "SIGN IN →" : "CREATE ACCOUNT →"}
          </button>
          <div
            style={{
              textAlign: "center",
              marginTop: 12,
              color: "#2a2a3a",
              fontSize: "clamp(7px,1.3vw,9px)",
              fontFamily: "'Press Start 2P',monospace",
            }}
          >
            {mode === "login"
              ? "No account? Click REGISTER above"
              : "Already registered? Click SIGN IN above"}
          </div>

          {/* Guest mode */}
          <div
            style={{
              borderTop: "1px solid rgba(255,255,255,0.08)",
              marginTop: 18,
              paddingTop: 16,
              textAlign: "center",
            }}
          >
            <button
              onClick={() => {
                const guestProfile = {
                  name: `Guest_${Date.now().toString(36).slice(-4).toUpperCase()}`,
                  avatar: "👤",
                  avatarData: null,
                  coins: 200,
                  wins: 0,
                  losses: 0,
                  isGuest: true,
                  createdAt: Date.now(),
                };
                supaGuest(guestProfile.name);
                onDone(guestProfile);
              }}
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1.5px solid rgba(255,255,255,0.15)",
                borderRadius: 10,
                color: "#aaa",
                cursor: "pointer",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "clamp(10px,2vw,13px)",
                padding: "clamp(11px,2.2vw,14px) clamp(20px,4vw,32px)",
                width: "100%",
                transition: "all 0.2s",
                letterSpacing: 1,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(255,255,255,0.09)";
                e.currentTarget.style.color = "#fff";
                e.currentTarget.style.borderColor = "rgba(255,255,255,0.3)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(255,255,255,0.05)";
                e.currentTarget.style.color = "#aaa";
                e.currentTarget.style.borderColor = "rgba(255,255,255,0.15)";
              }}
            >
              👤 PLAY AS GUEST
            </button>
            <div
              style={{
                color: "#333",
                fontSize: "clamp(7px,1.3vw,9px)",
                fontFamily: "'Press Start 2P',monospace",
                marginTop: 8,
                lineHeight: 1.8,
              }}
            >
              Choose avatar &amp; starter · Sign in later to save
            </div>
          </div>
        </div>
        {/* Quick login — only show profiles that have a valid auth record */}
        {(() => {
          const db = getDB();
          // Include profile if it has an auth db entry (email+password OR google) OR if it was Google-created
          const validProfiles = existing.filter((p) => {
            if (p.isGuest) return false;
            // check auth db by username match
            return Object.values(db).some((u) => u.username === p.name);
          });
          if (validProfiles.length === 0) return null;
          return (
            <div style={{ marginTop: 20 }}>
              <div
                style={{
                  color: "#1a1a2a",
                  fontSize: "clamp(8px,1.5vw,10px)",
                  textAlign: "center",
                  marginBottom: 12,
                  fontFamily: "'Press Start 2P',monospace",
                }}
              >
                — QUICK LOGIN —
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
                {validProfiles.slice(-5).map((p) => {
                  const authEntry = Object.values(db).find((u) => u.username === p.name);
                  const isGoogle = authEntry?.googleId;
                  return (
                    <div key={p.name} style={{ position: "relative" }}>
                      <button
                        onClick={() => onDone(p)}
                        style={{
                          background: "rgba(255,255,255,0.03)",
                          border: "1px solid rgba(255,255,255,0.08)",
                          borderRadius: 14,
                          padding: "clamp(10px,2vw,14px)",
                          cursor: "pointer",
                          textAlign: "center",
                          minWidth: 72,
                          display: "block",
                        }}
                      >
                        <div style={{ fontSize: "clamp(22px,4.5vw,30px)", marginBottom: 4 }}>
                          {p.avatarData?.type === "built" ? (
                            <AvatarPreview
                              hair={p.avatarData.hair}
                              face={p.avatarData.face}
                              skin={p.avatarData.skin}
                              hairColor={p.avatarData.hairColor}
                              eyes={p.avatarData.eyes}
                              size={36}
                            />
                          ) : (
                            p.avatar
                          )}
                        </div>
                        <div
                          style={{
                            color: "#aaa",
                            fontSize: "clamp(7px,1.3vw,9px)",
                            fontFamily: "'Press Start 2P',monospace",
                          }}
                        >
                          {p.name}
                        </div>
                        <div
                          style={{
                            color: "#333",
                            fontSize: "clamp(6px,1vw,8px)",
                            fontFamily: "'Press Start 2P',monospace",
                            marginTop: 2,
                          }}
                        >
                          {p.wins || 0}W {p.losses || 0}L
                        </div>
                        {isGoogle && (
                          <div
                            style={{
                              color: "#4FC3F7",
                              fontSize: "6px",
                              fontFamily: "'Press Start 2P',monospace",
                              marginTop: 2,
                            }}
                          >
                            G
                          </div>
                        )}
                      </button>
                      {/* Remove from quick login */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const all = JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");
                          localStorage.setItem(
                            "pkmn_profiles",
                            JSON.stringify(all.filter((x) => x.name !== p.name)),
                          );
                          // force re-render by changing a dummy key — reload page section
                          window.location.reload();
                        }}
                        style={{
                          position: "absolute",
                          top: -6,
                          right: -6,
                          background: "rgba(244,67,54,0.8)",
                          border: "none",
                          borderRadius: "50%",
                          width: 18,
                          height: 18,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          fontSize: "9px",
                          color: "#fff",
                          fontFamily: "monospace",
                          lineHeight: 1,
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
