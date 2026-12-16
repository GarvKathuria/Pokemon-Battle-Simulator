// ══════════════════════════════════════════════════════════════════════
//  CHARACTER CREATION — with custom avatar builder
// ══════════════════════════════════════════════════════════════════════
export const HAIR_OPTIONS = [
  "short-dark",
  "long-dark",
  "short-blonde",
  "long-blonde",
  "short-red",
  "curly-brown",
  "short-white",
  "afro-black",
  "braids-brown",
  "spiky-blue",
];
export const FACE_OPTIONS = ["round", "oval", "square", "heart", "diamond"];
export const SKIN_OPTIONS = [
  "#FDDBB4",
  "#EDB98A",
  "#D08B5B",
  "#AE5D29",
  "#694C3B",
  "#F2DCC9",
  "#FDEDCA",
  "#C68642",
];
export const HAIR_COLORS = [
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
export const EYE_OPTIONS = ["👀", "🔵", "🟤", "🟢", "⚫", "🔴", "💜", "🌟"];

export function AvatarPreview({ hair, face, skin, hairColor, eyes, size = 80 }) {
  const faceStyles = {
    round: { borderRadius: "50%" },
    oval: { borderRadius: "45% 45% 50% 50%" },
    square: { borderRadius: "16%" },
    heart: { borderRadius: "50% 50% 0 0", clipPath: "polygon(50% 100%,0 35%,15% 0,85% 0,100% 35%)" },
    diamond: { borderRadius: "10%", transform: "rotate(45deg) scale(0.72)" },
  };
  const hairDisplay = {
    "short-dark": {
      top: -size * 0.18,
      left: "8%",
      width: "84%",
      height: size * 0.32,
      borderRadius: "50% 50% 10% 10%",
      background: hairColor,
    },
    "long-dark": {
      top: -size * 0.18,
      left: "4%",
      width: "92%",
      height: size * 0.82,
      borderRadius: "50% 50% 8% 8%",
      background: hairColor,
    },
    "short-blonde": {
      top: -size * 0.18,
      left: "8%",
      width: "84%",
      height: size * 0.3,
      borderRadius: "55% 55% 8% 8%",
      background: hairColor,
    },
    "long-blonde": {
      top: -size * 0.18,
      left: "4%",
      width: "92%",
      height: size * 0.85,
      borderRadius: "50% 50% 8% 8%",
      background: hairColor,
    },
    "short-red": {
      top: -size * 0.16,
      left: "10%",
      width: "80%",
      height: size * 0.28,
      borderRadius: "60% 60% 14% 14%",
      background: hairColor,
    },
    "curly-brown": {
      top: -size * 0.3,
      left: "2%",
      width: "96%",
      height: size * 0.52,
      borderRadius: "50%",
      background: hairColor,
      boxShadow: `0 0 0 ${size * 0.06}px ${hairColor}`,
    },
    "short-white": {
      top: -size * 0.16,
      left: "12%",
      width: "76%",
      height: size * 0.28,
      borderRadius: "60% 60% 0 0",
      background: hairColor,
    },
    "afro-black": {
      top: -size * 0.38,
      left: "-8%",
      width: "116%",
      height: size * 0.72,
      borderRadius: "50%",
      background: hairColor,
    },
    "braids-brown": {
      top: -size * 0.14,
      left: "8%",
      width: "84%",
      height: size * 0.94,
      borderRadius: "28% 28% 4% 4%",
      background: `linear-gradient(180deg,${hairColor} 70%,transparent)`,
      borderLeft: `${size * 0.04}px solid ${hairColor}99`,
      borderRight: `${size * 0.04}px solid ${hairColor}99`,
    },
    "spiky-blue": {
      top: -size * 0.34,
      left: "8%",
      width: "84%",
      height: size * 0.55,
      clipPath: "polygon(10% 100%,0 20%,25% 65%,35% 5%,50% 70%,65% 5%,75% 65%,100% 20%,90% 100%)",
      background: hairColor,
    },
  };
  const hd = hairDisplay[hair] || hairDisplay["short-dark"];
  const noseSz = Math.max(3, size * 0.05);
  return (
    <div style={{ width: size, height: size, position: "relative", display: "inline-block" }}>
      {/* Hair */}
      <div style={{ position: "absolute", zIndex: 0, ...hd }} />
      {/* Face */}
      <div
        style={{
          width: size,
          height: size,
          background: skin,
          position: "relative",
          zIndex: 1,
          ...(faceStyles[face] || {}),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          boxShadow: `0 3px 14px rgba(0,0,0,0.5),inset 0 -${size * 0.04}px ${size * 0.06}px rgba(0,0,0,0.12)`,
        }}
      >
        {/* Ears */}
        <div
          style={{
            position: "absolute",
            left: -size * 0.06,
            top: "38%",
            width: size * 0.12,
            height: size * 0.16,
            background: skin,
            borderRadius: "50%",
            boxShadow: `inset ${size * 0.02}px 0 ${size * 0.02}px rgba(0,0,0,0.15)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            right: -size * 0.06,
            top: "38%",
            width: size * 0.12,
            height: size * 0.16,
            background: skin,
            borderRadius: "50%",
            boxShadow: `inset -${size * 0.02}px 0 ${size * 0.02}px rgba(0,0,0,0.15)`,
          }}
        />
        {/* Eyes */}
        <div
          style={{
            fontSize: size * 0.2,
            marginBottom: size * 0.02,
            letterSpacing: size * 0.05,
            lineHeight: 1,
          }}
        >
          {eyes}
        </div>
        {/* Nose */}
        <div
          style={{
            width: noseSz,
            height: noseSz * 1.2,
            borderRadius: "50%",
            background: "rgba(0,0,0,0.18)",
            marginBottom: size * 0.04,
          }}
        />
        {/* Mouth */}
        <div
          style={{
            width: size * 0.32,
            height: size * 0.07,
            borderRadius: "0 0 50% 50%",
            background: "rgba(0,0,0,0.25)",
          }}
        />
      </div>
    </div>
  );
}
