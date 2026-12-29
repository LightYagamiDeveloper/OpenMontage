import dns from "node:dns/promises";
import https from "node:https";
import net from "node:net";
import { Readable } from "node:stream";

const ipv4Blocked = new net.BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24],
  ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
]) ipv4Blocked.addSubnet(address, prefix, "ipv4");

const ipv6Global = new net.BlockList();
ipv6Global.addSubnet("2000::", 3, "ipv6");
const ipv6Blocked = new net.BlockList();
for (const [address, prefix] of [
  ["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20],
]) ipv6Blocked.addSubnet(address, prefix, "ipv6");

export function isBlockedIp(ip) {
  const family = net.isIP(ip);
  if (family === 4) return ipv4Blocked.check(ip, "ipv4");
  if (family !== 6) return true;
  const normalized = new URL(`http://[${ip}]/`).hostname.slice(1, -1);
  const mapped = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(normalized);
  if (mapped) {
    const high = parseInt(mapped[1], 16);
    const low = parseInt(mapped[2], 16);
    return ipv4Blocked.check(`${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`, "ipv4");
  }
  return !ipv6Global.check(ip, "ipv6") || ipv6Blocked.check(ip, "ipv6");
}

export async function safeDownload(url) {
  const parsed = new URL(String(url));
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    throw new Error("download URL must use HTTPS without credentials");
  }
  const host = parsed.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error(`blocked download host: ${host}`);
  }
  const family = net.isIP(host);
  const records = family ? [{ address: host, family }] : await dns.lookup(host, { all: true, verbatim: true });
  if (!records.length || records.some((record) => isBlockedIp(record.address))) {
    throw new Error(`blocked download address for ${host}`);
  }
  const selected = records[0];
  return new Promise((resolve, reject) => {
    const request = https.get(parsed, {
      agent: false,
      family: selected.family,
      autoSelectFamily: false,
      lookup: (_hostname, _options, callback) => callback(null, selected.address, selected.family),
    }, (response) => {
      const headers = new Headers();
      for (const [name, value] of Object.entries(response.headers)) {
        if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(", ") : value);
      }
      resolve({
        status: response.statusCode,
        ok: response.statusCode >= 200 && response.statusCode < 300,
        headers,
        body: response,
        arrayBuffer: () => new Response(Readable.toWeb(response)).arrayBuffer(),
      });
    });
    request.on("error", reject);
  });
}
