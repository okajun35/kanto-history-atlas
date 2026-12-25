import type { z } from "zod";

import { isValidDateForPrecision } from "./dates";
import { formatBounds, pointInBounds, type RegionRegistry } from "../history/regions";
import { GRS80, vincentyInverse } from "../terrain/geodesy";
import { seedDataSchema, type SeedData } from "./schema";

export type { SeedData } from "./schema";
export type { DatePrecision } from "./dates";

export type ValidationIssue = {
  path: string;
  message: string;
};

export type SeedTerrainProfileReference = {
  slug: string;
  region_slug: string;
  generated: boolean;
  mode?: "cross_section" | "route";
  geometry?: readonly (readonly [number, number])[];
};

export type SeedRadialSectionReference = {
  slug: string;
  region_slug: string;
};

export type SeedValidationOptions = {
  terrainProfiles?: readonly SeedTerrainProfileReference[];
  radialSections?: readonly SeedRadialSectionReference[];
};

export type ValidationResult =
  | { ok: true; data: SeedData; errors: [] }
  | { ok: false; errors: ValidationIssue[] };

function formatZodPath(path: PropertyKey[]): string {
  let formatted = "";
  for (const part of path) {
    if (typeof part === "number") {
      formatted += `[${part}]`;
    } else {
      formatted += formatted.length === 0 ? String(part) : `.${String(part)}`;
    }
  }
  return formatted.length === 0 ? "(root)" : formatted;
}

function zodIssues(error: z.ZodError): ValidationIssue[] {
  return error.issues.map((issue) => ({
    path: formatZodPath(issue.path),
    message: issue.message,
  }));
}

function yearOf(date: string): number {
  return Number(date.slice(0, 4));
}

function pushUniqueSlugErrors(records: readonly { slug: string }[], kind: "sources" | "sites" | "events" | "roads", errors: ValidationIssue[]): void {
  const firstIndexBySlug = new Map<string, number>();
  records.forEach((record, index) => {
    const firstIndex = firstIndexBySlug.get(record.slug);
    if (firstIndex === undefined) {
      firstIndexBySlug.set(record.slug, index);
      return;
    }
    errors.push({
      path: `${kind}[${index}].slug`,
      message: `slug "${record.slug}" は ${kind}[${firstIndex}] と重複しています`,
    });
  });
}

function crossSectionLengthMeters(profile: { geometry?: readonly (readonly [number, number])[] }): number | null {
  if (!profile.geometry || profile.geometry.length < 2) return null;
  try {
    return vincentyInverse(profile.geometry[0], profile.geometry[1], GRS80).distance_m;
  } catch {
    return null;
  }
}

function formatProfileTotalLength(lengthM: number): string {
  return String(Math.round(lengthM));
}

function validateSceneProfileDistance(
  distanceM: number,
  totalLengthM: number,
  path: string,
  subject: string,
  profileSlug: string,
  add: (path: string, message: string) => void,
): void {
  if (distanceM > totalLengthM + 1e-6) {
    add(path, `${subject} の d_m ${distanceM} は断面 "${profileSlug}" の全長 約${formatProfileTotalLength(totalLengthM)} m を超えています`);
  }
}

