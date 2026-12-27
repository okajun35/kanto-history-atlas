import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import regionsJson from "../../../data/regions.json";
import terrainProfilesJson from "../../../data/terrain/profiles.json";
import { currentSceneHighlights } from "../../chapterScene";
import { validateRegionRegistry } from "../../history/regions";
import { buildHighlightedSitesFeatureCollection, buildSitesFeatureCollection } from "../../scenarioGeojson";
import { interpolateElevationAtDistance } from "../../sceneProfiles";
import type { SeedDataInput } from "../schema";
import { validateSeedData } from "../validate";

const regionValidation = validateRegionRegistry(regionsJson);
if (!regionValidation.ok) throw new Error("regions.json must be valid for kamakura seed tests");

type TerrainProfileDefinitionJson = {
  slug: string;
  region_slug: string;
  mode: "cross_section" | "route";
  geometry?: [number, number][];
};

const kamakuraProfiles = (terrainProfilesJson.profiles as unknown as readonly TerrainProfileDefinitionJson[])
  .filter((profile) => profile.region_slug === "kamakura")
  .map((profile) => ({
    slug: profile.slug,
    region_slug: profile.region_slug,
    generated: true,
    mode: profile.mode,
    geometry: profile.geometry,
  }));
const kamakuraRadials = [
  { slug: "kamakura-radial-tsurugaoka", region_slug: "kamakura" },
  { slug: "kamakura-radial-okura", region_slug: "kamakura" },
];

function loadKamakuraSeed(): SeedDataInput {
  return JSON.parse(readFileSync(path.resolve(__dirname, "../../../data/seed/kamakura.json"), "utf8")) as SeedDataInput;
}

function loadGeoJsonFeature(fileName: string, featureIndex: number) {
  const inputDir = path.resolve(__dirname, "../../../../tmp/kamakura-input");
  const geojson = JSON.parse(readFileSync(path.join(inputDir, fileName), "utf8")) as {
    features: Array<{ geometry: { coordinates: [number, number] }; properties: Record<string, unknown> }>;
  };
  return geojson.features[featureIndex];
}



function kiridoshiRoundedMeasurements(profileSlug: string): { center: number; diffs: [number, number] } {
  const output = JSON.parse(
    readFileSync(path.resolve(__dirname, `../../../public/data/terrain/profiles/${profileSlug}.json`), "utf8"),
  ) as {
    samples: Array<{ d_m: number; elev_m: number | null }>;
  };
  const validSamples = output.samples.filter((sample) => sample.elev_m !== null) as Array<{ d_m: number; elev_m: number }>;
  const center = validSamples.reduce((nearest, sample) =>
    Math.abs(sample.d_m - 150) < Math.abs(nearest.d_m - 150) ? sample : nearest,
  );
  const startSide = validSamples.filter((sample) => sample.d_m < center.d_m);
  const endSide = validSamples.filter((sample) => sample.d_m > center.d_m);
  const diffs = [startSide, endSide].map((side) => Math.round(Math.max(...side.map((sample) => sample.elev_m)) - center.elev_m));
  return { center: Math.round(center.elev_m), diffs: diffs.sort((left, right) => left - right) as [number, number] };
}

function loadTerrainProfileOutput(profileSlug: string): {
  samples: Array<{ d_m: number; elev_m: number | null }>;
  statistics: { total_length_m: number };
} {
  return JSON.parse(
    readFileSync(path.resolve(__dirname, `../../../public/data/terrain/profiles/${profileSlug}.json`), "utf8"),
  ) as {
    samples: Array<{ d_m: number; elev_m: number | null }>;
    statistics: { total_length_m: number };
  };
}

