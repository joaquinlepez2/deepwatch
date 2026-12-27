// Turns raw YouTube data into fixtures that are safe to publish.
// Allowlist: a string survives only if it is a known harmless value. Everything else is replaced.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

// Tracking, session and playback noise that no filter reads.
const DROPPED = /^(responseContext|frameworkUpdates|trackingParams|clickTrackingParams|loggingContext|loggingDirectives|rendererContext|accessibility|accessibilityData|accessibilityText|a11yLabel|itemPlayback|inlinePlaybackEndpoint|menu|menuButton|thumbnailHoverOverlay\w*|topbar|richThumbnail|movingThumbnails|playerParams|params|serializedShareEntity|attestation|adSlotLoggingData|watchEndpointSupportedOnesieConfig|lottieData|entityKey|.*EntityKey|.*TargetId|targetId|visitorData|query|macroMarkersListRenderer|engagementPanels|percentDurationWatched|startTimeSeconds)$/;
const ENUM = /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/;
const DURATION = /^(\d+:)?\d{1,2}:\d{2}$/;
const LABELS = new Set(["Shorts", "SHORTS", "EN VIVO", "EN DIRECTO", "LIVE", "ESTRENO", "Estreno", "PREMIERE", "Premiere", "PRÓXIMAMENTE", "UPCOMING"]);
// Watch later (WL) and Liked (LL) have the same identifier for everybody.
const BROWSE_IDS = /^(FE[a-z_]+|SP[a-z_]+|(VL)?(WL|LL))$/;
const PAGE_PATHS = /^\/(feed\/[a-z_]+|shorts\/?|gaming|premium|reporthistory|youtubei\/v1\/[a-z_/]+)?$/;
const FAKE = /^(video\d{6}|UCchannel\d{4}|(VL)?PLlist\d{4}|\/watch\?v=video\d{6}(&list=(PLlist\d{4}|WL|LL))?|\/shorts\/video\d{6}|\/playlist\?list=(PLlist\d{4}|WL|LL)|\/@channel\d{4}(\/[a-z]+)?|\/channel\/UCchannel\d{4}|token|text|https:\/\/example\.invalid\/)$/;

export const isSafe = (value: string): boolean =>
  value === "" || DURATION.test(value) || LABELS.has(value) || BROWSE_IDS.test(value) || PAGE_PATHS.test(value) || FAKE.test(value);

export function anonymize(input: Json): Json {
  const numbered = (make: (n: number) => string) => {
    const known = new Map<string, string>();
    return (real: string) => known.get(real) ?? (known.set(real, make(known.size + 1)), known.get(real)!);
  };
  const video = numbered((n) => "video" + String(n).padStart(6, "0"));
  const channel = numbered((n) => "UCchannel" + String(n).padStart(4, "0"));
  const handle = numbered((n) => "/@channel" + String(n).padStart(4, "0"));
  const otherList = numbered((n) => "PLlist" + String(n).padStart(4, "0"));
  const list = (real: string) => (/^(WL|LL)$/.test(real) ? real : otherList(real));

  const replaceString = (value: string, key: string): string => {
    if (isSafe(value)) return value;
    // Enums are kept only under keys that hold types, never under free text or identifiers.
    if (ENUM.test(value) && /(type|style|iconName|imageName|status|signal|size|state|layout|position)$/i.test(key)) return value;
    // Names of page sections, the same for everybody.
    if (/^(section|panel)Identifier$/.test(key) && /^[a-z]+(-[a-z]+)+$/.test(value)) return value;
    if (/^(videoId|contentId|videoIds)$/.test(key)) return /^[\w-]{11}$/.test(value) ? video(value) : list(value);
    if (key === "playlistId") return list(value);
    if (key === "browseId") return value.startsWith("UC") ? channel(value) : value.startsWith("VL") ? "VL" + list(value.slice(2)) : "text";
    if (key === "token" || key === "continuation") return "token";
    const url = value.replace(/^https:\/\/(www|m)\.youtube\.com(?=\/)/, "");
    const path = /^\/(?:watch\?(?:.*&)?v=|shorts\/)([\w-]{11})/.exec(url);
    if (path) {
      if (url.startsWith("/shorts/")) return "/shorts/" + video(path[1]!);
      const l = /[?&]list=([\w-]+)/.exec(url);
      return "/watch?v=" + video(path[1]!) + (l ? "&list=" + list(l[1]!) : "");
    }
    const other = /^\/playlist\?list=([\w-]+)/.exec(url);
    if (other) return "/playlist?list=" + list(other[1]!);
    const at = /^(\/@[^/?]+)(\/(?:videos|shorts|streams|playlists|community|posts|featured|podcasts|releases|courses|search|about|live))?/.exec(url);
    if (at) return handle(at[1]!) + (at[2] ?? "");
    const ch = /^\/channel\/(UC[\w-]+)/.exec(url);
    if (ch) return "/channel/" + channel(ch[1]!);
    if (/^(https?:)?\/\//.test(value)) return "https://example.invalid/";
    return "text";
  };

  const walk = (value: Json, key: string): Json => {
    if (Array.isArray(value)) return value.map((v) => walk(v, key));
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).filter(([k]) => !DROPPED.test(k)).map(([k, v]) => [k, walk(v, k)]));
    }
    if (typeof value === "string") return replaceString(value, key);
    if (typeof value === "number") return Math.abs(value) > 1e6 ? 0 : value; // Timestamps and long identifiers.
    return value;
  };
  return walk(input, "");
}

if (import.meta.main) {
  const raw = join(homedir(), ".cache", "deepwatch-raw"), out = join(import.meta.dirname, "..", "tests", "fixtures");
  mkdirSync(out, { recursive: true });
  for (const file of readdirSync(raw).filter((f) => f.endsWith(".json"))) {
    const text = JSON.stringify(anonymize(JSON.parse(readFileSync(join(raw, file), "utf8"))), null, 1) + "\n";
    writeFileSync(join(out, basename(file)), text);
    console.log(file, text.length);
  }
}
