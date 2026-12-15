import { describe, expect, it } from "vitest";

import { isDraftDataEnabled } from "../draftData";

describe("NEXT_PUBLIC_SHOW_DRAFTS build mode", () => {
  it("変数なしの本番ビルドでは drafts=1 を付けても下書きを読まない", () => {
    expect(isDraftDataEnabled("?region=kamakura&drafts=1", "production", undefined)).toBe(false);
    expect(isDraftDataEnabled("?region=kamakura&drafts=1", "production", "0")).toBe(false);
  });

  it("変数ありのビルドでは drafts=1 が無くても下書きを読む", () => {
    expect(isDraftDataEnabled("?region=kamakura", "production", "1")).toBe(true);
    expect(isDraftDataEnabled("?region=kamakura", "test", "1")).toBe(true);
  });

  it("変数ありのビルドでも drafts=0 で公開データだけに戻せる", () => {
    expect(isDraftDataEnabled("?region=kamakura&drafts=0", "production", "1")).toBe(false);
    expect(isDraftDataEnabled("?region=kamakura&drafts=1", "production", "1")).toBe(true);
  });

  it("変数なしの開発サーバーでは従来どおり drafts=1 が必要", () => {
    expect(isDraftDataEnabled("?drafts=1", "development", undefined)).toBe(true);
    expect(isDraftDataEnabled("", "development", undefined)).toBe(false);
  });
});
