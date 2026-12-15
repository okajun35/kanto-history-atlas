import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const draftOutputDir = path.join(appRoot, "public", "data-drafts");

if (process.env.NEXT_PUBLIC_SHOW_DRAFTS === "1") {
  void import("./build-draft-data").catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
} else {
  if (existsSync(draftOutputDir)) {
    rmSync(draftOutputDir, { recursive: true, force: true });
    console.log("removed stale draft data (NEXT_PUBLIC_SHOW_DRAFTS is not 1)");
  } else {
    console.log("skipped draft data build (NEXT_PUBLIC_SHOW_DRAFTS is not 1)");
  }
}

export {};
