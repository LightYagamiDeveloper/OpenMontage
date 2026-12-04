import { writeFileSync, copyFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

// ponytail: bound the download so a hostile/runaway URL can't fill the disk.
// 256MB covers any real media asset; raise if 4K video sources ever exceed it.
const MAX_FREEZE_BYTES = 256 * 1024 * 1024;

function assertSafeUrl(url) {
  const u = new URL(String(url));
  if (u.protocol !== "https:") {
    throw new Error(`freeze failed: unsupported URL scheme for ${String(url).slice(0, 80)}`);
  }
  const host = u.hostname.toLowerCase();
  const blocked =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "[::1]" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host);
  if (blocked) {
    throw new Error(`freeze failed: blocked host for ${String(url).slice(0, 80)}`);
  }
  return u.toString();
}

export async function freezeUrl(url, destPath) {
  const safeUrl = assertSafeUrl(url);
  const res = await fetch(safeUrl, { redirect: "error" }); // nosemgrep: rules_lgpl_javascript_ssrf_rule-node-ssrf (HTTPS-only, non-local host)
  if (!res.ok) throw new Error(`freeze failed: HTTP ${res.status} for ${String(url).slice(0, 80)}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length === 0)
    throw new Error(`freeze failed: empty response for ${String(url).slice(0, 80)}`);
  if (bytes.length > MAX_FREEZE_BYTES)
    throw new Error(
      `freeze failed: ${bytes.length} bytes exceeds ${MAX_FREEZE_BYTES} cap for ${String(url).slice(0, 80)}`,
    );
  mkdirSync(dirname(destPath), { recursive: true });
  writeFileSync(destPath, bytes);
  return bytes.length;
}

export function freezeLocalFile(srcPath, destPath) {
  mkdirSync(dirname(destPath), { recursive: true });
  copyFileSync(srcPath, destPath);
}