const coordinateExpectations: Array<[string, string, number]> = [
  ["tsurugaoka-hachimangu", "kamakura-_93_Shrine.geojson", 0],
  ["okura-bakufu-monument", "kamakura-_95_monument.geojson", 17],
  ["wakamiya-oji-dankazura-monument", "kamakura-_95_monument.geojson", 44],
  ["yuigahama", "kamakura-_100_Landscape.geojson", 66],
  ["inamuragasaki-monument", "kamakura-_95_monument.geojson", 8],
  ["kiridoshi-kobukurozaka", "kamakura-91-NamePlace.geojson", 5],
  ["kiridoshi-asaina", "kamakura-91-NamePlace.geojson", 6],
  ["kiridoshi-nagoe", "kamakura-91-NamePlace.geojson", 7],
  ["kiridoshi-kamegayatsu", "kamakura-91-NamePlace.geojson", 8],
  ["kiridoshi-kewaizaka", "kamakura-91-NamePlace.geojson", 9],
  ["kiridoshi-daibutsu", "kamakura-91-NamePlace.geojson", 10],
  ["kiridoshi-gokurakuji", "kamakura-91-NamePlace.geojson", 11],
  ["yui-wakamiya", "kamakura-_93_Shrine.geojson", 12],
  ["jufukuji", "kamakura-91-NamePlace.geojson", 35],
  ["wakaejima-monument", "kamakura-_95_monument.geojson", 81],
  ["toshoji-ato", "kamakura-94-Remains.geojson", 0],
  ["suzaki-battlefield-monument", "kamakura-_95_monument.geojson", 34],
];

