// Runs isolated from the page. The attribute scopes the fallback CSS and shows that the extension is active.
import { startComments } from "./comments.ts";
import { startDailyLimit } from "./daily-limit.ts";
import { startHomeList } from "./home-list.ts";
import { startLoadMore } from "./load-more.ts";
import { startNotices } from "./notices.ts";
import { startSearchBox } from "./search-box.ts";
document.documentElement.dataset.deepwatch = browser.runtime.getManifest().version;
if (startNotices()) {
  startDailyLimit();
  startLoadMore();
  startComments();
  startHomeList();
  startSearchBox();
}
