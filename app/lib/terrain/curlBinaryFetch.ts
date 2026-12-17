import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface BinaryTileHttpResponse {
  status: number;
  ok: boolean;
  arrayBuffer(): Promise<ArrayBuffer>;
}

export function parseCurlStatusAndBinaryBody(output: Buffer): { status: number; body: Buffer } {
  const statusText = output.subarray(Math.max(0, output.length - 3)).toString("ascii");
  if (!/^\d{3}$/.test(statusText)) throw new Error(`curl output did not end with an HTTP status: ${statusText}`);
  return { status: Number(statusText), body: output.subarray(0, output.length - 3) };
}

async function fetchBinaryWithCurl(url: string): Promise<BinaryTileHttpResponse> {
  const result = await execFileAsync(
    "curl",
    ["-L", "--silent", "--show-error", "--max-time", "30", "--write-out", "%{http_code}", url],
    { encoding: "buffer", maxBuffer: 16 * 1024 * 1024 },
  );
  const parsed = parseCurlStatusAndBinaryBody(result.stdout);
  return {
    status: parsed.status,
    ok: parsed.status >= 200 && parsed.status < 300,
    arrayBuffer: async () => parsed.body.buffer.slice(parsed.body.byteOffset, parsed.body.byteOffset + parsed.body.byteLength) as ArrayBuffer,
  };
}

export type BinaryResponseFetcher = (url: string) => Promise<BinaryTileHttpResponse>;

export function createCurlFallbackBinaryFetcher(): BinaryResponseFetcher {
  let directFetchDisabled = false;
  return async (url) => {
    if (!directFetchDisabled) {
      try {
        return await fetch(url);
      } catch {
        directFetchDisabled = true;
      }
    }
    return fetchBinaryWithCurl(url);
  };
}
