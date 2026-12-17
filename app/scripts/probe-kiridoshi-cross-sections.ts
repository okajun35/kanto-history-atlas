import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createCurlFallbackBinaryFetcher } from "../lib/terrain/curlBinaryFetch";
import { createCachedGsiDemTileFetcher } from "../lib/terrain/demTileCache";
import { bilinearElevationAtLonLat, collectRequiredTileCoords } from "../lib/terrain/elevationSampling";
import { vincentyDirect } from "../lib/terrain/geodesy";
import { probeKiridoshiOrientations, renderKiridoshiProbeMarkdown, type KiridoshiProbeSiteResult } from "../lib/terrain/kiridoshiProbe";
import { fetchTileGrids } from "../lib/terrain/profileOutput";
import { validateTerrainDatasets } from "../lib/terrain/terrainDatasets";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedPath = path.join(appRoot, "data", "seed", "kamakura.json");
const datasetsPath = path.join(appRoot, "data", "terrain", "datasets.json");
const cacheDir = path.join(appRoot, "data-src", "dem-cache", "gsi-dem5a");
const outputPath = path.resolve(appRoot, "..", "tmp", "k3-kiridoshi-probe.md");
const definitionsOutputPath = path.resolve(appRoot, "..", "tmp", "k3-kiridoshi-profile-definitions.json");
const radiusM = 150;
const sampleIntervalM = 5;
const azimuthStepDeg = 15;

function tileKey(z: number, x: number, y: number): string {
  return `${z}/${x}/${y}`;
}

function directPoint(lon: number, lat: number, bearingDeg: number, distanceM: number, ellipsoid: Parameters<typeof vincentyDirect>[3]): [number, number] {
  const point = vincentyDirect([lon, lat], distanceM, bearingDeg, ellipsoid);
  return [point.lon, point.lat];
}

async function main(): Promise<void> {
  const seed = JSON.parse(readFileSync(seedPath, "utf8")) as {
    sites: Array<{ slug: string; name: string; site_type: string; lon: number; lat: number }>;
  };
  const datasetInput = JSON.parse(readFileSync(datasetsPath, "utf8")) as unknown;
  const datasets = validateTerrainDatasets(datasetInput);
  if (!datasets.ok) throw new Error("地形データセット定義の検証に失敗しました");
  const dataset = datasets.data.datasets.find((candidate) => candidate.id === "gsi-dem5a");
  if (!dataset) throw new Error("gsi-dem5a が datasets.json にありません");
  const sites = seed.sites.filter((site) => site.site_type === "kiridoshi");
  if (sites.length === 0) throw new Error("site_type=kiridoshi の地点がありません");

  const positions: [number, number][] = [];
  for (const site of sites) {
    positions.push([site.lon, site.lat]);
    for (let azimuthDeg = 0; azimuthDeg < 360; azimuthDeg += azimuthStepDeg) {
      for (const sign of [1, -1] as const) {
        const bearingDeg = sign === 1 ? azimuthDeg : (azimuthDeg + 180) % 360;
        for (let distanceM = sampleIntervalM; distanceM <= radiusM; distanceM += sampleIntervalM) {
          positions.push(directPoint(site.lon, site.lat, bearingDeg, distanceM, dataset.ellipsoid));
        }
      }
    }
  }
  const coords = collectRequiredTileCoords(positions, dataset.text_zoom, 256);
  const fetchTile = createCachedGsiDemTileFetcher({ cacheDir, dataset, fetchBinary: createCurlFallbackBinaryFetcher() });
  const tileGrids = await fetchTileGrids(coords, fetchTile, { concurrency: 2, retries: 1 });
  const sampleElevation = (lon: number, lat: number) =>
    bilinearElevationAtLonLat(lon, lat, dataset.text_zoom, 256, (z, x, y) => {
      const key = tileKey(z, x, y);
      return tileGrids.has(key) ? (tileGrids.get(key) ?? null) : null;
    });

  const results: KiridoshiProbeSiteResult[] = sites.map((site) => {
    const centerElevation = sampleElevation(site.lon, site.lat);
    const probe = probeKiridoshiOrientations({
      centerElevation,
      radiusM,
      sampleIntervalM,
      azimuthStepDeg,
      sampleOffset: (azimuthDeg, signedDistanceM) => {
        const bearingDeg = signedDistanceM >= 0 ? azimuthDeg : (azimuthDeg + 180) % 360;
        const [lon, lat] = directPoint(site.lon, site.lat, bearingDeg, Math.abs(signedDistanceM), dataset.ellipsoid);
        return sampleElevation(lon, lat);
      },
    });
    const selected = probe.selected;
    const geometry = selected
      ? [
          directPoint(site.lon, site.lat, (selected.azimuth_deg + 180) % 360, radiusM, dataset.ellipsoid),
          directPoint(site.lon, site.lat, selected.azimuth_deg, radiusM, dataset.ellipsoid),
        ]
      : null;
    return {
      slug: site.slug,
      name: site.name,
      lon: site.lon,
      lat: site.lat,
      center_elevation_m: probe.center_elevation_m,
      selected_azimuth_deg: selected?.azimuth_deg ?? null,
      score_m: selected?.score_m ?? null,
      forward: selected?.forward ?? null,
      backward: selected?.backward ?? null,
      geometry,
      reason: probe.reason,
    };
  });

  const profileDefinitions = results.flatMap((result) => {
    if (!result.geometry || result.selected_azimuth_deg === null) return [];
    const baseSlug = result.slug.replace(/^kiridoshi-/, "");
    return [
      {
        slug: `kiridoshi-${baseSlug}-cross-section`,
        region_slug: "kamakura",
        mode: "cross_section",
        road_slug: null,
        name: {
          ja: `${result.name} 横断断面`,
          en: `${result.name} cross-section`,
        },
        description: {
          ja: `${result.name}の代表点を中心に、現代の DEM5A から機械的に決めた方位（${result.selected_azimuth_deg}度）の両側約150 mを結ぶ暫定の分析線です。切通の道筋そのものや当時の地形を示すものではありません。地点の座標は代表点・推定点で、線の向きは現代の地形だけから決めています。`,
          en: `A provisional analytical line extending about 150 m on both sides of the representative point for ${result.name}, with the direction mechanically selected from modern DEM5A. It is not the kiridoshi road itself and does not show the medieval terrain. The site coordinate is a representative or estimated point.`,
        },
        keywords: ["切通", "横断面", "鎌倉"],
        geometry: result.geometry.map((point) => point.map((value) => Number(value.toFixed(7)))),
        dataset_id: "gsi-dem5a",
        sampling_interval_m: sampleIntervalM,
      },
    ];
  });

  mkdirSync(path.dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, renderKiridoshiProbeMarkdown(results), "utf8");
  writeFileSync(definitionsOutputPath, `${JSON.stringify(profileDefinitions, null, 2)}\n`, "utf8");
  console.log(`generated ${path.relative(appRoot, outputPath)}`);
  console.log(`generated ${path.relative(appRoot, definitionsOutputPath)}`);
  for (const result of results) {
    console.log(
      `${result.slug}: center=${result.center_elevation_m?.toFixed(1) ?? "-"}m azimuth=${result.selected_azimuth_deg ?? "-"} score=${result.score_m?.toFixed(1) ?? "-"}m ${result.reason ?? "ok"}`,
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
