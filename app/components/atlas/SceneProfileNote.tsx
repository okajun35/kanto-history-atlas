const SCENE_PROFILE_NOTE = "部隊の位置と高さは想定です。地形は現代の数値標高モデル（国土地理院）で、高さを強調して描いています。切通の道は後の時代に掘り下げられた所があり、浜や崖も地震などで変わっています。当時の高さとは同じではありません。";

export default function SceneProfileNote() {
  return <p className="scene-profile-note">{SCENE_PROFILE_NOTE}</p>;
}
