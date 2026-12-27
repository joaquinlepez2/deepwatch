// FIL-03: decides which requests wait for "Cargar más". Pure: no browser.
import type { Diagnostic } from "./filters.ts";

// YouTube publishes no types for its data.
type Data = any;
/** After an empty batch, how many more are requested without asking again. */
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

/** The filter removed videos and left none. A batch with other content, such as posts, is not empty. */
export const isEmptyBatch = (d: Diagnostic): boolean => d.kept === 0 && d.shorts + d.tooShort + d.unknownDuration > 0;

export interface Batch { data: Data; tokens: string[]; empty: boolean }
/** CA3: goes past empty batches, up to EXTRA_BATCHES more, and returns the last one read. */
export const skipEmptyBatches = async (first: Batch, request: (token: string) => Promise<Batch | null>): Promise<Batch> => {
  let batch = first;
  for (let extra = 0; batch.empty && batch.tokens[0] && extra < EXTRA_BATCHES; extra++) {
    const next = await request(batch.tokens[0]);
    if (!next) break;
    batch = next;
  }
  return batch;
};
