import { EMAILJS_PUBLIC_KEY, EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, HAS_EMAILJS } from "../config";
import { useState } from "react";
import { AvatarPreview } from "../components/Avatar";
import { ProfileAvatar } from "../components/ProfileAvatar";

// ══════════════════════════════════════════════════════════════════════
//  PROFILE SCREEN — edit avatar, username, password, email
// ══════════════════════════════════════════════════════════════════════
export function ProfileScreen({ profile, onSave, onBack }) {
  const [tab, setTab] = useState("avatar"); // "avatar" | "account"
  const [builderMode, setBuilderMode] = useState(profile?.avatarData?.type === "built");
  const [emojiAvatar, setEmojiAvatar] = useState(profile?.avatar || "🔴");
  const [hair, setHair] = useState(profile?.avatarData?.hair || "short-dark");
  const [face, setFace] = useState(profile?.avatarData?.face || "round");
  const [skin, setSkin] = useState(profile?.avatarData?.skin || "#FDDBB4");
  const [hairColor, setHairColor] = useState(profile?.avatarData?.hairColor || "#1a0a00");
  const [eyes, setEyes] = useState(profile?.avatarData?.eyes || "👀");
  // Account fields
  const [newUsername, setNewUsername] = useState(profile?.name || "");
  const [newEmail, setNewEmail] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [sentCode, setSentCode] = useState(null); // simulated code
  const [verifyField, setVerifyField] = useState(null); // "email"|"password"
  const [msg, setMsg] = useState({ text: "", ok: true });
  const [saving, setSaving] = useState(false);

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

  function saveAvatar() {
    setSaving(true);
    const avatarData = builderMode
      ? { type: "built", hair, face, skin, hairColor, eyes }
      : { type: "emoji", emoji: emojiAvatar };
    const av = builderMode ? "[built]" : emojiAvatar;
    // Update auth db
    const db = getDB();
    const entry = Object.values(db).find((u) => u.username === profile.name);
    if (entry) {
      const key = Object.keys(db).find((k) => db[k].username === profile.name);
      db[key] = { ...db[key], avatar: av, avatarData };
      saveDB(db);
    }
    // Update profile
    const updated = { ...profile, avatar: av, avatarData };
    onSave(updated);
    setMsg({ text: "✅ Avatar saved!", ok: true });
    setSaving(false);
  }

  function saveUsername() {
    const u = newUsername.trim();
    if (!u || u === profile.name) {
      setMsg({ text: "Enter a new username", ok: false });
      return;
    }
    if (u.length < 2 || u.length > 16) {
      setMsg({ text: "Username: 2–16 characters", ok: false });
      return;
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(u)) {
      setMsg({ text: "Letters, numbers, _ - only", ok: false });
      return;
    }
    const db = getDB();
    if (
      Object.values(db).find(
        (x) => x.username.toLowerCase() === u.toLowerCase() && x.username !== profile.name,
      )
    ) {
      setMsg({ text: "Username taken!", ok: false });
      return;
    }

    const oldName = profile.name;

    // Update auth db (works for both email and Google accounts)
    const key = Object.keys(db).find((k) => db[k].username === oldName);
    if (key) {
      db[key] = { ...db[key], username: u };
      saveDB(db);
    }

    // Update pkmn_profiles list
    const profiles = JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");
    localStorage.setItem(
      "pkmn_profiles",
      JSON.stringify(profiles.map((p) => (p.name === oldName ? { ...p, name: u } : p))),
    );

    // Update all per-profile localStorage keys to use new name
    const keysToRename = [
      `pkmn_unlocked_${oldName}`,
      `pkmn_inv_${oldName}`,
      `pkmn_fainted_${oldName}`,
      `pkmn_team_${oldName}`,
      `pkmn_levels_${oldName}`,
      `pkmn_starter_${oldName}`,
      `pkmn_exp_${oldName}`,
      `pkmn_history_${oldName}`,
      `pkmn_streak_${oldName}`,
    ];
    keysToRename.forEach((k) => {
      const val = localStorage.getItem(k);
      if (val !== null) {
        localStorage.setItem(k.replace(oldName, u), val);
        localStorage.removeItem(k);
      }
    });

    // Update active session so refresh restores correct name
    const sess = localStorage.getItem("pkmn_active_session");
    if (sess) {
      try {
        const s = JSON.parse(sess);
        if (s.name === oldName) {
          localStorage.setItem("pkmn_active_session", JSON.stringify({ ...s, name: u }));
        }
      } catch {}
    }

    onSave({ ...profile, name: u }, false); // false = don't navigate away, stay on profile
    setMsg({ text: "✅ Username updated! You can keep editing.", ok: true });
  }

  function requestEmailChange() {
    if (!newEmail.includes("@") || !newEmail.includes(".")) {
      setMsg({ text: "Enter a valid email", ok: false });
      return;
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setSentCode(code);
    setVerifyField("email");
    if (HAS_EMAILJS && window.emailjs) {
      window.emailjs
        .send(
          EMAILJS_SERVICE_ID,
          EMAILJS_TEMPLATE_ID,
          {
            to_email: newEmail,
            verification_code: code,
            username: profile?.name,
          },
          EMAILJS_PUBLIC_KEY,
        )
        .catch(() => {});
    }
    setMsg({ text: "📧 Verification code sent to your email!", ok: true });
  }

  function requestPasswordChange() {
    if (newPass.length < 6) {
      setMsg({ text: "Password needs 6+ characters", ok: false });
      return;
    }
    if (newPass !== confirmPass) {
      setMsg({ text: "Passwords don't match", ok: false });
      return;
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setSentCode(code);
    setVerifyField("password");
    const db = getDB();
    const entry = Object.values(db).find((u) => u.username === profile?.name);
    if (HAS_EMAILJS && window.emailjs && entry?.email) {
      window.emailjs
        .send(
          EMAILJS_SERVICE_ID,
          EMAILJS_TEMPLATE_ID,
          {
            to_email: entry.email,
            verification_code: code,
            username: profile?.name,
          },
          EMAILJS_PUBLIC_KEY,
        )
        .catch(() => {});
    }
    setMsg({ text: "📧 Verification code sent to your email!", ok: true });
  }

  function submitVerification() {
    if (verifyCode.trim() !== sentCode) {
      setMsg({ text: "Wrong code. Try again.", ok: false });
      return;
    }
    const db = getDB();
    const key = Object.keys(db).find((k) => db[k].username === profile.name);
    if (!key) {
      setMsg({ text: "Account not found", ok: false });
      return;
    }
    if (verifyField === "email") {
      db[newEmail] = { ...db[key] };
      delete db[key];
      db[newEmail].email = newEmail;
      saveDB(db);
      setMsg({ text: "✅ Email updated!", ok: true });
    } else {
      db[key] = { ...db[key], password: hash(newPass) };
      saveDB(db);
      setMsg({ text: "✅ Password updated!", ok: true });
    }
    setSentCode(null);
    setVerifyField(null);
    setVerifyCode("");
    setNewPass("");
    setConfirmPass("");
    setNewEmail("");
  }

  const inputStyle = {
    width: "100%",
    background: "rgba(255,255,255,0.06)",
    border: "1.5px solid rgba(124,77,255,0.3)",
    borderRadius: 10,
    padding: "clamp(10px,2vw,13px)",
    color: "#fff",
    fontSize: "clamp(11px,2vw,14px)",
    fontFamily: "'Press Start 2P',monospace",
    marginBottom: 8,
  };
  const btnStyle = (col = "#7C4DFF") => ({
    width: "100%",
    background: `rgba(${col === "green" ? "76,175,80" : "124,77,255"},0.2)`,
    border: `1.5px solid rgba(${col === "green" ? "76,175,80" : "124,77,255"},0.5)`,
    borderRadius: 10,
    padding: "clamp(11px,2.2vw,14px)",
    color: "#fff",
    cursor: "pointer",
    fontFamily: "'Press Start 2P',monospace",
    fontSize: "clamp(10px,1.8vw,13px)",
    marginTop: 4,
  });

  return (
    <div style={{ width: "100%", maxWidth: 600, margin: "0 auto" }}>
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
          <div style={{ position: "relative" }}>
            <ProfileAvatar profile={profile} size={72} />
            <div
              style={{
                position: "absolute",
                bottom: -2,
                right: -2,
                width: 20,
                height: 20,
                background: "rgba(124,77,255,0.9)",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 10,
                border: "2px solid #0a0a1a",
              }}
            >
              ✏️
            </div>
          </div>
        </div>
        <div
          style={{
            fontSize: "clamp(13px,3vw,18px)",
            color: "#FFD54F",
            fontFamily: "'Press Start 2P',monospace",
            marginBottom: 4,
          }}
        >
          MY PROFILE
        </div>
        <div style={{ color: "#444", fontSize: "8px", fontFamily: "'Press Start 2P',monospace" }}>
          {profile?.name}
          {profile?.isGuest && <span style={{ color: "#333", marginLeft: 8 }}>(Guest)</span>}
        </div>
        {/* Quick stats */}
        <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 10 }}>
          {[
            ["🏆", profile?.wins || 0, "Wins"],
            ["💀", profile?.losses || 0, "Losses"],
            ["🪙", profile?.coins || 0, "Coins"],
          ].map(([icon, val, lbl]) => (
            <div
              key={lbl}
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.07)",
                borderRadius: 10,
                padding: "8px 12px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: 16, marginBottom: 3 }}>{icon}</div>
              <div style={{ color: "#FFD54F", fontSize: "10px", fontFamily: "'Press Start 2P',monospace" }}>
                {val}
              </div>
              <div
                style={{
                  color: "#333",
                  fontSize: "6px",
                  fontFamily: "'Press Start 2P',monospace",
                  marginTop: 2,
                }}
              >
                {lbl}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: "flex",
          gap: 6,
          marginBottom: 20,
          background: "rgba(0,0,0,0.3)",
          borderRadius: 12,
          padding: 4,
        }}
      >
        {[
          ["avatar", "🎭 AVATAR"],
          ["account", "⚙️ ACCOUNT"],
        ].map(([t, lbl]) => (
          <button
            key={t}
            onClick={() => {
              setTab(t);
              setMsg({ text: "", ok: true });
            }}
            style={{
              flex: 1,
              padding: "clamp(10px,2vw,13px)",
              background: tab === t ? "rgba(124,77,255,0.4)" : "transparent",
              border: `1px solid ${tab === t ? "rgba(124,77,255,0.6)" : "transparent"}`,
              borderRadius: 10,
              color: tab === t ? "#fff" : "#555",
              cursor: "pointer",
              fontFamily: "'Press Start 2P',monospace",
              fontSize: "clamp(9px,1.8vw,12px)",
            }}
          >
            {lbl}
          </button>
        ))}
      </div>

      <div
        style={{
          background: "rgba(8,8,24,0.97)",
          border: "1px solid rgba(124,77,255,0.25)",
          borderRadius: 20,
          padding: "clamp(18px,4vw,28px)",
        }}
      >
        {/* ── AVATAR TAB ── */}
        {tab === "avatar" && (
          <>
            {/* Mode toggle */}
            <div
              style={{
                display: "flex",
                gap: 6,
                marginBottom: 18,
                background: "rgba(0,0,0,0.3)",
                borderRadius: 10,
                padding: 4,
              }}
            >
              {[
                ["🎭 EMOJI", "emoji"],
                ["✏️ BUILD", "build"],
              ].map(([lbl, bm]) => (
                <button
                  key={bm}
                  onClick={() => setBuilderMode(bm === "build")}
                  style={{
                    flex: 1,
                    padding: "clamp(9px,1.8vw,12px)",
                    background: builderMode === (bm === "build") ? "rgba(124,77,255,0.4)" : "transparent",
                    border: `1.5px solid ${builderMode === (bm === "build") ? "rgba(124,77,255,0.7)" : "transparent"}`,
                    borderRadius: 8,
                    color: builderMode === (bm === "build") ? "#fff" : "#555",
                    cursor: "pointer",
                    fontFamily: "'Press Start 2P',monospace",
                    fontSize: "clamp(8px,1.5vw,11px)",
                    transition: "all 0.15s",
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {!builderMode ? (
              /* ── EMOJI PICKER ── */
              <div>
                <div
                  style={{
                    color: "#555",
                    fontSize: "8px",
                    fontFamily: "'Press Start 2P',monospace",
                    marginBottom: 10,
                    textAlign: "center",
                  }}
                >
                  PICK YOUR SYMBOL
                </div>
                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 7, marginBottom: 16 }}
                >
                  {EMOJIS.map((a) => (
                    <button
                      key={a}
                      onClick={() => setEmojiAvatar(a)}
                      style={{
                        aspectRatio: "1",
                        background: emojiAvatar === a ? "rgba(124,77,255,0.25)" : "rgba(255,255,255,0.03)",
                        border: `2px solid ${emojiAvatar === a ? "rgba(124,77,255,0.8)" : "rgba(255,255,255,0.07)"}`,
                        borderRadius: 12,
                        cursor: "pointer",
                        fontSize: "clamp(18px,3.5vw,26px)",
                        transform: emojiAvatar === a ? "scale(1.15)" : "scale(1)",
                        transition: "all 0.13s",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: emojiAvatar === a ? "0 0 12px rgba(124,77,255,0.4)" : "none",
                      }}
                    >
                      {a}
                    </button>
                  ))}
                </div>
                {/* Emoji preview */}
                <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
                  <div
                    style={{
                      background: "rgba(124,77,255,0.08)",
                      border: "1px solid rgba(124,77,255,0.2)",
                      borderRadius: 16,
                      padding: "16px 28px",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ fontSize: 52, marginBottom: 8, lineHeight: 1 }}>{emojiAvatar}</div>
                    <div style={{ color: "#555", fontSize: "8px", fontFamily: "'Press Start 2P',monospace" }}>
                      {profile?.name}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* ── CHARACTER BUILDER ── */
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                {/* Left: live preview */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 10,
                    flex: "0 0 auto",
                  }}
                >
                  <div
                    style={{
                      background: "linear-gradient(160deg,rgba(124,77,255,0.1),rgba(79,195,247,0.06))",
                      border: "1.5px solid rgba(124,77,255,0.25)",
                      borderRadius: 20,
                      padding: "20px 24px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 10,
                      position: "sticky",
                      top: 0,
                    }}
                  >
                    <AvatarPreview
                      hair={hair}
                      face={face}
                      skin={skin}
                      hairColor={hairColor}
                      eyes={eyes}
                      size={110}
                    />
                    <div
                      style={{
                        color: "#ccc",
                        fontSize: "9px",
                        fontFamily: "'Press Start 2P',monospace",
                        textAlign: "center",
                      }}
                    >
                      {profile?.name}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: 5,
                        flexWrap: "wrap",
                        justifyContent: "center",
                        maxWidth: 120,
                      }}
                    >
                      {[face, hair.replace(/-/g, " ")].map((l, i) => (
                        <span
                          key={i}
                          style={{
                            color: "#444",
                            fontSize: "6px",
                            fontFamily: "'Press Start 2P',monospace",
                            background: "rgba(255,255,255,0.04)",
                            borderRadius: 4,
                            padding: "2px 5px",
                          }}
                        >
                          {l}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: controls */}
                <div style={{ flex: "1 1 200px", display: "flex", flexDirection: "column", gap: 14 }}>
                  {/* Skin tone */}
                  <div>
                    <div
                      style={{
                        color: "#888",
                        fontSize: "8px",
                        fontFamily: "'Press Start 2P',monospace",
                        marginBottom: 8,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <span>🎨</span> SKIN TONE
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {SKIN_OPTS.map((c) => (
                        <button
                          key={c}
                          onClick={() => setSkin(c)}
                          title={c}
                          style={{
                            width: 34,
                            height: 34,
                            background: c,
                            border: `3px solid ${skin === c ? "#fff" : "rgba(255,255,255,0.08)"}`,
                            borderRadius: "50%",
                            cursor: "pointer",
                            transform: skin === c ? "scale(1.3)" : "scale(1)",
                            transition: "all 0.14s",
                            boxShadow:
                              skin === c
                                ? `0 0 0 2px rgba(255,255,255,0.3),0 0 10px rgba(255,255,255,0.2)`
                                : "none",
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Face shape */}
                  <div>
                    <div
                      style={{
                        color: "#888",
                        fontSize: "8px",
                        fontFamily: "'Press Start 2P',monospace",
                        marginBottom: 8,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <span>😶</span> FACE SHAPE
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {["round", "oval", "square", "heart", "diamond"].map((f) => (
                        <button
                          key={f}
                          onClick={() => setFace(f)}
                          style={{
                            padding: "6px 11px",
                            background: face === f ? "rgba(124,77,255,0.3)" : "rgba(255,255,255,0.04)",
                            border: `1.5px solid ${face === f ? "rgba(124,77,255,0.8)" : "rgba(255,255,255,0.1)"}`,
                            borderRadius: 8,
                            color: face === f ? "#fff" : "#666",
                            cursor: "pointer",
                            fontFamily: "'Press Start 2P',monospace",
                            fontSize: "clamp(7px,1.3vw,9px)",
                            textTransform: "capitalize",
                            transition: "all 0.13s",
                          }}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hair style — visual buttons */}
                  <div>
                    <div
                      style={{
                        color: "#888",
                        fontSize: "8px",
                        fontFamily: "'Press Start 2P',monospace",
                        marginBottom: 8,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <span>💇</span> HAIR STYLE
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 6 }}>
                      {HAIR_OPTS.map((h) => (
                        <button
                          key={h}
                          onClick={() => setHair(h)}
                          style={{
                            padding: "8px 6px",
                            background: hair === h ? "rgba(124,77,255,0.25)" : "rgba(255,255,255,0.03)",
                            border: `1.5px solid ${hair === h ? "rgba(124,77,255,0.8)" : "rgba(255,255,255,0.08)"}`,
                            borderRadius: 9,
                            cursor: "pointer",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            gap: 4,
                            transition: "all 0.13s",
                            boxShadow: hair === h ? "0 0 10px rgba(124,77,255,0.3)" : "none",
                          }}
                        >
                          {/* Mini hair preview */}
                          <div
                            style={{
                              width: 28,
                              height: 18,
                              borderRadius: h.includes("long")
                                ? "40% 40% 5% 5%"
                                : h === "afro-black"
                                  ? "50%"
                                  : h === "spiky-blue"
                                    ? "0"
                                    : "40% 40% 8% 8%",
                              background: hairColor,
                              clipPath:
                                h === "spiky-blue"
                                  ? "polygon(10% 100%,0 20%,30% 60%,50% 0,70% 60%,100% 20%,90% 100%)"
                                  : "none",
                            }}
                          />
                          <span
                            style={{
                              color: hair === h ? "#c4b5fd" : "#555",
                              fontSize: "6px",
                              fontFamily: "'Press Start 2P',monospace",
                              textAlign: "center",
                              lineHeight: 1.4,
                            }}
                          >
                            {h.replace(/-/g, "\n")}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hair color */}
                  <div>
                    <div
                      style={{
                        color: "#888",
                        fontSize: "8px",
                        fontFamily: "'Press Start 2P',monospace",
                        marginBottom: 8,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <span>🎨</span> HAIR COLOR
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {HAIR_COLS.map((c) => (
                        <button
                          key={c}
                          onClick={() => setHairColor(c)}
                          title={c}
                          style={{
                            width: 30,
                            height: 30,
                            background: c,
                            border: `3px solid ${hairColor === c ? "#fff" : "rgba(255,255,255,0.08)"}`,
                            borderRadius: "50%",
                            cursor: "pointer",
                            transform: hairColor === c ? "scale(1.3)" : "scale(1)",
                            transition: "all 0.14s",
                            boxShadow: hairColor === c ? `0 0 0 2px rgba(255,255,255,0.3)` : "none",
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Eyes */}
                  <div>
                    <div
                      style={{
                        color: "#888",
                        fontSize: "8px",
                        fontFamily: "'Press Start 2P',monospace",
                        marginBottom: 8,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <span>👁️</span> EYES
                    </div>
                    <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                      {EYE_OPTS.map((e) => (
                        <button
                          key={e}
                          onClick={() => setEyes(e)}
                          style={{
                            width: 40,
                            height: 40,
                            background: eyes === e ? "rgba(124,77,255,0.25)" : "rgba(255,255,255,0.03)",
                            border: `2px solid ${eyes === e ? "rgba(124,77,255,0.8)" : "rgba(255,255,255,0.08)"}`,
                            borderRadius: 10,
                            cursor: "pointer",
                            fontSize: 20,
                            transition: "all 0.13s",
                            transform: eyes === e ? "scale(1.15)" : "scale(1)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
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

            <button onClick={saveAvatar} disabled={saving} style={{ ...btnStyle("green"), marginTop: 16 }}>
              💾 SAVE AVATAR
            </button>
          </>
        )}

        {/* ── ACCOUNT TAB ── */}
        {tab === "account" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Username — available to everyone including guests */}
            <div>
              <div
                style={{
                  color: "#888",
                  fontSize: "9px",
                  fontFamily: "'Press Start 2P',monospace",
                  marginBottom: 8,
                }}
              >
                USERNAME
              </div>
              <input
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder={profile?.name}
                style={inputStyle}
              />
              <button onClick={saveUsername} style={btnStyle()}>
                UPDATE USERNAME
              </button>
            </div>

            <div style={{ height: 1, background: "rgba(255,255,255,0.06)" }} />

            {/* Email + Password — locked for guests */}
            {profile?.isGuest ? (
              <div
                style={{
                  background: "rgba(255,255,255,0.02)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 14,
                  padding: "20px 18px",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: "28px", marginBottom: 10 }}>🔒</div>
                <div
                  style={{
                    color: "#555",
                    fontSize: "9px",
                    fontFamily: "'Press Start 2P',monospace",
                    marginBottom: 8,
                  }}
                >
                  EMAIL &amp; PASSWORD
                </div>
                <div
                  style={{
                    color: "#333",
                    fontSize: "8px",
                    fontFamily: "'Press Start 2P',monospace",
                    lineHeight: 2,
                    marginBottom: 14,
                  }}
                >
                  Create a registered account to
                  <br />
                  set your email and password.
                </div>
                <button
                  onClick={() => {
                    onBack();
                  }}
                  style={{
                    background: "linear-gradient(135deg,rgba(124,77,255,0.3),rgba(79,195,247,0.2))",
                    border: "1.5px solid rgba(124,77,255,0.5)",
                    borderRadius: 10,
                    padding: "10px 18px",
                    color: "#fff",
                    cursor: "pointer",
                    fontFamily: "'Press Start 2P',monospace",
                    fontSize: "9px",
                  }}
                >
                  🔐 REGISTER NOW
                </button>
              </div>
            ) : (
              <>
                {/* Email change */}
                {!sentCode && (
                  <div>
                    <div
                      style={{
                        color: "#888",
                        fontSize: "9px",
                        fontFamily: "'Press Start 2P',monospace",
                        marginBottom: 8,
                      }}
                    >
                      CHANGE EMAIL
                    </div>
                    <input
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="new@email.com"
                      type="email"
                      style={inputStyle}
                    />
                    <button onClick={requestEmailChange} style={btnStyle()}>
                      SEND VERIFICATION CODE
                    </button>
                  </div>
                )}

                {/* Password change */}
                {!sentCode && (
                  <>
                    <div style={{ height: 1, background: "rgba(255,255,255,0.06)" }} />
                    <div>
                      <div
                        style={{
                          color: "#888",
                          fontSize: "9px",
                          fontFamily: "'Press Start 2P',monospace",
                          marginBottom: 8,
                        }}
                      >
                        CHANGE PASSWORD
                      </div>
                      <input
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        placeholder="New password (6+ chars)"
                        type="password"
                        style={inputStyle}
                      />
                      <input
                        value={confirmPass}
                        onChange={(e) => setConfirmPass(e.target.value)}
                        placeholder="Confirm new password"
                        type="password"
                        style={{ ...inputStyle, marginTop: 0 }}
                      />
                      <button onClick={requestPasswordChange} style={btnStyle()}>
                        SEND VERIFICATION CODE
                      </button>
                    </div>
                  </>
                )}

                {/* Verification code input */}
                {sentCode && (
                  <div
                    style={{
                      background: "rgba(124,77,255,0.08)",
                      border: "1px solid rgba(124,77,255,0.3)",
                      borderRadius: 14,
                      padding: 18,
                    }}
                  >
                    <div
                      style={{
                        color: "#FFD54F",
                        fontSize: "9px",
                        fontFamily: "'Press Start 2P',monospace",
                        marginBottom: 4,
                      }}
                    >
                      {verifyField === "email" ? "📧 VERIFY EMAIL CHANGE" : "🔑 VERIFY PASSWORD CHANGE"}
                    </div>
                    <div
                      style={{
                        color: "#555",
                        fontSize: "8px",
                        fontFamily: "'Press Start 2P',monospace",
                        marginBottom: 14,
                        lineHeight: 1.8,
                      }}
                    >
                      Enter the 6-digit code sent to your email.
                    </div>
                    <input
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      placeholder="000000"
                      maxLength={6}
                      style={{ ...inputStyle, letterSpacing: 8, textAlign: "center" }}
                    />
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        onClick={() => {
                          setSentCode(null);
                          setVerifyField(null);
                          setVerifyCode("");
                        }}
                        style={{
                          flex: 1,
                          background: "rgba(255,255,255,0.04)",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: 9,
                          padding: "10px",
                          color: "#666",
                          cursor: "pointer",
                          fontFamily: "'Press Start 2P',monospace",
                          fontSize: "9px",
                        }}
                      >
                        CANCEL
                      </button>
                      <button
                        onClick={submitVerification}
                        style={{ ...btnStyle("green"), flex: 2, marginTop: 0 }}
                      >
                        ✅ VERIFY &amp; SAVE
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {msg.text && (
          <div
            style={{
              marginTop: 14,
              padding: "10px 14px",
              background: msg.ok ? "rgba(76,175,80,0.1)" : "rgba(244,67,54,0.1)",
              border: `1px solid ${msg.ok ? "rgba(76,175,80,0.4)" : "rgba(244,67,54,0.4)"}`,
              borderRadius: 9,
              color: msg.ok ? "#4CAF50" : "#f44336",
              fontSize: "clamp(8px,1.5vw,10px)",
              fontFamily: "'Press Start 2P',monospace",
              lineHeight: 1.8,
            }}
          >
            {msg.text}
          </div>
        )}
      </div>
    </div>
  );
}
