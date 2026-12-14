import { test } from "node:test";
import assert from "node:assert/strict";
import dns from "node:dns/promises";
import https from "node:https";
import { EventEmitter } from "node:events";
import { Readable } from "node:stream";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { freezeUrl } from "./freeze.mjs";
import * as mediaDownload from "./safe-download.mjs";
import * as heygenDownload from "../../../hyperframes-media/scripts/lib/safe-download.mjs";
import { downloadTo } from "../../../hyperframes-media/scripts/lib/heygen.mjs";

test("both downloaders classify mapped IPv6 and private addresses", async () => {
  for (const { isBlockedIp, safeDownload } of [mediaDownload, heygenDownload]) {
    for (const ip of ["127.0.0.1", "10.0.0.1", "fd00::1", "fe90::1", "::ffff:7f00:1", "::ffff:127.0.0.1"]) {
      assert.equal(isBlockedIp(ip), true, ip);
    }
    for (const ip of ["8.8.8.8", "2606:4700:4700::1111", "::ffff:808:808"]) {
      assert.equal(isBlockedIp(ip), false, ip);
    }
    await assert.rejects(safeDownload("https://[fd00::1]/media"), /blocked/);
    await assert.rejects(safeDownload("https://[::ffff:7f00:1]/media"), /blocked/);
    await assert.rejects(safeDownload("http://example.com/"), /HTTPS/);
  }
});

test("DNS answers are validated and each redirect is pinned without changing hostname", async () => {
  const originalLookup = dns.lookup;
  const originalGet = https.get;
  const lookups = [];
  const requests = [];
  const dir = mkdtempSync(join(tmpdir(), "safe-download-"));
  try {
    dns.lookup = async (host) => {
      lookups.push(host);
      if (host === "private.example") return [{ address: "::ffff:7f00:1", family: 6 }];
      return [{ address: host === "first.example" ? "8.8.8.8" : "1.1.1.1", family: 4 }];
    };
    https.get = (url, options, callback) => {
      options.lookup(url.hostname, {}, (error, address, family) => {
        assert.ifError(error);
        requests.push({ hostname: url.hostname, address, family });
      });
      const request = new EventEmitter();
      const response = Readable.from(url.hostname === "first.example" ? [] : [Buffer.from("media")]);
      response.statusCode = ["first.example", "redirect-private.example"].includes(url.hostname) ? 302 : 200;
      response.headers = url.hostname === "first.example" ? { location: "https://second.example/media" }
        : url.hostname === "redirect-private.example" ? { location: "https://private.example/media" } : {};
      queueMicrotask(() => callback(response));
      return request;
    };
    for (const { safeDownload } of [mediaDownload, heygenDownload]) {
      await assert.rejects(safeDownload("https://private.example/"), /blocked/);
    }
    await freezeUrl("https://first.example/media", join(dir, "freeze"));
    await downloadTo("https://second.example/media", join(dir, "heygen"));
    assert.equal(readFileSync(join(dir, "freeze"), "utf8"), "media");
    assert.equal(readFileSync(join(dir, "heygen"), "utf8"), "media");
    assert.deepEqual(lookups, ["private.example", "private.example", "first.example", "second.example", "second.example"]);
    assert.deepEqual(requests, [
      { hostname: "first.example", address: "8.8.8.8", family: 4 },
      { hostname: "second.example", address: "1.1.1.1", family: 4 },
      { hostname: "second.example", address: "1.1.1.1", family: 4 },
    ]);
    await assert.rejects(freezeUrl("https://redirect-private.example/media", join(dir, "blocked")), /blocked/);
  } finally {
    dns.lookup = originalLookup;
    https.get = originalGet;
    rmSync(dir, { recursive: true, force: true });
  }
});