describe("data/seed/kamakura.json", () => {
  it("鎌倉地域の検証を通る published シナリオである", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    expect(result).toMatchObject({ ok: true, errors: [] });
    if (!result.ok) throw new Error("kamakura seed must validate");

    expect(result.data.scenario).toMatchObject({
      slug: "kamakura-natural-fortress",
      region_slug: "kamakura",
      publish_status: "published",
      start_year: 1063,
      end_year: 1333,
    });
    expect(result.data.steps).toHaveLength(6);
    expect(result.data.sites.every((site) => site.publish_status === "published")).toBe(true);
    expect(result.data.events.every((event) => event.publish_status === "published")).toBe(true);
  });

  it("章 K01〜K06、決定済みの display_year と event_slug を持つ", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);

    expect(result.data.steps.map((step) => [step.slug, step.display_year, step.event_slug])).toEqual([
      ["kamakura-before-yoritomo", 1063, "yoriyoshi-yui-gou-1063"],
      ["kamakura-1180", 1180, "okura-gosho-1180"],
      ["natural-fortress", 1180, null],
      ["city-development", 1241, "rokuura-road-1241"],
      ["fall-1333", 1333, "nitta-attack-1333"],
      ["limits-of-terrain", 1333, "kamakura-bakufu-falls-1333"],
    ]);
  });

  it("史跡座標が鎌倉なびマップ GeoJSON の対応する地物と一致する", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);
    const sitesBySlug = new Map(result.data.sites.map((site) => [site.slug, site]));

    for (const [siteSlug, fileName, featureIndex] of coordinateExpectations) {
      const site = sitesBySlug.get(siteSlug);
      expect(site, `${siteSlug} must exist`).toBeDefined();
      const feature = loadGeoJsonFeature(fileName, featureIndex);
      expect(feature, `${fileName} features[${featureIndex}]`).toBeDefined();
      expect([site?.lon, site?.lat]).toEqual(feature.geometry.coordinates);
    }
  });

  it("碑の点は monument、代表点は estimated とし、範囲を示さない説明にする", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);
    const sitesBySlug = new Map(result.data.sites.map((site) => [site.slug, site]));

    for (const slug of [
      "okura-bakufu-monument",
      "wakamiya-oji-dankazura-monument",
      "inamuragasaki-monument",
      "wakaejima-monument",
    ]) {
      expect(sitesBySlug.get(slug)?.location_basis).toBe("monument");
      expect(sitesBySlug.get(slug)?.description).toContain("碑");
    }
    for (const slug of ["yuigahama", "yui-wakamiya", "jufukuji", "kiridoshi-gokurakuji"]) {
      expect(sitesBySlug.get(slug)?.location_basis).toBe("estimated");
    }
    expect(sitesBySlug.get("kiridoshi-gokurakuji")?.description).toContain("国史跡ではなく");
  });

  it("日付は year 精度で、和暦の月日は japanese_date に入れ、換算は claim に留める", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);

    expect(result.data.events.every((event) => event.date_precision === "year")).toBe(true);
    expect(result.data.events.every((event) => /^\d{4}$/.test(event.start_date))).toBe(true);
    const rokuura = result.data.events.find((event) => event.slug === "rokuura-road-1241");
    expect(rokuura).toMatchObject({ start_date: "1241", japanese_date: expect.stringContaining("仁治元年11月30日") });
    expect(
      result.data.claims.some(
        (claim) =>
          claim.entity_type === "event" &&
          claim.entity_slug === "rokuura-road-1241" &&
          claim.source_slug === "naoj-koyomi-caldb" &&
          claim.aspect === "date" &&
          claim.assertion.includes("1241年1月13日"),
      ),
    ).toBe(true);
  });

  it("照合用の吾妻鏡 Wikisource を出典に入れない", () => {
    const seed = loadKamakuraSeed();
    expect(seed.sources.some((source) => source.slug === "azuma-wikisource")).toBe(false);
    expect(seed.claims.some((claim) => claim.source_slug === "azuma-wikisource")).toBe(false);
  });

  it("city-development に切通横断面と DEM5A の実測値を持ち、数値は生成済み断面と一致する", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);
    const step = result.data.steps.find((candidate) => candidate.slug === "city-development");
    expect(step?.profile_slugs).toEqual([
      "kamakura-ns",
      "kiridoshi-kobukurozaka-cross-section",
      "kiridoshi-asaina-cross-section",
      "kiridoshi-kamegayatsu-cross-section",
      "kiridoshi-kewaizaka-cross-section",
      "kiridoshi-daibutsu-cross-section",
      "kiridoshi-gokurakuji-cross-section",
    ]);
    expect(step?.profile_slugs).not.toContain("kiridoshi-nagoe-cross-section");

    const expectedMeasurements: Record<string, { center: number; diffs: [number, number] }> = {
      "kiridoshi-kobukurozaka-cross-section": { center: 28, diffs: [21, 25] },
      "kiridoshi-asaina-cross-section": { center: 65, diffs: [37, 57] },
      "kiridoshi-kamegayatsu-cross-section": { center: 52, diffs: [18, 20] },
      "kiridoshi-kewaizaka-cross-section": { center: 46, diffs: [23, 27] },
      "kiridoshi-daibutsu-cross-section": { center: 55, diffs: [6, 18] },
      "kiridoshi-gokurakuji-cross-section": { center: 13, diffs: [17, 42] },
    };
    for (const [slug, expected] of Object.entries(expectedMeasurements)) {
      expect(kiridoshiRoundedMeasurements(slug), slug).toEqual(expected);
      const claim = result.data.claims.find((candidate) => candidate.profile_slug === slug);
      expect(claim?.assertion, slug).toContain(`標高は約${expected.center} m`);
    }
    expect(step?.narrative?.terrain).toContain("朝夷奈切通で約37 m・約57 m");
    expect(step?.narrative?.terrain).toContain("巨福呂坂で約21 m・約25 m");
    expect(step?.narrative?.terrain).toContain("亀ヶ谷坂で約18 m・約20 m");
    expect(step?.narrative?.terrain).toContain("仮粧坂で約23 m・約27 m");
    expect(step?.narrative?.terrain).toContain("大仏切通で約6 m・約18 m");
    expect(step?.narrative?.terrain).toContain("極楽寺切通で約17 m・約42 m");
    expect(step?.narrative?.terrain).toContain("名越切通の点は中心に近い両側がそろって高くならず");
    expect(step?.narrative?.terrain).not.toContain("切通に沿った断面は今回作っていない");
  });

  it("fall-1333 に三方の口の下位出来事・横断面・4地点の強調ラベルを持つ", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);
    const eventsBySlug = new Map(result.data.events.map((event) => [event.slug, event]));
    for (const slug of ["gokuraku-front-1333", "kobukurozaka-front-1333", "kewaizaka-front-1333"]) {
      expect(eventsBySlug.get(slug)).toMatchObject({
        start_date: "1333",
        date_precision: "year",
        publish_status: "published",
        parent_event_slug: "nitta-attack-1333",
      });
    }
    expect(eventsBySlug.get("gokuraku-front-1333")?.site_slug).toBe("kiridoshi-gokurakuji");
    expect(eventsBySlug.get("kobukurozaka-front-1333")?.site_slug).toBe("kiridoshi-kobukurozaka");
    expect(eventsBySlug.get("kewaizaka-front-1333")?.site_slug).toBe("kiridoshi-kewaizaka");

    const step = result.data.steps.find((candidate) => candidate.slug === "fall-1333");
    expect(step?.profile_slugs).toEqual([
      "kiridoshi-gokurakuji-cross-section",
      "kiridoshi-kobukurozaka-cross-section",
      "kiridoshi-kewaizaka-cross-section",
    ]);
    expect(step?.highlighted_sites).toEqual([
      { site_slug: "kiridoshi-gokurakuji", label: "5月18〜21日\n大館宗氏・江田行義（太平記）" },
      { site_slug: "kiridoshi-kobukurozaka", label: "5月18〜22日\n太平記：堀口貞満・大島守之\n碑：州崎口" },
      { site_slug: "kiridoshi-kewaizaka", label: "5月18〜22日\n義貞・義助（太平記）" },
      { site_slug: "inamuragasaki-monument", label: "義貞の徒渉（伝承）\n18日〈梅松論〉／21日夜〈太平記〉" },
    ]);
    expect(step?.narrative?.terrain).toContain("極楽寺切通は150 m以内の両側に約17 m・約42 m");
    expect(step?.narrative?.terrain).toContain("巨福呂坂は約21 m・約25 m");
    expect(step?.narrative?.terrain).toContain("仮粧坂は約23 m・約27 m");
    expect(step?.narrative?.evidence).toContain("堀口貞満・大島守之を巨福呂坂");
    expect(step?.narrative?.evidence).toContain("州崎口から攻めた");
    expect(step?.narrative?.interpretation).toContain("行軍経路は描かない");
  });

  it("fall-1333 に 11 コマのシーンを持ち、第1コマの予想候補は 8 件である", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);
    const step = result.data.steps.find((candidate) => candidate.slug === "fall-1333");

    expect(step?.scene?.beats).toHaveLength(11);
    expect(step?.scene?.beats.map((beat) => beat.label)).toEqual([
      "1333年5月",
      "関戸で三手に分かれる",
      "5月18日 三方から",
      "5月18〜22日 『梅松論』",
      "5月18〜19日",
      "5月21日夜半 稲村ヶ崎",
      "5月22日 浜の合戦",
      "峰から見下ろす",
      "5月22日 東勝寺",
      "数を地形で確かめる",
      "なぜ守りきれなかったのか",
    ]);
    expect(step?.scene?.beats[0].guess?.candidate_site_slugs).toEqual([
      "kiridoshi-asaina",
      "kiridoshi-nagoe",
      "kiridoshi-kobukurozaka",
      "kiridoshi-kamegayatsu",
      "kiridoshi-kewaizaka",
      "kiridoshi-daibutsu",
      "kiridoshi-gokurakuji",
      "inamuragasaki-monument",
    ]);
    expect(step?.scene?.beats[2].reveal?.label).toBe("『太平記』の三方");
    expect(step?.scene?.beats[3].reveal?.label).toBe("『梅松論』が挙げる口");
    expect(step?.scene?.beats.filter((beat) => beat.map_items !== undefined)).toHaveLength(8);
  });

  it("fall-1333 の 11 コマすべてに narration があり、音声ファイルが public 配下に実在する", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);
    const step = result.data.steps.find((candidate) => candidate.slug === "fall-1333");
    if (!step?.scene) throw new Error("fall-1333 scene missing");

    expect(step.scene.beats).toHaveLength(11);
    for (const [beatIndex, beat] of step.scene.beats.entries()) {
      const narration = beat.narration;
      expect(narration, `beat ${beatIndex + 1} must have narration`).toBeDefined();
      expect(narration?.audio_src).toMatch(/^\/audio\/scenes\/[a-z0-9/_-]+\.mp3$/);
      expect(narration?.duration_s).toBeGreaterThan(0);
      expect(narration?.duration_s).toBeLessThanOrEqual(120);
      const audioPath = path.resolve(__dirname, "../../../public", narration?.audio_src.replace(/^\//, "") ?? "");
      expect(existsSync(audioPath), `${narration?.audio_src} must exist`).toBe(true);
    }
  });

  it("fall-1333 の 11 コマすべてに reading があり、6コマ目と9コマ目に新しい断面を持つ", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);
    const step = result.data.steps.find((candidate) => candidate.slug === "fall-1333");
    if (!step?.scene) throw new Error("fall-1333 scene missing");

    expect(step.scene.beats).toHaveLength(11);
    for (const beat of step.scene.beats) {
      expect(beat.reading?.text.length).toBeGreaterThan(0);
      expect(beat.reading?.source_slugs.length).toBeGreaterThan(0);
      expect(beat.reading?.claim_ids.every((claimId) => /^K[CH]\d+-\d{2}$/u.test(claimId))).toBe(true);
    }

    const sixthBeat = step.scene.beats[5];
    const ryozen = sixthBeat.profiles?.find((profile) => profile.profile_slug === "kamakura-ryozen-gokurakuji-section");
    if (!ryozen) throw new Error("kamakura-ryozen-gokurakuji-section missing");
    expect(ryozen.ranges?.length).toBeGreaterThan(0);
    expect(ryozen.battles?.length).toBeGreaterThan(0);
    const ryozenOutput = loadTerrainProfileOutput(ryozen.profile_slug);
    for (const distanceM of [
      ...(ryozen.ranges ?? []).flatMap((range) => [range.start_d_m, range.end_d_m]),
      ...(ryozen.battles ?? []).map((battle) => battle.d_m),
    ]) {
      expect(distanceM).toBeGreaterThanOrEqual(0);
      expect(distanceM).toBeLessThanOrEqual(ryozenOutput.statistics.total_length_m);
    }

    const ninthBeat = step.scene.beats[8];
    const toshoji = ninthBeat.profiles?.find((profile) => profile.profile_slug === "kamakura-toshoji-section");
    expect(toshoji?.ranges?.length).toBeGreaterThan(0);
  });

  it("fall-1333 の 6コマ目では仏法寺跡と一升桝遺跡が強調用 GeoJSON に入る", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);
    const step = result.data.steps.find((candidate) => candidate.slug === "fall-1333");
    if (!step?.scene) throw new Error("fall-1333 scene missing");

    const highlights = currentSceneHighlights(step, { stepSeq: step.seq, beatIndex: 5, guessedSiteSlug: null });
    expect(highlights).toEqual(
      expect.arrayContaining([
        { site_slug: "butsuhoji-ato", label: "霊山（激戦地の一つ）" },
        { site_slug: "isshomasu-iseki", label: "尾根の道の見張り" },
      ]),
    );
    const highlighted = buildHighlightedSitesFeatureCollection(result.data.sites, highlights);
    expect(highlighted.features.map((feature) => feature.properties.slug)).toEqual(
      expect.arrayContaining(["butsuhoji-ato", "isshomasu-iseki"]),
    );
    expect(highlighted.features.find((feature) => feature.properties.slug === "butsuhoji-ato")?.geometry.coordinates).toEqual([
      139.53098514, 35.30735768,
    ]);
    expect(highlighted.features.find((feature) => feature.properties.slug === "isshomasu-iseki")?.geometry.coordinates).toEqual([
      139.52758283, 35.31460511,
    ]);

    const sites = buildSitesFeatureCollection(result.data.sites);
    for (const slug of ["butsuhoji-ato", "isshomasu-iseki"]) {
      expect(sites.features.find((feature) => feature.properties.slug === slug)?.properties.symbol).toBe("◆");
    }
  });

  it("切通の構造と三方の口の根拠 claim を持つ", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);
    const assertions = new Set(result.data.claims.map((claim) => claim.assertion));
    expect(assertions).toContain("平成12年度の発掘で、切通周辺の山稜部から中世の平場・堀切・切岸、生産活動を示す石切場、祭祀・葬送に関わるやぐらが多数見つかった");
    expect(assertions).toContain("『吾妻鏡』に出る切通・坂の記事は、警固する道筋（1233）、坂の山上での商い（1251）、土石で埋まった道の修理（1250）で、防衛の戦闘の記事は無い。攻防の場としての切通は、14世紀の軍記（1333年）に出る");
    expect(assertions).toContain("関戸で軍勢を三手に分け、大館宗氏・江田行義が極楽寺の切通、堀口貞満・大島守之が巨福呂坂、義貞・義助が粧坂から向かったと書く（軍記の記述。既存 KC-90 は5月18日の三方からの攻めを書く）");
    expect(assertions).toContain("昭和31年（1956）3月建立の碑は、堀口貞満・大島守之が州崎口から攻め、赤橋守時が迎え撃って戦闘60数度の末に自刃したと書く。『太平記』（KC2-94）が堀口・大島を巨福呂坂に向かわせたとするのと、攻め口が食い違う。位置は寺分448付近");
  });

  it("fall-1333 の profiles は生成済み断面の全長内で、伝えたい高低関係と一致する", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);
    const step = result.data.steps.find((candidate) => candidate.slug === "fall-1333");
    if (!step?.scene) throw new Error("fall-1333 scene missing");
    const outputs = new Map<string, ReturnType<typeof loadTerrainProfileOutput>>();
    const outputFor = (slug: string) => {
      const cached = outputs.get(slug);
      if (cached) return cached;
      const output = loadTerrainProfileOutput(slug);
      outputs.set(slug, output);
      return output;
    };
    const elevationAt = (slug: string, distanceM: number) => {
      const elevation = interpolateElevationAtDistance(outputFor(slug).samples, distanceM);
      if (elevation === null) throw new Error(`${slug} の標高を補間できません`);
      return elevation;
    };

    for (const beat of step.scene.beats) {
      for (const beatProfile of beat.profiles ?? []) {
        const output = outputFor(beatProfile.profile_slug);
        const distances = [
          ...(beatProfile.units ?? []).map((unit) => unit.d_m),
          ...(beatProfile.battles ?? []).map((battle) => battle.d_m),
          ...(beatProfile.ranges ?? []).flatMap((range) => [range.start_d_m, range.end_d_m]),
        ];
        for (const distanceM of distances) {
          expect(distanceM).toBeGreaterThanOrEqual(0);
          expect(distanceM).toBeLessThanOrEqual(output.statistics.total_length_m);
        }
      }
    }

    const thirdBeat = step.scene.beats[2];
    const kewaizaka = thirdBeat.profiles?.find((profile) => profile.profile_slug === "kiridoshi-kewaizaka-cross-section");
    const kewaizakaAttacker = kewaizaka?.units?.find((unit) => unit.side === "attacker");
    const kewaizakaDefender = kewaizaka?.units?.find((unit) => unit.side === "defender");
    if (!kewaizaka || !kewaizakaAttacker || !kewaizakaDefender) throw new Error("粧坂の profiles fixture missing");
    expect(elevationAt(kewaizaka.profile_slug, kewaizakaDefender.d_m)).toBeGreaterThan(
      elevationAt(kewaizaka.profile_slug, kewaizakaAttacker.d_m),
    );

    const gokurakuji = thirdBeat.profiles?.find((profile) => profile.profile_slug === "kiridoshi-gokurakuji-cross-section");
    const gokurakujiDefender = gokurakuji?.units?.find((unit) => unit.side === "defender");
    const gokurakujiBattle = gokurakuji?.battles?.[0];
    if (!gokurakuji || !gokurakujiDefender || !gokurakujiBattle) throw new Error("極楽寺切通の profiles fixture missing");
    expect(elevationAt(gokurakuji.profile_slug, gokurakujiDefender.d_m)).toBeGreaterThan(
      elevationAt(gokurakuji.profile_slug, gokurakujiBattle.d_m),
    );

    const suzaki = thirdBeat.profiles?.find((profile) => profile.profile_slug === "kamakura-suzaki-section");
    if (!suzaki) throw new Error("州崎の profiles fixture missing");
    for (const distanceM of [
      ...(suzaki.units ?? []).map((unit) => unit.d_m),
      ...(suzaki.battles ?? []).map((battle) => battle.d_m),
    ]) {
      expect(elevationAt(suzaki.profile_slug, distanceM)).toBeLessThan(15);
    }

    const sixthBeat = step.scene.beats[5];
    const hama = sixthBeat.profiles?.find((profile) => profile.profile_slug === "kamakura-gokurakuji-hama-section");
    const hamaAttacker = hama?.units?.find((unit) => unit.side === "attacker");
    if (!hama || !hamaAttacker) throw new Error("由比ヶ浜の攻め手の profiles fixture missing");
    expect(hama.title).toBe("極楽寺切通から由比ヶ浜へ");
    expect(elevationAt(hama.profile_slug, hamaAttacker.d_m)).toBeLessThan(5);
  });

  it("fall-1333 の全11コマに focus と subtitle があり、profile のコマに断面、8コマ目に霊山の見える範囲がある", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);
    const step = result.data.steps.find((candidate) => candidate.slug === "fall-1333");
    if (!step?.scene) throw new Error("fall-1333 scene missing");

    expect(step.scene.beats).toHaveLength(11);
    expect(step.scene.beats.map((beat) => beat.focus)).toEqual([
      "map",
      "map",
      "profile",
      "map",
      "profile",
      "map",
      "profile",
      "map",
      "profile",
      "profile",
      "profile",
    ]);
    for (const beat of step.scene.beats) {
      expect(beat.subtitle?.length).toBeGreaterThan(0);
      if (beat.focus === "profile") expect(beat.profiles?.length).toBeGreaterThan(0);
    }
    expect(step.scene.beats[7].viewshed?.slug).toBe("kamakura-ryozen");
  });
});
