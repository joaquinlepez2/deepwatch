// Registers the interceptor for the current mode and is the only writer of the usage counter.
// It keeps nothing in memory, because Firefox may suspend it.
import { readMode } from "./mode.ts";
import { USAGE_KEY, addTime, markWarned, readUsage, shouldWarn } from "./usage.ts";

// The registration survives restarts, so the filter is ready before the first page. The mode only changes
// with the managed storage file, which Firefox reads when it starts.
const registerInterceptor = async () => {
  const file = `interceptor-${await readMode()}.js`;
  const [current] = await browser.scripting.getRegisteredContentScripts({ ids: ["interceptor"] });
  if (current?.js?.[0]?.endsWith(file)) return;
  if (current) await browser.scripting.unregisterContentScripts({ ids: ["interceptor"] });
  await browser.scripting.registerContentScripts([{
    id: "interceptor", js: [file], matches: browser.runtime.getManifest().host_permissions!,
    runAt: "document_start", world: "MAIN", persistAcrossSessions: true,
  }]);
};
registerInterceptor();
browser.runtime.onStartup.addListener(() => {}); // Wakes this script when Firefox starts, in case the mode changed.

export interface ActivityReport { type: "activity"; elapsed: number; visible: boolean }

const record = async ({ elapsed, visible }: ActivityReport): Promise<{ warn: boolean }> => {
  const now = Date.now();
  let usage = addTime(readUsage((await browser.storage.local.get(USAGE_KEY))[USAGE_KEY]), elapsed, now);
  // A hidden tab cannot show the warning, so it waits for a visible one.
  const warn = visible && shouldWarn(usage, now);
  if (warn) usage = markWarned(usage, now);
  await browser.storage.local.set({ [USAGE_KEY]: usage });
  return { warn };
};

// One report at a time, so that two tabs do not overwrite each other.
let queue: Promise<unknown> = Promise.resolve();
browser.runtime.onMessage.addListener((message: ActivityReport) => {
  if (message?.type !== "activity" || typeof message.elapsed !== "number") return;
  const result = queue.then(() => record(message));
  queue = result.catch(() => {});
  return result;
});
