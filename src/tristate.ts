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
  isSpaceKey,
  isBackspaceKey,
} from "@inquirer/core";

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

const ICONS = {
  default: "○",
  allow: "✓",
  deny: "✗",
} as const;

const COLORS = {
  default: "\x1b[2m",
  allow: "\x1b[32m",
  deny: "\x1b[31m",
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
} as const;

let cycleState = (current: PermissionState): PermissionState => {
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

    let filteredChoices = useMemo(() => {
      if (!filter) return choices;
      let lower = filter.toLowerCase();
      return choices.filter((c) => c.name.toLowerCase().includes(lower));
    }, [choices, filter]);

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
        // Ctrl+C: clear filter if active (escape/cancel handled externally via AbortController)
        if (filter) {
          setFilter("");
          setCursor(0);
        }
      } else if (isUpKey(key)) {
        setCursor(Math.max(0, visibleCursor - 1));
      } else if (isDownKey(key)) {
        setCursor(Math.min(filteredChoices.length - 1, visibleCursor + 1));
      } else if (isSpaceKey(key)) {
        if (filteredChoices.length > 0) {
          let choice = filteredChoices[visibleCursor];
          let currentState = states.get(choice.value) ?? "default";
          let newState = cycleState(currentState);
          let newStates = new Map(states);
          newStates.set(choice.value, newState);
          setStates(newStates);
        }
      } else if (isBackspaceKey(key)) {
        setFilter(filter.slice(0, -1));
        setCursor(0);
      } else if (
        key.name &&
        key.name.length === 1 &&
        !key.ctrl &&
        !isSpaceKey(key) &&
        !isEnterKey(key) &&
        !isUpKey(key) &&
        !isDownKey(key)
      ) {
        setFilter(filter + key.name);
        setCursor(0);
      }
    });

    let startIndex = Math.max(0, visibleCursor - Math.floor(pageSize / 2));
    let endIndex = Math.min(filteredChoices.length, startIndex + pageSize);
    if (endIndex - startIndex < pageSize) {
      startIndex = Math.max(0, endIndex - pageSize);
    }

    let visibleChoices = filteredChoices.slice(startIndex, endIndex);

    let lines: string[] = [];

    let filterDisplay = filter
      ? `${COLORS.cyan}${filter}${COLORS.reset}`
      : `${COLORS.dim}(type to filter)${COLORS.reset}`;
    lines.push(`${prefix} ${message} ${filterDisplay}`);

    for (let i = 0; i < visibleChoices.length; i++) {
      let choice = visibleChoices[i];
      let state = states.get(choice.value) ?? "default";
      let icon = ICONS[state];
      let color = COLORS[state];
      let isActive = i + startIndex === visibleCursor;
      let pointer = isActive ? "❯" : " ";
      let line = `${pointer}${color}${icon}${COLORS.reset} ${choice.name}`;
      lines.push(line);
    }

    let allowCount = [...states.values()].filter((s) => s === "allow").length;
    let denyCount = [...states.values()].filter((s) => s === "deny").length;

    lines.push(
      `${COLORS.dim}↑↓ navigate • space cycle (○→✓→✗) • enter submit | ` +
        `${COLORS.reset}${COLORS.allow}✓${allowCount}${COLORS.reset} ` +
        `${COLORS.deny}✗${denyCount}${COLORS.reset}`
    );

    return lines.join("\n");
  }
);

// Note: promptTristate is no longer exported - use createTristatePrompt with withEscapeHandling in ui.ts
