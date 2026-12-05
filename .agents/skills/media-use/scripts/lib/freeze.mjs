import { writeFileSync, copyFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import dns from "node:dns/promises";
import net from "node:net";

// ponytail: bound the download so a hostile/runaway URL can't fill the disk.
// 256MB covers any real media asset; raise if 4K video sources ever exceed it.
const MAX_FREEZE_BYTES = 256 * 1024 * 1024;
const MAX_REDIRECTS = 5;

function isPrivateIpv4(ip) {
  const parts = ip.split(".").map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // carrier-grade NAT
  if (a >= 224) return true; // multicast/reserved
  return false;
}

function isPrivateIpv6(ip) {
  const normalized = ip.toLowerCase();
  if (normalized === "::" || normalized === "::1") return true;
  if (normalized.startsWith("fe80:")) return true; // link-local
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // ULA
  if (normalized.startsWith("::ffff:")) {
    const mapped = normalized.slice("::ffff:".length);
    if (net.isIP(mapped) === 4) return isPrivateIpv4(mapped);
  }
  return false;
}

function isBlockedIp(ip) {
  const kind = net.isIP(ip);
  if (kind === 4) return isPrivateIpv4(ip);
  if (kind === 6) return isPrivateIpv6(ip);
  return true;
}

async function assertSafeUrl(url) {
  const u = new URL(String(url));
  if (u.protocol !== "https:") {
    throw new Error(`freeze failed: unsupported URL scheme for ${String(url).slice(0, 80)}`);
  }
  if (u.username || u.password) {
    throw new Error(`freeze failed: credentials in URL are not allowed`);
  }
  const host = u.hostname.toLowerCase();
  const blockedHost =
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "0.0.0.0";
  if (blockedHost) {
    throw new Error(`freeze failed: blocked host for ${String(url).slice(0, 80)}`);
  }

  // If the hostname is already an IP literal, validate it directly.
  if (net.isIP(host)) {
    if (isBlockedIp(host)) {
      throw new Error(`freeze failed: blocked IP for ${String(url).slice(0, 80)}`);
    }
    return u.toString();
  }

  // Resolve DNS and reject any private/reserved destination (anti-DNS-rebinding).
  const records = await dns.lookup(host, { all: true, verbatim: true });
  if (!records.length) {
    throw new Error(`freeze failed: DNS lookup returned no addresses for ${host}`);
  }
  for (const rec of records) {
    if (isBlockedIp(rec.address)) {
      throw new Error(`freeze failed: blocked resolved IP for ${String(url).slice(0, 80)}`);
    }
  }
  return u.toString();
}

async function fetchValidated(url) {
  let current = await assertSafeUrl(url);
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const res = await fetch(current, { redirect: "manual" }); // nosemgrep: rules_lgpl_javascript_ssrf_rule-node-ssrf (URL validated + DNS checked per hop)
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) throw new Error(`freeze failed: redirect without location for ${String(url).slice(0, 80)}`);
      current = await assertSafeUrl(new URL(location, current).toString());
      continue;
    }
    return { res, finalUrl: current };
  }
  throw new Error(`freeze failed: too many redirects for ${String(url).slice(0, 80)}`);
}

export async function freezeUrl(url, destPath) {
  const { res } = await fetchValidated(url);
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
