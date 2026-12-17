export interface KiridoshiProbeSideSummary {
  max_distance_m: number | null;
  max_elevation_m: number | null;
  max_elevation_diff_m: number | null;
  near_mean_elevation_diff_m: number | null;
  near_max_elevation_diff_m: number | null;
  missing_count: number;
  valid_count: number;
  sample_count: number;
}

export interface KiridoshiProbeDirectionResult {
  azimuth_deg: number;
  forward: KiridoshiProbeSideSummary;
  backward: KiridoshiProbeSideSummary;
  score_m: number | null;
}

export interface KiridoshiOrientationProbeResult {
  center_elevation_m: number | null;
  directions: KiridoshiProbeDirectionResult[];
  selected: KiridoshiProbeDirectionResult | null;
  reason: string | null;
}

export interface KiridoshiProbeSiteResult {
  slug: string;
  name: string;
  lon: number;
  lat: number;
  center_elevation_m: number | null;
  selected_azimuth_deg: number | null;
  score_m: number | null;
  forward: KiridoshiProbeSideSummary | null;
  backward: KiridoshiProbeSideSummary | null;
  geometry: [number, number][] | null;
  reason: string | null;
}

function summarizeSide(
  azimuthDeg: number,
  sign: 1 | -1,
  radiusM: number,
  sampleIntervalM: number,
  selectionDistanceM: number,
  centerElevationM: number,
  sampleOffset: (azimuthDeg: number, signedDistanceM: number) => number | null,
): KiridoshiProbeSideSummary {
  let maxDistanceM: number | null = null;
  let maxElevationM: number | null = null;
  let missingCount = 0;
  let validCount = 0;
  let sampleCount = 0;
  const nearDiffs: number[] = [];
  for (let distanceM = sampleIntervalM; distanceM <= radiusM; distanceM += sampleIntervalM) {
    sampleCount += 1;
    const elevation = sampleOffset(azimuthDeg, sign * distanceM);
    if (elevation === null) {
      missingCount += 1;
      continue;
    }
    validCount += 1;
    const diff = elevation - centerElevationM;
    if (distanceM <= selectionDistanceM) nearDiffs.push(diff);
    if (maxElevationM === null || diff > maxElevationM - centerElevationM) {
      maxElevationM = elevation;
      maxDistanceM = distanceM;
    }
  }
  return {
    max_distance_m: maxDistanceM,
    max_elevation_m: maxElevationM,
    max_elevation_diff_m: maxElevationM === null ? null : maxElevationM - centerElevationM,
    near_mean_elevation_diff_m:
      nearDiffs.length === 0 ? null : nearDiffs.reduce((sum, value) => sum + value, 0) / nearDiffs.length,
    near_max_elevation_diff_m: nearDiffs.length === 0 ? null : Math.max(...nearDiffs),
    missing_count: missingCount,
    valid_count: validCount,
    sample_count: sampleCount,
  };
}

function directionCompare(left: KiridoshiProbeDirectionResult, right: KiridoshiProbeDirectionResult): number {
  const leftScore = left.score_m ?? Number.NEGATIVE_INFINITY;
  const rightScore = right.score_m ?? Number.NEGATIVE_INFINITY;
  if (leftScore !== rightScore) return rightScore - leftScore;
  const leftSum = (left.forward.near_mean_elevation_diff_m ?? 0) + (left.backward.near_mean_elevation_diff_m ?? 0);
  const rightSum = (right.forward.near_mean_elevation_diff_m ?? 0) + (right.backward.near_mean_elevation_diff_m ?? 0);
  if (leftSum !== rightSum) return rightSum - leftSum;
  const leftMissing = left.forward.missing_count + left.backward.missing_count;
  const rightMissing = right.forward.missing_count + right.backward.missing_count;
  if (leftMissing !== rightMissing) return leftMissing - rightMissing;
  return left.azimuth_deg - right.azimuth_deg;
}

export function probeKiridoshiOrientations(options: {
  centerElevation: number | null;
  sampleOffset: (azimuthDeg: number, signedDistanceM: number) => number | null;
  azimuthStepDeg?: number;
  radiusM?: number;
  sampleIntervalM?: number;
  selectionDistanceM?: number;
}): KiridoshiOrientationProbeResult {
  const azimuthStepDeg = options.azimuthStepDeg ?? 15;
  const radiusM = options.radiusM ?? 150;
  const sampleIntervalM = options.sampleIntervalM ?? 5;
  const selectionDistanceM = options.selectionDistanceM ?? 50;
  if (!Number.isFinite(azimuthStepDeg) || azimuthStepDeg <= 0 || 360 % azimuthStepDeg !== 0) {
    throw new Error("azimuthStepDeg は 360 を割り切る正の数にしてください");
  }
  if (!Number.isFinite(radiusM) || !Number.isFinite(sampleIntervalM) || radiusM <= 0 || sampleIntervalM <= 0) {
    throw new Error("radiusM と sampleIntervalM は正の数にしてください");
  }
  if (!Number.isFinite(selectionDistanceM) || selectionDistanceM <= 0 || selectionDistanceM > radiusM) {
    throw new Error("selectionDistanceM は 0 より大きく radiusM 以下にしてください");
  }
  if (options.centerElevation === null) {
    return {
      center_elevation_m: null,
      directions: [],
      selected: null,
      reason: "中心点の標高が欠測です",
    };
  }

  const directions: KiridoshiProbeDirectionResult[] = [];
  for (let azimuthDeg = 0; azimuthDeg < 360; azimuthDeg += azimuthStepDeg) {
    const forward = summarizeSide(azimuthDeg, 1, radiusM, sampleIntervalM, selectionDistanceM, options.centerElevation, options.sampleOffset);
    const backward = summarizeSide(azimuthDeg, -1, radiusM, sampleIntervalM, selectionDistanceM, options.centerElevation, options.sampleOffset);
    const forwardDiff = forward.near_mean_elevation_diff_m;
    const backwardDiff = backward.near_mean_elevation_diff_m;
    directions.push({
      azimuth_deg: azimuthDeg,
      forward,
      backward,
      score_m: forwardDiff === null || backwardDiff === null ? null : Math.min(forwardDiff, backwardDiff),
    });
  }

  const candidates = directions.filter(
    (direction) =>
      direction.score_m !== null &&
      direction.score_m > 0 &&
      (direction.forward.near_max_elevation_diff_m ?? 0) > 2 &&
      (direction.backward.near_max_elevation_diff_m ?? 0) > 2,
  );
  if (candidates.length === 0) {
    return {
      center_elevation_m: options.centerElevation,
      directions,
      selected: null,
      reason: "中心に近い両側が中心より高くなる 15 度方位が見つかりませんでした",
    };
  }
  const selected = [...candidates].sort(directionCompare)[0];
  return { center_elevation_m: options.centerElevation, directions, selected, reason: null };
}

