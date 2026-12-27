// Page side of the fixed home list: gathers the videos and puts the list in YouTube's data.
import { HOME_VIDEO_COUNT } from "./config.ts";
import { MAX_REQUESTS, addVideos, gridOf, tokenOf } from "./home.ts";
import { appended } from "./paging.ts";

export const GET_EVENT = "deepwatch:home-get", SAVE_EVENT = "deepwatch:home-save", LIST_EVENT = "deepwatch:home-list";
// YouTube publishes no types for its data.
type Data = any;

export function startHomeFeed() {
  const tokens = new Set<string>();
  let ready: Data[] | null = null, gathered: Data[] = [];

  document.addEventListener(LIST_EVENT, (e) => { ready = JSON.parse((e as CustomEvent).detail); });
  /** Asks the extension and waits for the list it has stored, or null. */
  const ask = (event: Event) => new Promise<Data[] | null>((resolve) => {
    const done = () => { clearTimeout(timer); document.removeEventListener(LIST_EVENT, done); resolve(ready); };
    const timer = setTimeout(() => { ready = null; done(); }, 5000);
    document.addEventListener(LIST_EVENT, done);
    document.dispatchEvent(event);
  });
  // The first tab to save wins, so the stored list may be another one.
  const save = async (items: Data[]) => (await ask(new CustomEvent(SAVE_EVENT, { detail: JSON.stringify(items) }))) ?? items;

  return {
    isMore: (token?: string): boolean => !!token && tokens.has(token),

    /** The page data cannot wait. Unless the list is here already, it leaves only YouTube's request for more. */
    initial(data: Data): void {
      const grid = gridOf(data);
      if (!grid) return;
      delete grid.header;
      if (ready) { grid.contents = ready; return; }
      const token = tokenOf(grid.contents);
      addVideos(gathered, grid.contents);
      if (token) {
        tokens.add(token);
        grid.contents = grid.contents.filter((i: Data) => i?.continuationItemRenderer);
      } else if (gathered.length) {
        grid.contents = gathered;
        void save(gathered);
      }
    },

    /** Answers a request of the home feed, already filtered, with the whole list. */
    async fill(data: Data, request: (token: string) => Promise<{ data: Data } | null>): Promise<void> {
      const grid = gridOf(data), items: Data[] | undefined = grid?.contents ?? appended(data);
      if (!items) return;
      if (grid) { delete grid.header; gathered = []; }
      let list = await ask(new Event(GET_EVENT));
      if (!list) {
        let token = tokenOf(items), failed = false;
        addVideos(gathered, items);
        for (let n = grid ? 0 : 1; gathered.length < HOME_VIDEO_COUNT && token && n < MAX_REQUESTS; n++) {
          const more = appended((await request(token).catch(() => null))?.data);
          if (!more) { failed = true; break; }
          addVideos(gathered, more);
          token = tokenOf(more);
        }
        // A list cut short by the network is shown, but not kept for hours.
        list = gathered.length && !failed ? await save(gathered) : gathered;
      }
      items.splice(0, items.length, ...(list.length ? list : items.filter((i) => !i?.continuationItemRenderer)));
    },
  };
}
