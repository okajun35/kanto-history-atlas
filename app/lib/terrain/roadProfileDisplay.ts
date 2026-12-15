import type { RoadSegmentOrigin } from "../seed/schema";

export function roadOriginLabel(origin: RoadSegmentOrigin): string {
  if (origin.kind === "dataset_extract") {
    return `ROIS-DS 江戸主要街道データセット ${origin.feature} の頂点 ${origin.vertex_range[0]}〜${origin.vertex_range[1]}`;
  }
  return origin.note;
}

export function routeCertaintyNote(certainty: "confirmed" | "estimated" | "disputed"): string {
  if (certainty === "confirmed") return "位置は出典（出どころ）に基づきます";
  if (certainty === "estimated") return "推定を含む区間です。位置・経路は確定していません";
  return "諸説ある区間です";
}