function rounded(value: number | null): string {
  return value === null ? "-" : value.toFixed(1);
}

function sideCell(side: KiridoshiProbeSideSummary | null): string {
  if (!side || side.max_elevation_diff_m === null) return "-";
  return `${side.max_elevation_diff_m.toFixed(1)}（${side.max_distance_m ?? "-"} m）`;
}

export function renderKiridoshiProbeMarkdown(results: readonly KiridoshiProbeSiteResult[]): string {
  const profiled = results.filter((result) => result.geometry !== null);
  const skipped = results.filter((result) => result.geometry === null);
  const lines = [
    "# 鎌倉七口の切通 横断面の方位調査（DEM5A）",
    "",
    "## 結果の概要",
    "",
    `- 横断面を作った地点（${profiled.length}）: ${profiled.map((result) => result.name).join("、")}`,
    skipped.length === 0
      ? "- 横断面を作らなかった地点: なし"
      : `- 横断面を作らなかった地点（${skipped.length}）: ${skipped.map((result) => `${result.name}（${result.reason ?? "理由不明"}）`).join("、")}`,
    "",
    "## 再実行",
    "",
    "- `app/` で `npx tsx scripts/probe-kiridoshi-cross-sections.ts` を実行すると、この表と `tmp/k3-kiridoshi-profile-definitions.json` を再生成します。DEM5A タイルは `app/data-src/dem-cache/gsi-dem5a/` を使い、無いものだけ取得します。",
    "",
    "## 方法",
    "",
    "- 各切通の代表点を中心に、北を 0 度とする 15 度ごとの方位（0〜345 度）について、中心から両側 150 m まで 5 m 間隔で現代の DEM5A の標高を双線形補間で読みました。",
    "- 各方位について、中心から 50 m までの両側について、中心との標高差の平均を求め、その小さい方をスコアとしました。両側の平均が正で、50 m 以内に 2 m を超える高まりがある方位だけを候補にし、スコアが最大の方位を選びました。同点なら両側の平均の合計が大きい方位、欠測が少ない方位、方位角が小さいものの順に決めました。表の高さ差は両側 150 m までの最大値です。",
    "- これは現代の DEM から機械的に決めた暫定の分析線で、切通の道筋そのものや中世の地形を示すものではありません。点は史跡の代表点・推定点です。DEM5A の高さ精度（標準偏差）は、格子内に航空レーザ計測点がある場合 0.3 m 以内、ない場合 2.0 m 以内と国土地理院が説明しています。",
    "- 欠測は 0 m にせず除外して数えました。各方位の欠測数の母数は両側合計 60 点です。",
    "",
    "| 地点 | 中心標高 (m) | 選定方位 (度) | 選定スコア (m) | 方位側の最大差 (m) | 反対側の最大差 (m) | 欠測 | 判定 |",
    "|---|---:|---:|---:|---:|---:|---:|---|",
  ];
  for (const result of results) {
    const missing = (result.forward?.missing_count ?? 0) + (result.backward?.missing_count ?? 0);
    lines.push(
      `| ${result.name}（\`${result.slug}\`） | ${rounded(result.center_elevation_m)} | ${result.selected_azimuth_deg ?? "-"} | ${rounded(result.score_m)} | ${sideCell(result.forward)} | ${sideCell(result.backward)} | ${missing}/60 | ${result.reason ?? "断面あり"} |`,
    );
  }
  lines.push("", "## 断面の分析線", "", "断面を作った地点の端点は、中心から選定方位へ 150 m、反対方位へ 150 m の点です。`profiles.json` には反対方位側から選定方位側へ向かう順に書きました。", "");
  for (const result of results) {
    if (!result.geometry) continue;
    const [[startLon, startLat], [endLon, endLat]] = result.geometry;
    lines.push(`- ${result.name}（\`${result.slug}\`）: [${startLon.toFixed(7)}, ${startLat.toFixed(7)}] → [${endLon.toFixed(7)}, ${endLat.toFixed(7)}]`);
  }
  lines.push("");
  return `${lines.join("\n")}\n`;
}
