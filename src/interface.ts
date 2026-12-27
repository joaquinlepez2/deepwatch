// Runs isolated from the page. The attribute scopes the fallback CSS and shows that the extension is active.
import { startDailyLimit } from "./daily-limit.ts";
import { startLoadMore } from "./load-more.ts";
document.documentElement.dataset.deepwatch = browser.runtime.getManifest().version;
startDailyLimit();
startLoadMore();
