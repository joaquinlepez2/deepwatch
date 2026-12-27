// FIL-01 and FIL-04: Shorts entries, end screens, previews and notifications in YouTube's data. Pure.

// YouTube publishes no types for its data.
type Data = any;
const HIDDEN_PAGES = /^\/(shorts(\/|$)|feed\/(trending|explore)\b)/;

const urlOf = (o: Data): string => (o?.navigationEndpoint ?? o?.endpoint)?.commandMetadata?.webCommandMetadata?.url ?? "";
const isHidden = (item: Data): boolean => {
  if (!item || typeof item !== "object") return false;
  if (item.notificationTopbarButtonRenderer || item.animatedThumbnailOverlayViewModel) return true;
  const entry = item.guideEntryRenderer ?? item.pivotBarItemRenderer;
  if (entry) return HIDDEN_PAGES.test(urlOf(entry)) || entry.pivotIdentifier === "FEshorts";
  // The open tab stays, or the page would have no content.
  return !!item.tabRenderer && !item.tabRenderer.selected && /\/shorts$/.test(urlOf(item.tabRenderer));
};

/** Works in place. */
export const removeDistractions = (data: Data): void => {
  if (!data || typeof data !== "object") return;
  if (Array.isArray(data)) {
    const kept = data.filter((item) => !isHidden(item));
    if (kept.length < data.length) data.splice(0, data.length, ...kept);
  } else {
    delete data.playerOverlayRenderer?.endScreen;
    // What makes a thumbnail play when hovered or scrolled into view.
    for (const card of [data.videoRenderer, data.videoWithContextRenderer, data.compactVideoRenderer, data.gridVideoRenderer, data.lockupViewModel]) {
      if (card) for (const key of ["richThumbnail", "inlinePlaybackEndpoint", "itemPlayback"]) delete card[key];
    }
  }
  Object.values(data).forEach(removeDistractions);
};
