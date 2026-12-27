// OCI-01 and OCI-02: the fixed list of the home feed. Pure.
import { HOME_REFRESH_HOURS, HOME_VIDEO_COUNT } from "./config.ts";
import { classify, filterItems } from "./filters.ts";

// YouTube publishes no types for its data.
type Data = any;
export const HOME_KEY = "home", MAX_REQUESTS = 10;
export interface SavedHome { at: number; items: Data[] }

const idOf = (item: Data): string | null => {
  const c = item?.richItemRenderer ? classify(item) : null;
  return c?.kind === "video" ? c.id : null;
};
export const tokenOf = (items: Data[]): string | undefined =>
  items.map((i) => i?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token).find((t) => typeof t === "string");
export const gridOf = (data: Data): Data | undefined =>
  (data?.contents?.twoColumnBrowseResultsRenderer ?? data?.contents?.singleColumnBrowseResultsRenderer)?.tabs
    ?.map((t: Data) => t?.tabRenderer?.content?.richGridRenderer).find((g: Data) => Array.isArray(g?.contents));

/** Adds the videos of a filtered batch, without repeating any, up to HOME_VIDEO_COUNT. */
export const addVideos = (list: Data[], items: Data[]): void => {
  const ids = new Set(list.map(idOf));
  for (const item of items) {
    const id = idOf(item);
    if (!id || ids.has(id) || list.length >= HOME_VIDEO_COUNT) continue;
    ids.add(id);
    list.push(item);
  }
};

export const renewsAt = (saved: SavedHome): number => saved.at + HOME_REFRESH_HOURS * 3_600_000;
/** The stored list, if it can still be used. A date in the future means that the clock went back. */
export const freshHome = (stored: unknown, now: number): SavedHome | null => {
  const s = stored as SavedHome | undefined;
  return s && Number.isFinite(s.at) && Array.isArray(s.items) && s.items.length && s.at <= now && now < renewsAt(s) ? s : null;
};

/** The list comes from the page, so it is checked before it is stored. */
export const isValidList = (items: unknown): items is Data[] => {
  if (!Array.isArray(items) || !items.length || items.length > HOME_VIDEO_COUNT) return false;
  const ids = new Set(items.map(idOf));
  return ids.size === items.length && !ids.has(null) && filterItems(structuredClone(items), { minimum: true }).kept === items.length;
};
