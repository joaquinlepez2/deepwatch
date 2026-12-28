// OCI-03 and OCI-04: related videos and what plays next. Pure.
import { MIN_DURATION_SECONDS, RELATED_VIDEO_COUNT } from "./config.ts";
import { classify } from "./filters.ts";

// YouTube publishes no types for its data.
type Data = any;
export interface Length { seconds: number; live: boolean }

/** Durations of the videos that the player data describes. */
export const readLengths = (data: Data, found: Map<string, Length>): void => {
  if (!data || typeof data !== "object") return;
  const v = data.videoDetails;
  if (typeof v?.videoId === "string" && v.lengthSeconds !== undefined) found.set(v.videoId, { seconds: Number(v.lengthSeconds), live: !!(v.isLive || v.isUpcoming) });
  Object.values(data).forEach((value) => readLengths(value, found));
};
/** CA3: a short video gets no related ones. If its duration is unknown, it does. */
export const allowsRelated = (length: Length | undefined): boolean => !length || length.live || length.seconds >= MIN_DURATION_SECONDS;

const findWatch = (o: Data): Data => {
  if (!o || typeof o !== "object") return undefined;
  if (o.contents?.twoColumnWatchNextResults || o.contents?.singleColumnWatchNextResults) return o;
  for (const v of Object.values(o)) { const found = findWatch(v); if (found) return found; }
  return undefined;
};

const describe = (card: Data): { id: string; title: string; by: string } => {
  const l = card.lockupViewModel, v = card.videoWithContextRenderer ?? card.compactVideoRenderer ?? card.videoRenderer;
  const text = (o: Data): string => o?.simpleText ?? o?.runs?.map((r: Data) => r.text).join("") ?? o?.content ?? "";
  const m = l?.metadata?.lockupMetadataViewModel;
  return l
    ? { id: l.contentId, title: text(m?.title), by: text(m?.metadata?.contentMetadataViewModel?.metadataRows?.[0]?.metadataParts?.[0]?.text) }
    : { id: v.videoId, title: text(v.headline ?? v.title), by: text(v.shortBylineText) };
};

// Replaces every mention of the video: address, identifier and thumbnails.
const retarget = (o: Data, id: string): Data => {
  const text = JSON.stringify(o), old = /"videoId":"([\w-]+)"/.exec(text)?.[1];
  const copy = JSON.parse(old ? text.replaceAll(old, id) : text);
  const clean = (x: Data): void => {
    if (!x || typeof x !== "object") return;
    delete x.watchEndpointSupportedOnesieConfig; // Playback address of the previous video.
    Object.values(x).forEach(clean);
  };
  clean(copy);
  return copy;
};

/** With `most` at 0 nothing plays next either (EST-02). Works in place on data that was already filtered. `lengths` says how long the current video is. */
export const limitRelated = (data: Data, lengths: Map<string, Length>, most = RELATED_VIDEO_COUNT): void => {
  const response = findWatch(data);
  if (!response) return;
  const watch = response.contents.twoColumnWatchNextResults ?? response.contents.singleColumnWatchNextResults;
  const max = allowsRelated(lengths.get(response.currentVideoEndpoint?.watchEndpoint?.videoId)) ? most : 0;
  const shown: Data[] = [];
  const prune = (items: Data[]): Data[] => items.filter((item) => {
    const section = item?.itemSectionRenderer;
    if (Array.isArray(section?.contents)) { section.contents = prune(section.contents); return section.contents.length > 0; }
    if (classify(item).kind !== "video" || shown.length >= max) return false;
    shown.push(item);
    return true;
  });
  const side = watch.secondaryResults?.secondaryResults;
  if (Array.isArray(side?.results)) side.results = prune(side.results);
  const main = watch.results?.results;
  if (Array.isArray(main?.contents)) {
    main.contents = main.contents.filter((c: Data) => c?.itemSectionRenderer?.sectionIdentifier !== "related-items" || prune([c]).length > 0);
  }

  // OCI-04 CA3: inside a playlist YouTube already goes on with the next element.
  if (watch.playlist) return;
  const overlay = response.playerOverlays?.playerOverlayRenderer;
  if (!shown.length) { delete watch.autoplay; delete overlay?.autoplay; return; }
  const next = describe(shown[0]);
  for (const set of watch.autoplay?.autoplay?.sets ?? []) {
    for (const key of Object.keys(set)) if (/Video$/.test(key) && key !== "previousButtonVideo") set[key] = retarget(set[key], next.id);
  }
  const card = overlay?.autoplay?.playerOverlayAutoplayRenderer;
  if (card) {
    const changed = retarget(card, next.id);
    delete changed.thumbnailOverlays; // Duration of the previous video.
    delete changed.publishedTimeText;
    delete changed.shortViewCountText;
    overlay.autoplay.playerOverlayAutoplayRenderer = { ...changed, videoTitle: { runs: [{ text: next.title }] }, byline: { runs: [{ text: next.by }] } };
  }
};
