// FIL-03: decides which requests wait for "Cargar más". Pure: no browser.
import type { Diagnostic } from "./filters.ts";

// YouTube publishes no types for its data.
type Data = any;
/** Videos that one click tries to bring, and how many more batches it may request for that. */
export const BATCH_VIDEOS = 5;
export const EXTRA_BATCHES = 3;

/** CA5: the home feed and the related videos never offer more. */
export const hasLoadMore = (path: string): boolean => !/^\/($|\?|watch\b|shorts\b)/.test(path);

/**
 * Continuations that YouTube requests on its own at the end of a list. They come after other items;
 * one that is alone fills a panel the user has just opened, and must not wait.
 * With `commentsOnly`, only the ones that follow comments (FIL-04 CA3).
 */
export const scrollTokens = (data: Data, commentsOnly = false, found: string[] = []): string[] => {
  if (!data || typeof data !== "object") return found;
  if (Array.isArray(data) && data.length > 1 && (!commentsOnly || data.some((item) => item?.commentThreadRenderer))) {
    for (const item of data) {
      if (item?.continuationItemRenderer?.button && commentsOnly) continue; // Already waits for a click.
      const token = item?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
      if (typeof token === "string") found.push(token);
    }
  }
  for (const value of Object.values(data)) scrollTokens(value, commentsOnly, found);
  return found;
};

export interface Batch { data: Data; tokens: string[]; kept: number; removed: number }
export const toBatch = (data: Data, tokens: string[], d: Diagnostic): Batch => ({ data, tokens, kept: d.kept, removed: d.shorts + d.tooShort + d.unknownDuration });

/** The filter removed videos and left none. A batch with other content, such as posts, is not empty. */
export const isEmpty = (b: Batch): boolean => b.kept === 0 && b.removed > 0;

const ACTIONS = ["onResponseReceivedCommands", "onResponseReceivedActions", "onResponseReceivedEndpoints"];
/** The list that YouTube appends to the page. */
export const appended = (data: Data): Data[] | undefined =>
  ACTIONS.flatMap((key) => data?.[key] ?? []).map((a: Data) => a?.appendContinuationItemsAction?.continuationItems).find(Array.isArray);

/**
 * CA2 and CA3: while the filter leaves fewer than BATCH_VIDEOS, adds up to EXTRA_BATCHES more to the first one.
 * If a request fails, what was already gathered stays.
 */
export const gatherBatches = async (first: Batch, request: (token: string) => Promise<Batch | null>): Promise<Batch> => {
  const all = { ...first }, items = appended(first.data);
  let last = first;
  for (let extra = 0; items && all.removed > 0 && all.kept < BATCH_VIDEOS && last.tokens[0] && extra < EXTRA_BATCHES; extra++) {
    const next = await request(last.tokens[0]).catch(() => null), more = appended(next?.data);
    if (!next || !more) break;
    // The new end of the list replaces the previous one.
    items.splice(0, items.length, ...items.filter((item) => !item?.continuationItemRenderer), ...more);
    // Shared data that the new cards may refer to.
    const mutations = next.data.frameworkUpdates?.entityBatchUpdate?.mutations;
    if (mutations) {
      const updates = ((first.data.frameworkUpdates ??= {}).entityBatchUpdate ??= {});
      updates.mutations = [...(updates.mutations ?? []), ...mutations];
    }
    all.kept += next.kept; all.removed += next.removed; all.tokens = next.tokens;
    last = next;
  }
  return all;
};
