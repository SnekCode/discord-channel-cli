/**
 * Custom checkbox prompt with type-to-filter
 *
 * Combines checkbox multi-select with inline filtering.
 * Left/right arrows toggle selection, type to filter (including spaces), enter to submit.
 */

import {
  createPrompt,
  useState,
  useKeypress,
  useMemo,
  usePrefix,
  isEnterKey,
  isUpKey,
  isDownKey,
  isBackspaceKey,
} from "@inquirer/core";

import {
  COLORS,
  CHECKBOX_ICONS,
  filterChoices,
  getVisibleWindow,
  formatFilterDisplay,
  isPrintableKey,
} from "./prompt-utils.js";

export type CheckboxChoice = {
  name: string;
  value: string;
  checked?: boolean;
};

type CheckboxFilterConfig = {
  message: string;
  choices: CheckboxChoice[];
  pageSize?: number;
};

export let createCheckboxFilterPrompt = createPrompt<string[], CheckboxFilterConfig>(
  (config, done) => {
    let { message, choices, pageSize = 10 } = config;

    let [checked, setChecked] = useState<Set<string>>(() => {
      let set = new Set<string>();
      for (let choice of choices) {
        if (choice.checked) {
          set.add(choice.value);
        }
      }
      return set;
    });

    let [cursor, setCursor] = useState(0);
    let [filter, setFilter] = useState("");
    let prefix = usePrefix({});

    let filteredChoices = useMemo(
      () => filterChoices(choices, filter),
      [choices, filter]
    );

    let visibleCursor = Math.min(cursor, filteredChoices.length - 1);
    if (visibleCursor < 0) visibleCursor = 0;

    useKeypress((key, rl) => {
      if (isEnterKey(key)) {
        done([...checked]);
      } else if (key.name === "a" && !key.ctrl) {
        // 'a' to select all visible
        let newChecked = new Set(checked);
        for (let choice of filteredChoices) {
          newChecked.add(choice.value);
        }
        setChecked(newChecked);
      } else if (key.name === "i" && !key.ctrl) {
        // 'i' to invert visible selection
        let newChecked = new Set(checked);
        for (let choice of filteredChoices) {
          if (newChecked.has(choice.value)) {
            newChecked.delete(choice.value);
          } else {
            newChecked.add(choice.value);
          }
        }
        setChecked(newChecked);
      } else if (key.name === "c" && key.ctrl) {
        if (filter) {
          setFilter("");
          setCursor(0);
        }
      } else if (isUpKey(key)) {
        setCursor(Math.max(0, visibleCursor - 1));
      } else if (isDownKey(key)) {
        setCursor(Math.min(filteredChoices.length - 1, visibleCursor + 1));
      } else if (key.name === "left" || key.name === "right") {
        // Left/right arrows toggle selection
        if (filteredChoices.length > 0) {
          let choice = filteredChoices[visibleCursor];
          let newChecked = new Set(checked);
          if (newChecked.has(choice.value)) {
            newChecked.delete(choice.value);
          } else {
            newChecked.add(choice.value);
          }
          setChecked(newChecked);
        }
      } else if (isBackspaceKey(key)) {
        setFilter(filter.slice(0, -1));
        setCursor(0);
      } else if (isPrintableKey(key)) {
        setFilter(filter + key.name);
        setCursor(0);
      } else if (key.name === "space") {
        // Space is now allowed in filter
        setFilter(filter + " ");
        setCursor(0);
      }
    });

    let { startIndex, endIndex } = getVisibleWindow(
      filteredChoices.length,
      visibleCursor,
      pageSize
    );

    let visibleChoices = filteredChoices.slice(startIndex, endIndex);

    let lines: string[] = [];

    let filterDisplay = formatFilterDisplay(filter);
    lines.push(`${prefix} ${message} ${filterDisplay}`);

    for (let i = 0; i < visibleChoices.length; i++) {
      let choice = visibleChoices[i];
      let isChecked = checked.has(choice.value);
      let icon = isChecked ? CHECKBOX_ICONS.checked : CHECKBOX_ICONS.unchecked;
      let color = isChecked ? COLORS.green : COLORS.dim;
      let isActive = i + startIndex === visibleCursor;
      let pointer = isActive ? "❯" : " ";
      let line = `${pointer}${color}${icon}${COLORS.reset} ${choice.name}`;
      lines.push(line);
    }

    let selectedCount = checked.size;
    let totalCount = choices.length;

    lines.push(
      `${COLORS.dim}↑↓ navigate • ←→ toggle • a all • i invert • enter submit${COLORS.reset} ` +
        `${COLORS.green}${selectedCount}/${totalCount}${COLORS.reset}`
    );

    return lines.join("\n");
  }
);
