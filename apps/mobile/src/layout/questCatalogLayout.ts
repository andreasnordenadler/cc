export type QuestCatalogSource = "official" | "community" | "library";
export type QuestCatalogDetail = "official-detail" | "current-detail" | "completed-detail" | "custom-detail";
export type QuestCatalogSelection = {
  id: string;
  source: QuestCatalogSource | null;
  presentation: "preview" | QuestCatalogDetail;
};

// Two readable columns, with a shared gutter, on an unfolded phone.
export const QUEST_CATALOG_PANE_GAP = 12;
const MIN_TWO_PANE_EFFECTIVE_WIDTH = 620;
const MIN_EFFECTIVE_PANE_WIDTH = 300;

type QuestCatalogLayoutMetrics = { contentWidth: number; fontScale: number };

export function getQuestCatalogLayout({ contentWidth, fontScale }: QuestCatalogLayoutMetrics) {
  const width = Number.isFinite(contentWidth) ? Math.max(0, contentWidth) : 0;
  const scale = Number.isFinite(fontScale) ? Math.max(1, fontScale) : 1;
  const paneSpace = width - QUEST_CATALOG_PANE_GAP;
  const minimumPaneWidth = MIN_EFFECTIVE_PANE_WIDTH * scale;
  if (width / scale < MIN_TWO_PANE_EFFECTIVE_WIDTH || paneSpace < minimumPaneWidth * 2) {
    return { mode: "single" as const, listWidth: undefined, previewWidth: undefined };
  }

  // Give the list a slight preference without letting its intrinsic content
  // width squeeze the preview, as flexible Yoga columns can on Android.
  const listWidth = Math.min(paneSpace - minimumPaneWidth, Math.max(minimumPaneWidth, paneSpace * 1.05 / 2.05));
  return { mode: "two-pane" as const, listWidth, previewWidth: paneSpace - listWidth };
}

export function shouldSplitQuestCatalog(metrics: QuestCatalogLayoutMetrics): boolean {
  return getQuestCatalogLayout(metrics).mode === "two-pane";
}

// Keep the preview in view as the shared outer scroll view moves down the list.
// Limit the visual offset to the height of the split region so it cannot cover
// unrelated content after the catalog ends.
export function questCatalogPreviewOffset({ scrollY, catalogTop, splitHeight, previewHeight }: { scrollY: number; catalogTop: number; splitHeight: number; previewHeight: number }): number {
  if (![scrollY, catalogTop, splitHeight, previewHeight].every(Number.isFinite) || splitHeight <= 0 || previewHeight <= 0) return 0;
  return Math.min(Math.max(0, scrollY + 10 - catalogTop), Math.max(0, splitHeight - previewHeight));
}

export function previewCatalogQuest(source: QuestCatalogSource, id: string): QuestCatalogSelection {
  return { id, source, presentation: "preview" };
}

// Changing presentation never depends on viewport size. In-flight forms remain
// in their original native modal while the catalog can change its layout.
export function transitionCatalogDetail(current: QuestCatalogSelection | null, presentation: QuestCatalogDetail, id: string | null): QuestCatalogSelection | null {
  if (id !== null) return { id, source: current?.id === id ? current.source : null, presentation };
  if (current?.presentation !== presentation) return current;
  return current.source ? { ...current, presentation: "preview" } : null;
}

export function catalogDetailId(selection: QuestCatalogSelection | null, presentation: QuestCatalogDetail): string | null {
  return selection?.presentation === presentation ? selection.id : null;
}

// A filtered, deleted, private, or otherwise unavailable row cannot leave a
// stale detail in a different catalog's pane. Derive it only from this list.
export function catalogPreviewId(selection: QuestCatalogSelection | null, source: QuestCatalogSource, visibleIds: readonly string[]): string | null {
  return selection?.source === source && visibleIds.includes(selection.id) ? selection.id : null;
}

// Folding preserves a previously chosen, still-visible overview. A normal
// compact row opens a native detail directly and has no preview source.
export function shouldShowCompactCatalogPreview(splitCatalog: boolean, selection: QuestCatalogSelection | null, visiblePreviewId: string | null): boolean {
  return !splitCatalog && selection?.presentation === "preview" && selection.source !== null && selection.id === visiblePreviewId;
}

export function dismissCatalogPreview(selection: QuestCatalogSelection | null): QuestCatalogSelection | null {
  // A stale Back tap must not close a detail form that has already opened.
  return selection?.presentation === "preview" ? null : selection;
}
