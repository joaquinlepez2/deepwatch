// EST: rules of study mode over YouTube's data and addresses. Pure.
import { gridOf } from "./home.ts";

// YouTube publishes no types for its data.
type Data = any;
/** EST-03 CA2. */
export const isBlockedInStudy = (path: string): boolean => /^\/feed\/(subscriptions|trending|explore)\b/.test(path);

/** EST-01 CA1. */
export const emptyHome = (data: Data): void => {
  const grid = gridOf(data);
  if (!grid) return;
  delete grid.header;
  grid.contents = [];
};

/** EST-01 CA4: results come one by one; shelves such as "Para ti" group other things. */
export const removeShelves = (data: Data): void => {
  if (!data || typeof data !== "object") return;
  const section = data.itemSectionRenderer;
  if (Array.isArray(section?.contents)) section.contents = section.contents.filter((item: Data) => !Object.keys(item ?? {}).some((key) => /shelf|horizontalCardList/i.test(key)));
  Object.values(data).forEach(removeShelves);
};
