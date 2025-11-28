/**
 * Custom 3-state permission selector
 *
 * Cycles through: ○ default → ✓ allow → ✗ deny → ○ default
 * Supports type-to-filter for finding permissions quickly.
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
  TRISTATE_ICONS,
  filterChoices,
  getVisibleWindow,
  formatFilterDisplay,
  isPrintableKey,
} from "./prompt-utils.js";

export type PermissionState = "default" | "allow" | "deny";

export type TristateChoice = {
  name: string;
  value: string;
  state?: PermissionState;
};

export type TristateResult = {
  allow: string[];
  deny: string[];
};

type TristateConfig = {
  message: string;
  choices: TristateChoice[];
  pageSize?: number;
};

const STATE_COLORS = {
  default: COLORS.dim,
  allow: COLORS.green,
  deny: COLORS.red,
} as const;

// Left arrow: cycle default → deny → allow
let cycleLeft = (current: PermissionState): PermissionState => {
  switch (current) {
    case "default":
      return "deny";
    case "deny":
      return "allow";
    case "allow":
      return "default";
  }
};

// Right arrow: cycle default → allow → deny
let cycleRight = (current: PermissionState): PermissionState => {
  switch (current) {
    case "default":
      return "allow";
    case "allow":
      return "deny";
    case "deny":
      return "default";
  }
};

export let createTristatePrompt = createPrompt<TristateResult, TristateConfig>(
  (config, done) => {
    let { message, choices, pageSize = 10 } = config;

    let [states, setStates] = useState<Map<string, PermissionState>>(() => {
      let map = new Map<string, PermissionState>();
      for (let choice of choices) {
        map.set(choice.value, choice.state ?? "default");
      }
      return map;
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
        let allow: string[] = [];
        let deny: string[] = [];
        for (let [value, state] of states) {
          if (state === "allow") allow.push(value);
          if (state === "deny") deny.push(value);
        }
        done({ allow, deny });
      } else if (key.name === "c" && key.ctrl) {
        if (filter) {
          setFilter("");
          setCursor(0);
        }
      } else if (isUpKey(key)) {
        setCursor(Math.max(0, visibleCursor - 1));
      } else if (isDownKey(key)) {
        setCursor(Math.min(filteredChoices.length - 1, visibleCursor + 1));
      } else if (key.name === "left") {
        // Left arrow: cycle deny → default → allow
        if (filteredChoices.length > 0) {
          let choice = filteredChoices[visibleCursor];
          let currentState = states.get(choice.value) ?? "default";
          let newState = cycleLeft(currentState);
          let newStates = new Map(states);
          newStates.set(choice.value, newState);
          setStates(newStates);
        }
      } else if (key.name === "right") {
        // Right arrow: cycle allow → default → deny
        if (filteredChoices.length > 0) {
          let choice = filteredChoices[visibleCursor];
          let currentState = states.get(choice.value) ?? "default";
          let newState = cycleRight(currentState);
          let newStates = new Map(states);
          newStates.set(choice.value, newState);
          setStates(newStates);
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
      let state = states.get(choice.value) ?? "default";
      let icon = TRISTATE_ICONS[state];
      let color = STATE_COLORS[state];
      let isActive = i + startIndex === visibleCursor;
      let pointer = isActive ? "❯" : " ";
      let line = `${pointer}${color}${icon}${COLORS.reset} ${choice.name}`;
      lines.push(line);
    }

    let allowCount = [...states.values()].filter((s) => s === "allow").length;
    let denyCount = [...states.values()].filter((s) => s === "deny").length;

    lines.push(
      `${COLORS.dim}↑↓ navigate • ← (○→✗→✓) • → (○→✓→✗) • enter submit | ` +
        `${COLORS.reset}${COLORS.green}✓${allowCount}${COLORS.reset} ` +
        `${COLORS.red}✗${denyCount}${COLORS.reset}`
    );

    return lines.join("\n");
  }
);

// Note: promptTristate is no longer exported - use createTristatePrompt with withEscapeHandling in ui.ts
