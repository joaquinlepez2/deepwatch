// FIL-05: notices when YouTube changes the structure of the sections that recommend videos. Pure.
import type { Diagnostic } from "./filters.ts";

// YouTube publishes no types for its data.
type Data = any;
export type Section = "inicio" | "relacionados";

const find = (o: Data, key: RegExp): Data => {
  if (!o || typeof o !== "object") return undefined;
  for (const [k, v] of Object.entries(o)) if (key.test(k)) return v;
  for (const v of Object.values(o)) { const found = find(v, key); if (found) return found; }
  return undefined;
};
const hasVideos = (o: Data): boolean => /"(videoId|contentId)":|\/watch\?v=/.test(JSON.stringify(o ?? null));

export const sectionOf = (path: string): Section | null => (/^\/($|\?)/.test(path) ? "inicio" : /^\/watch\b/.test(path) ? "relacionados" : null);

/**
 * Call it before filtering. `count` runs the filter over a copy of the section.
 * Returns null if the data does not include the section and it was not expected.
 */
export const isRecognized = (section: Section, data: Data, expected: boolean, count: (part: Data) => Diagnostic): boolean | null => {
  let part: Data;
  if (section === "inicio") part = find(data?.contents, /^richGridRenderer$/)?.contents;
  else {
    const watch = find(data, /^(two|single)ColumnWatchNextResults$/);
    if (!watch) return expected ? false : null;
    part = watch.secondaryResults ?? watch.results?.results?.contents?.filter((c: Data) => c?.itemSectionRenderer?.sectionIdentifier === "related-items");
    // Some videos have no related ones. The filter still covers known cards anywhere else in the data.
    if (!part || (Array.isArray(part) && !part.length)) return true;
  }
  if (!Array.isArray(part) && section === "inicio") return expected ? false : null;
  const found = count(part);
  return found.shorts + found.tooShort + found.unknownDuration + found.kept > 0 || !hasVideos(part);
};
