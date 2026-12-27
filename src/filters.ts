// Pure filters over YouTube's data. Structures come from pruebas/pt-1 and tests/fixtures.
import { MIN_DURATION_SECONDS } from "./config.ts";
import type { Mode } from "./mode.ts";

// YouTube publishes no types for its data.
type Data = any;
export type Item = { kind: "short" } | { kind: "video"; id: string; seconds: number | null; live: boolean } | { kind: "other" };
export interface Diagnostic { shorts: number; tooShort: number; unknownDuration: number; kept: number }

export const parseDuration = (text: unknown): number | null => {
  const m = typeof text === "string" ? /^\s*(?:(\d+):)?(\d{1,2}):(\d{2})\s*$/.exec(text) : null;
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
};
const textOf = (o: Data): string | undefined => o?.simpleText ?? o?.runs?.map((r: Data) => r.text).join("") ?? o?.content;

// Only badges over the thumbnail count: the channel avatar has its own "live" badge, unrelated to the video.
const thumbnailBadges = (image: Data): Data[] => {
  const overlays: Data[] = image?.thumbnailViewModel?.overlays ?? [];
  return overlays.flatMap((o) => o?.thumbnailBottomOverlayViewModel?.badges ?? o?.thumbnailOverlayBadgeViewModel?.thumbnailBadges ?? []).map((b) => b?.thumbnailBadgeViewModel);
};

// Styles do not depend on the language. How premieres are marked is still unknown.
const isLive = (video: Data): boolean => !!video.badges?.some((b: Data) => b?.metadataBadgeRenderer?.style === "BADGE_STYLE_TYPE_LIVE_NOW");

export const classify = (item: Data): Item => {
  const o = item?.richItemRenderer?.content ?? item?.richSectionRenderer?.content ?? item;
  if (!o || typeof o !== "object") return { kind: "other" };
  const shelf = o.richShelfRenderer, grid: Data[] | undefined = o.gridShelfViewModel?.contents;
  if (o.reelShelfRenderer || o.reelItemRenderer || o.shortsLockupViewModel || shelf?.isShorts ||
      shelf?.icon?.iconType === "YOUTUBE_SHORTS_BRAND_24" || (grid?.length && grid.every((i) => i?.shortsLockupViewModel))) return { kind: "short" };
  const video = o.videoRenderer ?? o.compactVideoRenderer ?? o.gridVideoRenderer ?? o.videoWithContextRenderer;
  if (video?.videoId) return { kind: "video", id: video.videoId, seconds: parseDuration(textOf(video.lengthText)), live: isLive(video) };
  const lockup = o.lockupViewModel;
  if (lockup?.contentType === "LOCKUP_CONTENT_TYPE_VIDEO") {
    const badges = thumbnailBadges(lockup.contentImage);
    return { kind: "video", id: lockup.contentId, seconds: badges.map((b) => parseDuration(b?.text)).find((s) => s !== null) ?? null,
      live: badges.some((b) => b?.badgeStyle === "THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE") };
  }
  return { kind: "other" };
};

/** FIL-02 CA5 and CA6: own lists, library and history have no minimum, and neither does study mode. */
export const hasMinimum = (mode: Mode, path: string, browseId?: string): boolean => {
  if (mode === "estudio") return false;
  if (browseId) return !/^(FEhistory|FElibrary|VLWL|VLLL)$/.test(browseId);
  return !/^\/(feed\/(history|library|you)\b|playlist\?(.*&)?list=(WL|LL)(&|$))/.test(path);
};

// A shelf left without videos would still show its title.
const isEmptyShelf = (item: Data): boolean => {
  const o = item?.richSectionRenderer?.content ?? item;
  return [o?.richShelfRenderer?.contents, o?.gridShelfViewModel?.contents, o?.shelfRenderer?.content?.verticalListRenderer?.items,
    o?.shelfRenderer?.content?.horizontalListRenderer?.items].some((list) => Array.isArray(list) && !list.length);
};

/** Removes, in place, Shorts and, if `minimum` is set, videos under MIN_DURATION_SECONDS or without a known duration. */
export const filterItems = (data: Data, { minimum }: { minimum: boolean }): Diagnostic => {
  const count: Diagnostic = { shorts: 0, tooShort: 0, unknownDuration: 0, kept: 0 };
  const keep = (item: Data): boolean => {
    const c = classify(item);
    if (c.kind === "short") { count.shorts++; return false; }
    if (c.kind === "other") return true;
    if (minimum && !c.live && c.seconds === null) { count.unknownDuration++; return false; }
    if (minimum && !c.live && c.seconds! < MIN_DURATION_SECONDS) { count.tooShort++; return false; }
    count.kept++;
    return true;
  };
  const walk = (o: Data): void => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) {
      const kept = o.filter(keep);
      kept.forEach(walk);
      const shown = kept.filter((item) => !isEmptyShelf(item));
      if (shown.length < o.length) o.splice(0, o.length, ...shown);
    } else Object.values(o).forEach(walk);
  };
  walk(data);
  return count;
};
