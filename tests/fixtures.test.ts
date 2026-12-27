// INS-05 CA1: published fixtures carry no personal data.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { anonymize } from "../tools/anonymize.ts";

const dir = join(import.meta.dirname, "fixtures");
const files = readdirSync(dir).filter((f) => f.endsWith(".json"));

test("there are fixtures to check", () => assert.ok(files.length > 0));

for (const file of files) {
  const text = readFileSync(join(dir, file), "utf8");
  test(`${file} only has allowed values`, () => {
    const data = JSON.parse(text);
    assert.deepEqual(anonymize(data), data);
  });
  // Independent from the anonymizer, in case its allowlist is wrong.
  test(`${file} has no account data, tokens or real identifiers`, () => {
    assert.doesNotMatch(text, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, "email");
    assert.doesNotMatch(text, /visitorData|SAPISID|__Secure|LOGIN_INFO|datasyncId|delegatedSessionId|clickTracking|trackingParams|cookie/i, "session data");
    assert.doesNotMatch(text, /ggpht|googleusercontent|ytimg|googlevideo/, "real image or video address");
    assert.doesNotMatch(text, /"UC(?!channel)[\w-]{10,}"/, "real channel");
    assert.doesNotMatch(text, /(?:v=|shorts\/)(?!video\d{6})[\w-]{11}/, "real video");
    for (const [, value] of text.matchAll(/"([\w%+/=-]{25,})"(?!:)/g)) {
      assert.match(value!, /^([A-Z0-9_]+|[a-z]+(-[a-z]+)+|\/youtubei\/[a-z0-9_/]+)$/, "long opaque value");
    }
  });
}

test("personal data is replaced and structure is kept", () => {
  const out = JSON.stringify(anonymize({
    responseContext: { visitorData: "CgtEXAMPLE" },
    title: { simpleText: "Juana Pérez" }, email: "juana@example.com", note: "JUANA",
    lengthText: { simpleText: "1:02:03" }, badge: { text: "EN VIVO" }, iconType: "YOUTUBE_SHORTS_BRAND_24",
    videoId: "abcdefghijk", again: { url: "/watch?v=abcdefghijk&list=PLsecret&pp=xyz" },
    browseId: "UCabcdefghijklmnopqrstuv", own: { playlistId: "WL" }, history: { browseId: "FEhistory" },
    token: "4qmFsgKtoken", image: "https://yt3.ggpht.com/face", at: 1766800000000,
  }));
  assert.doesNotMatch(out, /juana|secret|abcdefghijk|ggpht|4qmF|xyz|Cgt|17668/i);
  for (const kept of ["1:02:03", "EN VIVO", "YOUTUBE_SHORTS_BRAND_24", '"videoId":"video000001"', "/watch?v=video000001&list=PLlist0001", "WL", "FEhistory"]) assert.ok(out.includes(kept), kept);
});
