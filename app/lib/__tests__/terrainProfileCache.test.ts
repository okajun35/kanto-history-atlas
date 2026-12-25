import { describe, expect, it, vi } from "vitest";

import type { TerrainProfileOutput } from "../terrain/profileOutputSchema";
import { TerrainProfileCache } from "../terrainProfileCache";

function testProfile(slug: string): TerrainProfileOutput {
  return {
    slug,
    samples: [
      { d_m: 0, elev_m: 10 },
      { d_m: 100, elev_m: 20 },
    ],
    statistics: { total_length_m: 100 },
  } as TerrainProfileOutput;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

async function flushMicrotasks(count = 5): Promise<void> {
  for (let index = 0; index < count; index += 1) await Promise.resolve();
}

describe("TerrainProfileCache", () => {
  it("同じ slug を2回読まず、読み込み済みの JSON を返す", async () => {
    const pending = deferred<TerrainProfileOutput>();
    const fetchProfile = vi.fn(() => pending.promise);
    const cache = new TerrainProfileCache({ concurrency: 4, fetchProfile });

    const first = cache.load("same-profile");
    const second = cache.load("same-profile");

    expect(second).toBe(first);
    expect(fetchProfile).toHaveBeenCalledTimes(1);
    pending.resolve(testProfile("same-profile"));
    await expect(first).resolves.toMatchObject({ slug: "same-profile" });
    await expect(cache.load("same-profile")).resolves.toMatchObject({ slug: "same-profile" });
    expect(fetchProfile).toHaveBeenCalledTimes(1);
    expect(cache.getEntry("same-profile")).toMatchObject({ status: "ready" });
  });

  it("先読みは重複を除き、同時に4本までしか読まない", async () => {
    const started: string[] = [];
    const pendingBySlug = new Map<string, ReturnType<typeof deferred<TerrainProfileOutput>>>();
    const fetchProfile = vi.fn((slug: string) => {
      started.push(slug);
      const pending = deferred<TerrainProfileOutput>();
      pendingBySlug.set(slug, pending);
      return pending.promise;
    });
    const cache = new TerrainProfileCache({ concurrency: 4, fetchProfile });
    const slugs = ["profile-1", "profile-2", "profile-3", "profile-4", "profile-5", "profile-6"];

    const preloadPromise = cache.preload([...slugs, "profile-1"]);
    expect(started).toEqual(["profile-1", "profile-2", "profile-3", "profile-4"]);

    pendingBySlug.get("profile-1")?.resolve(testProfile("profile-1"));
    await flushMicrotasks();
    expect(started).toEqual(["profile-1", "profile-2", "profile-3", "profile-4", "profile-5"]);

    pendingBySlug.get("profile-2")?.resolve(testProfile("profile-2"));
    await flushMicrotasks();
    expect(started).toEqual(["profile-1", "profile-2", "profile-3", "profile-4", "profile-5", "profile-6"]);

    for (const slug of ["profile-3", "profile-4", "profile-5", "profile-6"]) {
      pendingBySlug.get(slug)?.resolve(testProfile(slug));
    }
    const results = await preloadPromise;
    expect(results.every((result) => result.status === "fulfilled")).toBe(true);
    expect(fetchProfile).toHaveBeenCalledTimes(6);
  });

  it("読み込みに失敗した slug は error 状態を保持する", async () => {
    const pending = deferred<TerrainProfileOutput>();
    const fetchProfile = vi.fn(() => pending.promise);
    const cache = new TerrainProfileCache({ concurrency: 4, fetchProfile });

    const loadPromise = cache.load("missing-profile");
    const expectation = expect(loadPromise).rejects.toThrow("network error");
    pending.reject(new Error("network error"));
    await expectation;

    expect(cache.getEntry("missing-profile")).toMatchObject({ status: "error", errorMessage: "network error" });
  });
});

describe("TerrainProfileCache の読み直し", () => {
  it("失敗した slug は、次に load したときに読み直す", async () => {
    const fetchProfile = vi
      .fn<(slug: string) => Promise<TerrainProfileOutput>>()
      .mockRejectedValueOnce(new Error("network error"))
      .mockResolvedValueOnce(testProfile("flaky-profile"));
    const cache = new TerrainProfileCache({ concurrency: 4, fetchProfile });

    await expect(cache.load("flaky-profile")).rejects.toThrow("network error");
    expect(cache.getEntry("flaky-profile")).toMatchObject({ status: "error" });

    await expect(cache.load("flaky-profile")).resolves.toMatchObject({ slug: "flaky-profile" });
    expect(fetchProfile).toHaveBeenCalledTimes(2);
    expect(cache.getEntry("flaky-profile")).toMatchObject({ status: "ready" });
  });
});
