import { terrainProfileOutputSchema, type TerrainProfileOutput } from "./terrain/profileOutputSchema";

export type TerrainProfileCacheEntry =
  | { status: "loading"; promise: Promise<TerrainProfileOutput> }
  | { status: "ready"; profile: TerrainProfileOutput }
  | { status: "error"; errorMessage: string };

export type FetchTerrainProfile = (profileSlug: string) => Promise<TerrainProfileOutput>;

export async function fetchTerrainProfile(profileSlug: string): Promise<TerrainProfileOutput> {
  const response = await fetch(`/data/terrain/profiles/${encodeURIComponent(profileSlug)}.json`);
  if (!response.ok) throw new Error(`断面データを取得できませんでした (${response.status})`);
  const json = (await response.json()) as unknown;
  const parsed = terrainProfileOutputSchema.safeParse(json);
  if (!parsed.success) throw new Error("断面データの形式が正しくありません");
  if (parsed.data.slug !== profileSlug) throw new Error("断面データの slug が一致しません");
  return parsed.data;
}

interface PendingProfileLoad {
  resolve(profile: TerrainProfileOutput): void;
  reject(reason: Error): void;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "断面データを読み込めませんでした";
}

export class TerrainProfileCache {
  private readonly entries = new Map<string, TerrainProfileCacheEntry>();
  private readonly pendingLoads = new Map<string, PendingProfileLoad>();
  private readonly queuedSlugs: string[] = [];
  private runningCount = 0;
  private readonly concurrency: number;
  private readonly fetchProfile: FetchTerrainProfile;

  constructor({ concurrency, fetchProfile: fetchProfileOption = fetchTerrainProfile }: { concurrency: number; fetchProfile?: FetchTerrainProfile }) {
    this.concurrency = Math.max(1, concurrency);
    this.fetchProfile = fetchProfileOption;
  }

  getEntry(profileSlug: string): TerrainProfileCacheEntry | undefined {
    return this.entries.get(profileSlug);
  }

  load(profileSlug: string): Promise<TerrainProfileOutput> {
    const entry = this.entries.get(profileSlug);
    if (entry?.status === "ready") return Promise.resolve(entry.profile);
    if (entry?.status === "error") return Promise.reject(new Error(entry.errorMessage));
    if (entry?.status === "loading") return entry.promise;

    let resolvePromise!: (profile: TerrainProfileOutput) => void;
    let rejectPromise!: (reason: Error) => void;
    const promise = new Promise<TerrainProfileOutput>((resolve, reject) => {
      resolvePromise = resolve;
      rejectPromise = reject;
    });
    this.pendingLoads.set(profileSlug, { resolve: resolvePromise, reject: rejectPromise });
    this.entries.set(profileSlug, { status: "loading", promise });
    this.queuedSlugs.push(profileSlug);
    this.pumpQueue();
    return promise;
  }

  preload(profileSlugs: readonly string[]): Promise<PromiseSettledResult<TerrainProfileOutput>[]> {
    return Promise.allSettled([...new Set(profileSlugs)].map((profileSlug) => this.load(profileSlug)));
  }

  private pumpQueue(): void {
    while (this.runningCount < this.concurrency) {
      const profileSlug = this.queuedSlugs.shift();
      if (profileSlug === undefined) return;
      const pending = this.pendingLoads.get(profileSlug);
      if (!pending) continue;
      this.runningCount += 1;
      let profilePromise: Promise<TerrainProfileOutput>;
      try {
        profilePromise = this.fetchProfile(profileSlug);
      } catch (error) {
        profilePromise = Promise.reject(error);
      }
      void profilePromise
        .then(
          (profile) => {
            this.entries.set(profileSlug, { status: "ready", profile });
            pending.resolve(profile);
          },
          (error: unknown) => {
            const message = errorMessage(error);
            this.entries.set(profileSlug, { status: "error", errorMessage: message });
            pending.reject(error instanceof Error ? error : new Error(message));
          },
        )
        .finally(() => {
          this.pendingLoads.delete(profileSlug);
          this.runningCount -= 1;
          this.pumpQueue();
        });
    }
  }
}

export const sharedTerrainProfileCache = new TerrainProfileCache({ concurrency: 4 });

export function preloadElevationProfiles(profileSlugs: readonly string[]): Promise<PromiseSettledResult<TerrainProfileOutput>[]> {
  return sharedTerrainProfileCache.preload(profileSlugs);
}
