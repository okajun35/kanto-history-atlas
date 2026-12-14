import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface TextTileHttpResponse {
  status: number;
  ok: boolean;
  text(): Promise<string>;
}

export function parseCurlStatusAndBody(output: string): { status: number; body: string } {
  const statusText = output.slice(-3);
  if (!/^\d{3}$/.test(statusText)) throw new Error(`curl output did not end with an HTTP status: ${statusText}`);
  return { status: Number(statusText), body: output.slice(0, -3) };
}

async function fetchTextWithCurl(url: string): Promise<TextTileHttpResponse> {
  const result = await execFileAsync(
    "curl",
    ["-L", "--silent", "--show-error", "--max-time", "30", "--write-out", "%{http_code}", url],
    { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
  );
  const parsed = parseCurlStatusAndBody(result.stdout);
  return {
    status: parsed.status,
    ok: parsed.status >= 200 && parsed.status < 300,
    text: async () => parsed.body,
  };
}

export type TextResponseFetcher = (url: string) => Promise<TextTileHttpResponse>;

export function createCurlFallbackTextFetcher(): TextResponseFetcher {
  // Node's fetch does not use HTTP(S)_PROXY in all supported versions/environments.
  // curl does, so use it as a fallback after the first direct fetch network failure.
  let directFetchDisabled = false;
  return async (url) => {
    if (!directFetchDisabled) {
      try {
        return await fetch(url);
      } catch {
        directFetchDisabled = true;
      }
    }
    return fetchTextWithCurl(url);
  };
}
