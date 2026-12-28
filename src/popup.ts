// LIM-05: read-only summary.
import { readMode } from "./mode.ts";
import { USAGE_KEY, formatDuration, readUsage, remaining, usedToday, weeklyTotals } from "./usage.ts";

const show = async () => {
  const usage = readUsage((await browser.storage.local.get(USAGE_KEY))[USAGE_KEY]), now = Date.now();
  document.getElementById("mode")!.textContent = await readMode();
  document.getElementById("today")!.textContent = formatDuration(usedToday(usage, now));
  document.getElementById("left")!.textContent = formatDuration(remaining(usage, now));
  document.getElementById("weeks")!.replaceChildren(...weeklyTotals(usage, now).map(({ start, ms }, i) => {
    const row = document.createElement("tr");
    const [, month, day] = start.split("-");
    for (const text of [i ? `Desde el ${day}/${month}` : "Esta semana", formatDuration(ms)]) row.append(Object.assign(document.createElement("td"), { textContent: text }));
    return row;
  }));
};
browser.storage.local.onChanged.addListener(show);
show();
