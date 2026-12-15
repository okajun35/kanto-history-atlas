"use client";

import { useEffect, useState } from "react";

import { radialSectionOutputSchema, type RadialSectionOutput } from "@/lib/terrain/radialOutputSchema";

export type RadialSectionLoadState = "idle" | "loading" | "ready" | "error";

type LoadedRadialState =
  | { key: string; status: "ready"; radial: RadialSectionOutput }
  | { key: string; status: "error"; errorMessage: string };

export function useRadialSection(radialSlug: string | null): {
  radial: RadialSectionOutput | null;
  loadState: RadialSectionLoadState;
  errorMessage: string | null;
} {
  const [loadedState, setLoadedState] = useState<LoadedRadialState | null>(null);

  useEffect(() => {
    if (!radialSlug) return;
    const abortController = new AbortController();
    fetch(`/data/terrain/radials/${encodeURIComponent(radialSlug)}.json`, { signal: abortController.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`全方位断面データを取得できませんでした (${response.status})`);
        const json = (await response.json()) as unknown;
        const parsed = radialSectionOutputSchema.safeParse(json);
        if (!parsed.success) throw new Error("全方位断面データの形式が正しくありません");
        if (parsed.data.slug !== radialSlug) throw new Error("全方位断面データの slug が一致しません");
        if (!abortController.signal.aborted) setLoadedState({ key: radialSlug, status: "ready", radial: parsed.data });
      })
      .catch((error: unknown) => {
        if (abortController.signal.aborted) return;
        setLoadedState({
          key: radialSlug,
          status: "error",
          errorMessage: error instanceof Error ? error.message : "全方位断面データを読み込めませんでした",
        });
      });
    return () => abortController.abort();
  }, [radialSlug]);

  if (!radialSlug) return { radial: null, loadState: "idle", errorMessage: null };
  if (loadedState?.key !== radialSlug) return { radial: null, loadState: "loading", errorMessage: null };
  if (loadedState.status === "error") return { radial: null, loadState: "error", errorMessage: loadedState.errorMessage };
  return { radial: loadedState.radial, loadState: "ready", errorMessage: null };
}
