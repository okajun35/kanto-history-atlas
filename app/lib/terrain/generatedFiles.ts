import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export interface GeneratedJsonFile {
  fileName: string;
  data: unknown;
}

function assertSafeGeneratedFileName(fileName: string): void {
  if (!/^[a-z0-9][a-z0-9-]*\.json$/.test(fileName) || fileName.includes("/") || fileName.includes("\\")) {
    throw new Error(`unsafe generated file name: ${fileName}`);
  }
}

export async function writeGeneratedJsonFilesAtomically(files: readonly GeneratedJsonFile[], outputDir: string): Promise<void> {
  files.forEach((file) => assertSafeGeneratedFileName(file.fileName));
  const stagingDir = path.join(outputDir, `.tmp-generated-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await mkdir(stagingDir, { recursive: true });
  try {
    // Serialize and write every file before replacing any existing output.
    for (const file of files) {
      const serialized = `${JSON.stringify(file.data, null, 2)}\n`;
      await writeFile(path.join(stagingDir, file.fileName), serialized, "utf8");
    }
    for (const file of files) {
      await rename(path.join(stagingDir, file.fileName), path.join(outputDir, file.fileName));
    }
  } finally {
    await rm(stagingDir, { recursive: true, force: true });
  }
}
