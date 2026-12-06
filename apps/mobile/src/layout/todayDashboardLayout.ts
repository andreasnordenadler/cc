export type TodayDashboardLayoutMetrics = {
  width: number;
  fontScale: number;
  safeLeft: number;
  safeRight: number;
};

export const TODAY_DASHBOARD_MAX_WIDTH = 1080;
export const TODAY_DASHBOARD_PANE_GAP = 16;

// Match MobileShell's 10dp content padding on each side. The SafeAreaView
// already applies the safe insets; account for them only in this calculation.
export const MOBILE_CONTENT_HORIZONTAL_PADDING = 10;
const MIN_EFFECTIVE_PANE_WIDTH = 300;

function safeLength(value: number) {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

export function getTodayDashboardLayout({ width, fontScale, safeLeft, safeRight }: TodayDashboardLayoutMetrics) {
  const availableWidth = Math.max(0, safeLength(width) - safeLength(safeLeft) - safeLength(safeRight) - MOBILE_CONTENT_HORIZONTAL_PADDING * 2);
  const contentWidth = Math.min(availableWidth, TODAY_DASHBOARD_MAX_WIDTH);
  const paneWidth = (contentWidth - TODAY_DASHBOARD_PANE_GAP) / 2;
  const effectiveFontScale = Number.isFinite(fontScale) ? Math.max(1, fontScale) : 1;

  return paneWidth / effectiveFontScale >= MIN_EFFECTIVE_PANE_WIDTH
    ? { mode: "two-pane" as const, paneWidth }
    : { mode: "single" as const, paneWidth: undefined };
}