export function validateSeedData(
  input: unknown,
  regionRegistry: RegionRegistry,
  options: SeedValidationOptions = {},
): ValidationResult {
  const parsed = seedDataSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: zodIssues(parsed.error) };
  }

  const data = parsed.data;
  const errors: ValidationIssue[] = [];
  const add = (path: string, message: string) => errors.push({ path, message });
  const region = regionRegistry.regions.find((candidate) => candidate.slug === data.scenario.region_slug);

  if (!region) {
    add("scenario.region_slug", `region_slug "${data.scenario.region_slug}" は地域レジストリに登録されていません`);
  } else {
    const validationBoundsText = formatBounds(region.validation_bounds);
    const maxBoundsText = formatBounds(region.max_bounds);
    if (!pointInBounds(data.scenario.default_camera.center, region.max_bounds)) {
      add(
        "scenario.default_camera.center",
        `scenario.default_camera の中心 [${data.scenario.default_camera.center.join(", ")}] は地域 "${region.slug}" の地図範囲（${maxBoundsText}）の外です`,
      );
    }

    data.sites.forEach((site, index) => {
      const path = `sites[${index}]`;
      if (site.lon < region.validation_bounds[0][0] || site.lon > region.validation_bounds[1][0]) {
        add(`${path}.lon`, `史跡の経度 ${site.lon} は地域 "${region.slug}" の検証範囲（${validationBoundsText}）の外です`);
      }
      if (site.lat < region.validation_bounds[0][1] || site.lat > region.validation_bounds[1][1]) {
        add(`${path}.lat`, `史跡の緯度 ${site.lat} は地域 "${region.slug}" の検証範囲（${validationBoundsText}）の外です`);
      }
    });

    data.steps.forEach((step, index) => {
      if (!pointInBounds(step.camera.center, region.max_bounds)) {
        add(
          `steps[${index}].camera.center`,
          `steps[${index}] の camera の中心 [${step.camera.center.join(", ")}] は地域 "${region.slug}" の地図範囲（${maxBoundsText}）の外です`,
        );
      }
    });

    (data.roads ?? []).forEach((road, roadIndex) => {
      road.segments.forEach((segment, segmentIndex) => {
        segment.coordinates.forEach((coordinate, coordinateIndex) => {
          if (!pointInBounds(coordinate, region.validation_bounds)) {
            add(
              `roads[${roadIndex}].segments[${segmentIndex}].coordinates[${coordinateIndex}]`,
              `道 "${road.slug}" の区間 "${segment.id}" の座標 [${coordinate.join(", ")}] は地域 "${region.slug}" の検証範囲（${validationBoundsText}）の外です`,
            );
          }
        });
      });
    });
  }

  if (data.scenario.start_year > data.scenario.end_year) {
    add("scenario.end_year", "end_year は start_year 以降にしてください");
  }

  pushUniqueSlugErrors(data.sources, "sources", errors);
  pushUniqueSlugErrors(data.sites, "sites", errors);
  pushUniqueSlugErrors(data.events, "events", errors);
  pushUniqueSlugErrors(data.roads ?? [], "roads", errors);

  (data.roads ?? []).forEach((road, roadIndex) => {
    const roadPath = `roads[${roadIndex}]`;
    const seenSegmentIds = new Map<string, number>();
    road.segments.forEach((segment, segmentIndex) => {
      const segmentPath = `${roadPath}.segments[${segmentIndex}]`;
      const firstSegmentIndex = seenSegmentIds.get(segment.id);
      if (firstSegmentIndex === undefined) {
        seenSegmentIds.set(segment.id, segmentIndex);
      } else {
        add(`${segmentPath}.id`, `区間 id "${segment.id}" は roads[${roadIndex}].segments[${firstSegmentIndex}] と重複しています`);
      }

      for (let coordinateIndex = 1; coordinateIndex < segment.coordinates.length; coordinateIndex += 1) {
        const previous = segment.coordinates[coordinateIndex - 1];
        const current = segment.coordinates[coordinateIndex];
        if (previous[0] === current[0] && previous[1] === current[1]) {
          add(
            `${segmentPath}.coordinates[${coordinateIndex}]`,
            `区間 "${segment.id}" の隣接する座標が同一です。座標列は重複する隣接点を含めないでください`,
          );
        }
      }

      if (segment.origin.kind === "dataset_extract") {
        const [startVertex, endVertex] = segment.origin.vertex_range;
        if (startVertex < 0) {
          add(
            `${segmentPath}.origin.vertex_range`,
            `vertex_range の頂点番号は 0 以上の整数にしてください（現在: [${startVertex}, ${endVertex}]）`,
          );
        }
        if (startVertex >= endVertex) {
          add(
            `${segmentPath}.origin.vertex_range`,
            `vertex_range は小さい頂点番号を先にした整数の組（i < j）にしてください（現在: [${startVertex}, ${endVertex}]）`,
          );
        }
      }
    });

    if (road.segments.some((segment) => segment.certainty === "estimated" || segment.certainty === "disputed") && road.description.trim().length === 0) {
      add(
        `${roadPath}.description`,
        `推定または諸説ありの区間を含む道 "${road.slug}" には、利用者向けの注意を description に書いてください`,
      );
    }

    if (road.valid_from_year !== null && road.valid_to_year !== null && road.valid_from_year > road.valid_to_year) {
      add(
        `${roadPath}.valid_to_year`,
        `道 "${road.slug}" の valid_to_year は valid_from_year 以降の年にしてください（現在: ${road.valid_from_year}〜${road.valid_to_year}）`,
      );
    }

    if (road.publish_status === "published" && road.valid_from_year === null && road.valid_to_year === null && road.period_label.trim().length === 0) {
      add(
        `${roadPath}.period_label`,
        `published の道 "${road.slug}" は valid_from_year / valid_to_year の両方が null の場合、時代を示す period_label が必要です`,
      );
    }
  });

  const siteSlugs = new Set(data.sites.map((site) => site.slug));
  const eventSlugs = new Set(data.events.map((event) => event.slug));
  const sourceSlugs = new Set(data.sources.map((source) => source.slug));
  const stepSlugs = new Set(data.steps.flatMap((step) => (step.slug === undefined ? [] : [step.slug])));
  const roadSlugs = new Set((data.roads ?? []).map((road) => road.slug));
  const roadBySlug = new Map((data.roads ?? []).map((road) => [road.slug, road]));
  const siteBySlug = new Map(data.sites.map((site) => [site.slug, site]));
  const eventBySlug = new Map(data.events.map((event) => [event.slug, event]));
  const sourceBySlug = new Map(data.sources.map((source) => [source.slug, source]));
  const terrainProfilesBySlug = new Map((options.terrainProfiles ?? []).map((profile) => [profile.slug, profile]));
  const radialSectionsBySlug = new Map((options.radialSections ?? []).map((radial) => [radial.slug, radial]));

  data.events.forEach((event, index) => {
    const path = `events[${index}]`;
    if (event.site_slug !== null && !siteSlugs.has(event.site_slug)) {
      add(`${path}.site_slug`, `参照先の史跡 "${event.site_slug}" が存在しません`);
    }
    if (event.parent_event_slug !== null) {
      if (!eventSlugs.has(event.parent_event_slug)) {
        add(`${path}.parent_event_slug`, `参照先の親出来事 "${event.parent_event_slug}" が存在しません`);
      } else if (event.parent_event_slug === event.slug) {
        add(`${path}.parent_event_slug`, "出来事は自分自身を親にできません");
      } else {
        const parent = eventBySlug.get(event.parent_event_slug);
        if (event.publish_status === "published" && parent && parent.publish_status !== "published") {
          add(`${path}.parent_event_slug`, `published の出来事が参照する親出来事 "${event.parent_event_slug}" も published にしてください`);
        }
      }
    }

    const precision = event.date_precision;
    const startIsValid = isValidDateForPrecision(event.start_date, precision);
    if (!startIsValid) {
      add(
        `${path}.start_date`,
        `date_precision が "${precision}" の場合は存在する ${precision === "day" ? "YYYY-MM-DD" : precision === "month" ? "YYYY-MM" : "YYYY"} 形式の日付にしてください`,
      );
    }

    let endIsValid = true;
    if (event.end_date !== null) {
      endIsValid = isValidDateForPrecision(event.end_date, precision);
      if (!endIsValid) {
        add(
          `${path}.end_date`,
          `date_precision が "${precision}" の場合は start_date と同じ精度の存在する日付にしてください`,
        );
      } else if (startIsValid && event.end_date < event.start_date) {
        add(`${path}.end_date`, "end_date は start_date 以降にしてください");
      }
    }

    if (startIsValid) {
      const startYear = yearOf(event.start_date);
      if (startYear < data.scenario.start_year || startYear > data.scenario.end_year) {
        add(
          `${path}.start_date`,
          `出来事の年 ${startYear} は scenario の範囲 ${data.scenario.start_year}〜${data.scenario.end_year} 内にしてください`,
        );
      }
    }
    if (event.end_date !== null && endIsValid) {
      const endYear = yearOf(event.end_date);
      if (endYear < data.scenario.start_year || endYear > data.scenario.end_year) {
        add(
          `${path}.end_date`,
          `出来事の年 ${endYear} は scenario の範囲 ${data.scenario.start_year}〜${data.scenario.end_year} 内にしてください`,
        );
      }
    }

    if (event.publish_status === "published" && event.site_slug !== null) {
      const site = siteBySlug.get(event.site_slug);
      if (site && site.publish_status !== "published") {
        add(`${path}.site_slug`, `published の出来事が参照する史跡 "${event.site_slug}" も published にしてください`);
      }
    }
  });

  data.events.forEach((event, index) => {
    const seen = new Set<string>([event.slug]);
    let parentSlug = event.parent_event_slug;
    while (parentSlug !== null) {
      if (seen.has(parentSlug)) {
        add(`events[${index}].parent_event_slug`, `出来事 "${event.slug}" の親参照が循環しています`);
        break;
      }
      seen.add(parentSlug);
      parentSlug = eventBySlug.get(parentSlug)?.parent_event_slug ?? null;
    }
  });

  const sortedSeqs = data.steps.map((step) => step.seq).sort((a, b) => a - b);
  const expectedSeqs = data.steps.map((_, index) => index + 1);
  if (sortedSeqs.join(",") !== expectedSeqs.join(",")) {
    add("steps", `seq は 1 から始まる連番にしてください（現在: ${sortedSeqs.join(", ")}）`);
  }

  const validateHighlightedSiteList = (
    highlightedSites: NonNullable<SeedData["steps"][number]["highlighted_sites"]>,
    basePath: string,
  ): void => {
    const seenHighlightedSites = new Set<string>();
    highlightedSites.forEach((highlightedSite, highlightIndex) => {
      const highlightPath = `${basePath}[${highlightIndex}]`;
      if (seenHighlightedSites.has(highlightedSite.site_slug)) {
        add(`${highlightPath}.site_slug`, `強調する史跡 "${highlightedSite.site_slug}" が重複しています`);
      }
      seenHighlightedSites.add(highlightedSite.site_slug);
      const site = siteBySlug.get(highlightedSite.site_slug);
      if (!site) {
        add(`${highlightPath}.site_slug`, `強調する史跡 "${highlightedSite.site_slug}" が存在しません`);
      } else if ((data.scenario.publish_status ?? "published") === "published" && site.publish_status !== "published") {
        add(`${highlightPath}.site_slug`, `published のシナリオでは、published の史跡だけを強調できます（"${highlightedSite.site_slug}" は ${site.publish_status}）`);
      }
    });
  };

  const seenSeqs = new Set<number>();
  const seenStepSlugs = new Map<string, number>();
  data.steps.forEach((step, index) => {
    const path = `steps[${index}]`;
    if (seenSeqs.has(step.seq)) {
      add(`${path}.seq`, `seq ${step.seq} が重複しています`);
    }
    seenSeqs.add(step.seq);

    if (step.slug !== undefined) {
      const firstSlugIndex = seenStepSlugs.get(step.slug);
      if (firstSlugIndex === undefined) {
        seenStepSlugs.set(step.slug, index);
      } else {
        add(`${path}.slug`, `章の slug "${step.slug}" は steps[${firstSlugIndex}] と重複しています`);
      }
    }

    if (step.event_slug !== null) {
      const event = eventBySlug.get(step.event_slug);
      if (!event) {
        add(`${path}.event_slug`, `参照先の出来事 "${step.event_slug}" が存在しません`);
      } else if ((data.scenario.publish_status ?? "published") === "published" && event.publish_status !== "published") {
        add(`${path}.event_slug`, `published のシナリオでは、steps は published の出来事だけを参照できます（"${step.event_slug}" は ${event.publish_status}）`);
      }
    }

    if (step.display_year < data.scenario.start_year || step.display_year > data.scenario.end_year) {
      add(
        `${path}.display_year`,
        `display_year ${step.display_year} は scenario の範囲 ${data.scenario.start_year}〜${data.scenario.end_year} 内にしてください`,
      );
    }

    if (step.layer_ids) {
      const seenLayerIds = new Set<string>();
      step.layer_ids.forEach((layerId, layerIndex) => {
        if (seenLayerIds.has(layerId)) {
          add(`${path}.layer_ids[${layerIndex}]`, `レイヤー ID "${layerId}" が重複しています`);
        }
        seenLayerIds.add(layerId);
        if (region && !region.layer_ids.includes(layerId)) {
          add(
            `${path}.layer_ids[${layerIndex}]`,
            `レイヤー ID "${layerId}" は地域 "${region.slug}" の layer_ids に含まれていません`,
          );
        }
      });
    }

    if (step.profile_slugs) {
      const seenProfileSlugs = new Set<string>();
      step.profile_slugs.forEach((profileSlug, profileIndex) => {
        const profilePath = `${path}.profile_slugs[${profileIndex}]`;
        if (seenProfileSlugs.has(profileSlug)) {
          add(profilePath, `断面 "${profileSlug}" が重複しています`);
        }
        seenProfileSlugs.add(profileSlug);
        const profile = terrainProfilesBySlug.get(profileSlug);
        if (!profile) {
          add(profilePath, `断面 "${profileSlug}" は地形断面定義に登録されていません`);
        } else if (profile.region_slug !== data.scenario.region_slug) {
          add(profilePath, `断面 "${profileSlug}" は地域 "${data.scenario.region_slug}" に登録されていません`);
        } else if (!profile.generated) {
          add(profilePath, `断面 "${profileSlug}" は生成済みではありません`);
        } else if ((step.profile_view ?? "single") === "compare" && profile.mode !== "route") {
          add(profilePath, `断面 "${profileSlug}" は route 断面ではありません。profile_view が compare の章には route 断面を指定してください`);
        }
      });
    }

    if (step.radial_slug !== undefined) {
      const radial = radialSectionsBySlug.get(step.radial_slug);
      if (!radial) {
        add(`${path}.radial_slug`, `放射断面 "${step.radial_slug}" は放射断面定義に登録されていません`);
      } else if (radial.region_slug !== data.scenario.region_slug) {
        add(`${path}.radial_slug`, `放射断面 "${step.radial_slug}" は地域 "${data.scenario.region_slug}" に登録されていません`);
      }
    }

    if ((step.profile_view ?? "single") === "compare") {
      if (!step.profile_slugs || step.profile_slugs.length < 2) {
        add(`${path}.profile_slugs`, "profile_view が compare の章には 2 本以上の route 断面を指定してください");
      }
      if (step.profile_slugs && step.profile_slugs.length > 4) {
        add(`${path}.profile_slugs`, "profile_view が compare の章に指定できる route 断面は 4 本までです");
      }
    }

    if (step.highlighted_sites) {
      validateHighlightedSiteList(step.highlighted_sites, `${path}.highlighted_sites`);
    }

    if (step.scene) {
      const scenePath = `${path}.scene`;
      const guessBeatIndexes = step.scene.beats.flatMap((beat, beatIndex) => (beat.guess ? [beatIndex] : []));
      for (const guessBeatIndex of guessBeatIndexes.slice(1)) {
        add(`${scenePath}.beats[${guessBeatIndex}].guess`, "guess を持つコマはシーン内で 1 件までです");
      }

      step.scene.beats.forEach((beat, beatIndex) => {
        const beatPath = `${scenePath}.beats[${beatIndex}]`;
        if (region && !pointInBounds(beat.camera.center, region.max_bounds)) {
          add(
            `${beatPath}.camera.center`,
            `${beatPath} の camera の中心 [${beat.camera.center.join(", ")}] は地域 "${region.slug}" の地図範囲（${formatBounds(region.max_bounds)}）の外です`,
          );
        }

        const seenBeatSourceSlugs = new Set<string>();
        beat.source_slugs.forEach((sourceSlug, sourceIndex) => {
          const sourcePath = `${beatPath}.source_slugs[${sourceIndex}]`;
          if (seenBeatSourceSlugs.has(sourceSlug)) {
            add(sourcePath, `コマの出典 "${sourceSlug}" が重複しています`);
          }
          seenBeatSourceSlugs.add(sourceSlug);
          if (!sourceSlugs.has(sourceSlug)) {
            add(sourcePath, `コマが参照する出典 "${sourceSlug}" が存在しません`);
          }
        });

        if (beat.focus !== undefined && beat.subtitle === undefined) {
          add(`${beatPath}.focus`, "focus を指定するコマには subtitle を指定してください");
        }
        if (beat.focus === "profile" && (beat.profiles ?? []).length === 0) {
          add(`${beatPath}.focus`, "focus が profile のコマには profiles を指定してください");
        }

        if (beat.reading) {
          const readingPath = `${beatPath}.reading`;
          const seenReadingSourceSlugs = new Set<string>();
          beat.reading.source_slugs.forEach((sourceSlug, sourceIndex) => {
            const sourcePath = `${readingPath}.source_slugs[${sourceIndex}]`;
            if (seenReadingSourceSlugs.has(sourceSlug)) {
              add(sourcePath, `reading の出典 "${sourceSlug}" が重複しています`);
            }
            seenReadingSourceSlugs.add(sourceSlug);
            if (!sourceSlugs.has(sourceSlug)) {
              add(sourcePath, `reading が参照する出典 "${sourceSlug}" が存在しません`);
            }
          });

          const seenReadingClaimIds = new Set<string>();
          beat.reading.claim_ids.forEach((claimId, claimIndex) => {
            const claimPath = `${readingPath}.claim_ids[${claimIndex}]`;
            if (seenReadingClaimIds.has(claimId)) {
              add(claimPath, `reading の claim id "${claimId}" が重複しています`);
            }
            seenReadingClaimIds.add(claimId);
          });
        }

        if (beat.highlighted_sites) {
          validateHighlightedSiteList(beat.highlighted_sites, `${beatPath}.highlighted_sites`);
        }

        if (beat.map_items) {
          const mapItemsPath = `${beatPath}.map_items`;
          const movements = beat.map_items.movements ?? [];
          const units = beat.map_items.units ?? [];
          const battles = beat.map_items.battles ?? [];
          if (movements.length + units.length + battles.length === 0) {
            add(mapItemsPath, "map_items には movements・units・battles のいずれかを 1 件以上指定してください");
          }

          movements.forEach((movement, movementIndex) => {
            const movementPath = `${mapItemsPath}.movements[${movementIndex}]`;
            movement.coordinates.forEach((coordinate, coordinateIndex) => {
              const coordinatePath = `${movementPath}.coordinates[${coordinateIndex}]`;
              if (region && !pointInBounds(coordinate, region.max_bounds)) {
                add(
                  coordinatePath,
                  `進路 "${movement.label}" の座標 [${coordinate.join(", ")}] は地域 "${region.slug}" の地図範囲（${formatBounds(region.max_bounds)}）の外です`,
                );
              }
              if (coordinateIndex > 0) {
                const previous = movement.coordinates[coordinateIndex - 1];
                if (previous[0] === coordinate[0] && previous[1] === coordinate[1]) {
                  add(coordinatePath, `進路 "${movement.label}" の隣接する座標が同一です。座標列は重複する隣接点を含めないでください`);
                }
              }
            });
          });

          units.forEach((unit, unitIndex) => {
            const unitPath = `${mapItemsPath}.units[${unitIndex}]`;
            if (region && !pointInBounds(unit.coordinates, region.max_bounds)) {
              add(
                `${unitPath}.coordinates`,
                `部隊 "${unit.name}" の座標 [${unit.coordinates.join(", ")}] は地域 "${region.slug}" の地図範囲（${formatBounds(region.max_bounds)}）の外です`,
              );
            }
          });

          battles.forEach((battle, battleIndex) => {
            const battlePath = `${mapItemsPath}.battles[${battleIndex}]`;
            if (region && !pointInBounds(battle.coordinates, region.max_bounds)) {
              add(
                `${battlePath}.coordinates`,
                `戦闘 "${battle.label ?? "（label なし）"}" の座標 [${battle.coordinates.join(", ")}] は地域 "${region.slug}" の地図範囲（${formatBounds(region.max_bounds)}）の外です`,
              );
            }
          });
        }

        if (beat.profiles) {
          const profilesPath = `${beatPath}.profiles`;
          const seenBeatProfileSlugs = new Set<string>();
          beat.profiles.forEach((beatProfile, profileIndex) => {
            const profilePath = `${profilesPath}[${profileIndex}]`;
            if (seenBeatProfileSlugs.has(beatProfile.profile_slug)) {
              add(`${profilePath}.profile_slug`, `コマの断面 "${beatProfile.profile_slug}" が重複しています`);
            }
            seenBeatProfileSlugs.add(beatProfile.profile_slug);

            const units = beatProfile.units ?? [];
            const battles = beatProfile.battles ?? [];
            const ranges = beatProfile.ranges ?? [];
            if (units.length + battles.length + ranges.length === 0) {
              add(profilePath, "断面には units・battles・ranges のいずれかを 1 件以上指定してください");
            }

            const terrainProfile = terrainProfilesBySlug.get(beatProfile.profile_slug);
            if (!terrainProfile) {
              add(`${profilePath}.profile_slug`, `断面 "${beatProfile.profile_slug}" は地形断面定義に登録されていません`);
              return;
            }
            if (terrainProfile.region_slug !== data.scenario.region_slug) {
              add(`${profilePath}.profile_slug`, `断面 "${beatProfile.profile_slug}" は地域 "${data.scenario.region_slug}" に登録されていません`);
              return;
            }
            if (terrainProfile.mode === "route") {
              add(`${profilePath}.profile_slug`, `断面 "${beatProfile.profile_slug}" は route 断面です。コマの断面には cross_section の断面を指定してください`);
              return;
            }

            const totalLengthM = crossSectionLengthMeters(terrainProfile);
            if (totalLengthM === null) {
              add(`${profilePath}.profile_slug`, `断面 "${beatProfile.profile_slug}" の 2 点の座標がないため、コマの断面の距離を検証できません`);
              return;
            }

            units.forEach((unit, unitIndex) => {
              validateSceneProfileDistance(
                unit.d_m,
                totalLengthM,
                `${profilePath}.units[${unitIndex}].d_m`,
                `部隊 "${unit.name}"`,
                beatProfile.profile_slug,
                add,
              );
            });
            battles.forEach((battle, battleIndex) => {
              validateSceneProfileDistance(
                battle.d_m,
                totalLengthM,
                `${profilePath}.battles[${battleIndex}].d_m`,
                `戦闘 "${battle.label ?? "（label なし）"}"`,
                beatProfile.profile_slug,
                add,
              );
            });
            ranges.forEach((range, rangeIndex) => {
              const rangePath = `${profilePath}.ranges[${rangeIndex}]`;
              if (range.start_d_m >= range.end_d_m) {
                add(`${rangePath}.start_d_m`, `範囲 "${range.label}" の start_d_m は end_d_m より小さい値にしてください`);
              }
              validateSceneProfileDistance(
                range.start_d_m,
                totalLengthM,
                `${rangePath}.start_d_m`,
                `範囲 "${range.label}" の始点`,
                beatProfile.profile_slug,
                add,
              );
              validateSceneProfileDistance(
                range.end_d_m,
                totalLengthM,
                `${rangePath}.end_d_m`,
                `範囲 "${range.label}" の終点`,
                beatProfile.profile_slug,
                add,
              );
            });
          });
        }

        if (beat.guess) {
          if (beat.highlighted_sites !== undefined) {
            add(`${beatPath}.guess`, "guess を持つコマには highlighted_sites を指定できません");
          }
          if (beat.reveal !== undefined) {
            add(`${beatPath}.guess`, "guess を持つコマには reveal を指定できません");
          }
          const seenCandidateSlugs = new Set<string>();
          beat.guess.candidate_site_slugs.forEach((siteSlug, candidateIndex) => {
            const candidatePath = `${beatPath}.guess.candidate_site_slugs[${candidateIndex}]`;
            if (seenCandidateSlugs.has(siteSlug)) {
              add(candidatePath, `予想の候補 "${siteSlug}" が重複しています`);
            }
            seenCandidateSlugs.add(siteSlug);
            const site = siteBySlug.get(siteSlug);
            if (!site) {
              add(candidatePath, `予想の候補 "${siteSlug}" が存在しません`);
            } else if ((data.scenario.publish_status ?? "published") === "published" && site.publish_status !== "published") {
              add(candidatePath, `published のシナリオでは、published の史跡だけを予想の候補にできます（"${siteSlug}" は ${site.publish_status}）`);
            }
          });
        }

        if (beat.reveal) {
          if (!guessBeatIndexes.some((guessBeatIndex) => guessBeatIndex < beatIndex)) {
            add(`${beatPath}.reveal`, "reveal を持つコマより前に guess のコマが必要です");
          }
          if ((beat.highlighted_sites ?? []).length === 0) {
            add(`${beatPath}.reveal`, "reveal を持つコマには highlighted_sites を 1 件以上指定してください");
          }
        }

        if (beat.claim_type === "geographic_observation" && !beat.source_slugs.some((sourceSlug) => sourceBySlug.get(sourceSlug)?.kind === "dataset")) {
          add(`${beatPath}.source_slugs`, "claim_type が geographic_observation のコマには kind が dataset の出典を 1 件以上含めてください");
        }
      });
    }

    if (step.road_slugs) {
      const seenRoadSlugs = new Set<string>();
      step.road_slugs.forEach((roadSlug, roadIndex) => {
        const roadPath = `${path}.road_slugs[${roadIndex}]`;
        if (seenRoadSlugs.has(roadSlug)) {
          add(roadPath, `道 "${roadSlug}" が重複しています`);
        }
        seenRoadSlugs.add(roadSlug);
        const road = roadBySlug.get(roadSlug);
        if (!road) {
          add(roadPath, `参照先の道 "${roadSlug}" が存在しません`);
        } else if ((data.scenario.publish_status ?? "published") === "published" && road.publish_status !== "published") {
          add(roadPath, `published のシナリオでは、steps は published の道だけを参照できます（"${roadSlug}" は ${road.publish_status}）`);
        }
      });
    }
  });

  data.claims.forEach((claim, index) => {
    const path = `claims[${index}]`;
    const entityExists =
      claim.entity_type === "site"
        ? siteSlugs.has(claim.entity_slug)
        : claim.entity_type === "event"
          ? eventSlugs.has(claim.entity_slug)
          : claim.entity_type === "step"
            ? stepSlugs.has(claim.entity_slug)
            : roadSlugs.has(claim.entity_slug);
    if (!entityExists) {
      add(`${path}.entity_slug`, `参照先の ${claim.entity_type} "${claim.entity_slug}" が存在しません`);
    }
    if (!sourceSlugs.has(claim.source_slug)) {
      add(`${path}.source_slug`, `参照先の出典 "${claim.source_slug}" が存在しません`);
    }

    if (claim.profile_slug !== undefined) {
      const profile = terrainProfilesBySlug.get(claim.profile_slug);
      if (!profile) {
        add(`${path}.profile_slug`, `断面 "${claim.profile_slug}" は地形断面定義に登録されていません`);
      } else if (profile.region_slug !== data.scenario.region_slug) {
        add(`${path}.profile_slug`, `断面 "${claim.profile_slug}" は地域 "${data.scenario.region_slug}" に登録されていません`);
      }
    }

    if (claim.claim_type === "geographic_observation") {
      const source = sourceBySlug.get(claim.source_slug);
      if (claim.aspect !== "location" && claim.profile_slug === undefined && source?.kind !== "dataset") {
        add(
          `${path}.profile_slug`,
          "claim_type が geographic_observation で aspect が location 以外の場合は profile_slug を指定するか、kind が dataset の出典を参照してください",
        );
      }
    }
  });

  data.sites.forEach((site, index) => {
    if (site.publish_status !== "published") return;
    const claims = data.claims.filter((claim) => claim.entity_type === "site" && claim.entity_slug === site.slug);
    if (claims.length === 0) {
      add(`sites[${index}]`, `published の史跡 "${site.slug}" は 1 件以上の claim が必要です`);
    }
    if (!claims.some((claim) => claim.aspect === "location")) {
      add(`sites[${index}]`, `published の史跡 "${site.slug}" は aspect "location" の claim が必要です`);
    }
  });

  data.events.forEach((event, index) => {
    if (event.publish_status !== "published") return;
    const claims = data.claims.filter((claim) => claim.entity_type === "event" && claim.entity_slug === event.slug);
    if (claims.length === 0) {
      add(`events[${index}]`, `published の出来事 "${event.slug}" は 1 件以上の claim が必要です`);
    }
    if (!claims.some((claim) => claim.aspect === "date")) {
      add(`events[${index}]`, `published の出来事 "${event.slug}" は aspect "date" の claim が必要です`);
    }
  });

  (data.roads ?? []).forEach((road, index) => {
    if (road.publish_status !== "published") return;
    const claims = data.claims.filter((claim) => claim.entity_type === "road" && claim.entity_slug === road.slug);
    if (claims.length === 0) {
      add(`roads[${index}]`, `published の道 "${road.slug}" は 1 件以上の claim が必要です`);
    }
    if (!claims.some((claim) => claim.aspect === "location")) {
      add(`roads[${index}]`, `published の道 "${road.slug}" は aspect "location" の claim が必要です`);
    }
  });

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data, errors: [] };
}
