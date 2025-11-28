/**
 * Shared utilities for custom prompts
 *
 * Common constants and helpers used by tristate and checkbox-filter prompts.
 */

export const COLORS = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  cyan: "\x1b[36m",
} as const;

export const CHECKBOX_ICONS = {
  checked: "◉",
  unchecked: "○",
} as const;

export const TRISTATE_ICONS = {
  default: "○",
  allow: "✓",
  deny: "✗",
} as const;

export type FilterableChoice<T> = {
  name: string;
  value: T;
};

/**
 * Filter choices by search term (case-insensitive)
 */
export let filterChoices = <T>(
  choices: FilterableChoice<T>[],
  filter: string
): FilterableChoice<T>[] => {
  if (!filter) return choices;
  let lower = filter.toLowerCase();
  return choices.filter((c) => c.name.toLowerCase().includes(lower));
};

/**
 * Calculate visible window for pagination
 */
export let getVisibleWindow = (
  totalItems: number,
  cursor: number,
  pageSize: number
): { startIndex: number; endIndex: number } => {
  let startIndex = Math.max(0, cursor - Math.floor(pageSize / 2));
  let endIndex = Math.min(totalItems, startIndex + pageSize);
  if (endIndex - startIndex < pageSize) {
    startIndex = Math.max(0, endIndex - pageSize);
  }
  return { startIndex, endIndex };
};

/**
 * Format the filter display with styling
 */
export let formatFilterDisplay = (filter: string): string => {
  return filter
    ? `${COLORS.cyan}${filter}${COLORS.reset}`
    : `${COLORS.dim}(type to filter)${COLORS.reset}`;
};

/**
 * Check if a key is a printable character for filtering
 */
export let isPrintableKey = (key: { name?: string; ctrl?: boolean }): boolean => {
  return Boolean(
    key.name &&
    key.name.length === 1 &&
    !key.ctrl
  );
};
