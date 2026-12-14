import type { z } from "zod";

import { isValidDateForPrecision } from "./dates";
import { formatBounds, pointInBounds, type RegionRegistry } from "../history/regions";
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
};

export type SeedValidationOptions = {
  terrainProfiles?: readonly SeedTerrainProfileReference[];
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

function pushUniqueSlugErrors(records: readonly { slug: string }[], kind: "sources" | "sites" | "events", errors: ValidationIssue[]): void {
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
  }

  if (data.scenario.start_year > data.scenario.end_year) {
    add("scenario.end_year", "end_year は start_year 以降にしてください");
  }

  pushUniqueSlugErrors(data.sources, "sources", errors);
  pushUniqueSlugErrors(data.sites, "sites", errors);
  pushUniqueSlugErrors(data.events, "events", errors);

  const siteSlugs = new Set(data.sites.map((site) => site.slug));
  const eventSlugs = new Set(data.events.map((event) => event.slug));
  const sourceSlugs = new Set(data.sources.map((source) => source.slug));
  const stepSlugs = new Set(data.steps.flatMap((step) => (step.slug === undefined ? [] : [step.slug])));
  const siteBySlug = new Map(data.sites.map((site) => [site.slug, site]));
  const eventBySlug = new Map(data.events.map((event) => [event.slug, event]));
  const sourceBySlug = new Map(data.sources.map((source) => [source.slug, source]));
  const terrainProfilesBySlug = new Map((options.terrainProfiles ?? []).map((profile) => [profile.slug, profile]));

  data.events.forEach((event, index) => {
    const path = `events[${index}]`;
    if (event.site_slug !== null && !siteSlugs.has(event.site_slug)) {
      add(`${path}.site_slug`, `参照先の史跡 "${event.site_slug}" が存在しません`);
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

  const sortedSeqs = data.steps.map((step) => step.seq).sort((a, b) => a - b);
  const expectedSeqs = data.steps.map((_, index) => index + 1);
  if (sortedSeqs.join(",") !== expectedSeqs.join(",")) {
    add("steps", `seq は 1 から始まる連番にしてください（現在: ${sortedSeqs.join(", ")}）`);
  }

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
          : stepSlugs.has(claim.entity_slug);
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
      if (claim.profile_slug === undefined && source?.kind !== "dataset") {
        add(
          `${path}.profile_slug`,
          "claim_type が geographic_observation の場合は profile_slug を指定するか、kind が dataset の出典を参照してください",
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

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data, errors: [] };
}
