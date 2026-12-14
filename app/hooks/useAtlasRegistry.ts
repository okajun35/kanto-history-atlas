"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { firstScenarioForRegion, type PublicRegistry } from "@/lib/history/publicRegistry";
import { fetchPublicRegistry } from "@/lib/history/registryClient";
import { parseAtlasUrlSelection, serializeAtlasUrlSelection } from "@/lib/history/urlSelection";

export interface AtlasSelection {
  regionSlug: string;
  scenarioSlug: string | null;
}

interface SelectionState extends AtlasSelection {
  syncToUrl: boolean;
}

export type RegistryLoadState = "loading" | "ready" | "error";

export function useAtlasRegistry() {
  const [registry, setRegistry] = useState<PublicRegistry | null>(null);
  const [registryLoadState, setRegistryLoadState] = useState<RegistryLoadState>("loading");
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [urlMessages, setUrlMessages] = useState<string[]>([]);

  useEffect(() => {
    const abortController = new AbortController();
    let cancelled = false;

    async function loadRegistry() {
      try {
        const data = await fetchPublicRegistry(abortController.signal);
        if (cancelled) return;
        const initialSelection = parseAtlasUrlSelection(window.location.search, data);
        setRegistry(data);
        setSelection({
          regionSlug: initialSelection.regionSlug,
          scenarioSlug: initialSelection.scenarioSlug,
          syncToUrl: false,
        });
        setUrlMessages(initialSelection.messages);
        setRegistryLoadState("ready");
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (!cancelled) {
          console.error("地域レジストリを読み込めませんでした", error);
          setRegistryLoadState("error");
        }
      }
    }

    void loadRegistry();
    return () => {
      cancelled = true;
      abortController.abort();
    };
  }, []);

  useEffect(() => {
    if (!selection?.syncToUrl) return;
    const query = serializeAtlasUrlSelection(selection.regionSlug, selection.scenarioSlug);
    if (window.location.search !== query) {
      window.history.replaceState(null, "", `${window.location.pathname}${query}${window.location.hash}`);
    }
  }, [selection]);

  const selectRegion = useCallback(
    (regionSlug: string): boolean => {
      if (!registry?.regions.some((region) => region.slug === regionSlug)) return false;
      setUrlMessages([]);
      setSelection((current) => {
        if (current?.regionSlug === regionSlug) return current;
        return {
          regionSlug,
          scenarioSlug: firstScenarioForRegion(registry, regionSlug)?.slug ?? null,
          syncToUrl: true,
        };
      });
      return true;
    },
    [registry],
  );

  const publicSelection = useMemo(
    () =>
      selection === null
        ? null
        : {
            regionSlug: selection.regionSlug,
            scenarioSlug: selection.scenarioSlug,
          },
    [selection],
  );

  return {
    registry,
    registryLoadState,
    selection: publicSelection,
    urlMessages,
    selectRegion,
  };
}
