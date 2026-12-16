import { AvatarPreview } from "./Avatar";

// ══════════════════════════════════════════════════════════════════════
//  AVATAR DISPLAY helper
// ══════════════════════════════════════════════════════════════════════
export function ProfileAvatar({ profile, size = 32 }) {
  if (!profile) return null;
  if (profile.avatarData?.type === "built") {
    return (
      <AvatarPreview
        hair={profile.avatarData.hair}
        face={profile.avatarData.face}
        skin={profile.avatarData.skin}
        hairColor={profile.avatarData.hairColor}
        eyes={profile.avatarData.eyes}
        size={size}
      />
    );
  }
  return <span style={{ fontSize: Math.round(size * 0.75) + "px" }}>{profile.avatar}</span>;
}
