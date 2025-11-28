/**
 * Interactive UI prompts using @inquirer/prompts
 */

import * as readline from "node:readline";
import { search, select, confirm } from "@inquirer/prompts";
import type { Channel, Role, PermissionOverwrite } from "./api.js";
import { PERMISSION_FLAGS, decodePermissions, type PermissionFlag } from "./permissions.js";
import {
  createTristatePrompt,
  type TristateChoice,
  type TristateResult,
  type PermissionState,
} from "./tristate.js";

/**
 * Wraps a prompt with escape key handling.
 * When escape is pressed, the prompt is aborted.
 */
let withEscapeHandling = <T, C>(
  promptFn: (config: C, context?: { signal?: AbortSignal }) => Promise<T>,
  config: C
): Promise<T> => {
  let controller = new AbortController();

  // Set up raw mode to capture escape key
  let wasRaw = process.stdin.isRaw;
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true);
  }

  let keypressHandler = (_chunk: unknown, key: { name?: string }) => {
    if (key?.name === "escape") {
      controller.abort();
    }
  };

  // Use readline to get keypress events
  readline.emitKeypressEvents(process.stdin);
  process.stdin.on("keypress", keypressHandler);

  let cleanup = () => {
    process.stdin.removeListener("keypress", keypressHandler);
    if (process.stdin.isTTY && wasRaw !== undefined) {
      process.stdin.setRawMode(wasRaw);
    }
  };

  return promptFn(config, { signal: controller.signal })
    .then((result) => {
      cleanup();
      return result;
    })
    .catch((err) => {
      cleanup();
      throw err;
    });
};

let getChannelTypeIcon = (type: number): string => {
  switch (type) {
    case 0:
      return "#";
    case 2:
      return "🔊";
    case 4:
      return "📁";
    case 5:
      return "📢";
    case 13:
      return "🎭";
    case 15:
      return "💬";
    default:
      return "?";
  }
};

export let getChannelSelectConfig = (channels: Channel[]) => {
  let choices = channels.map((channel) => ({
    name: `${getChannelTypeIcon(channel.type)} ${channel.name}`,
    value: channel.id,
    rawName: channel.name,
  }));

  return {
    message: "Select a channel:",
    source: async (input: string | undefined) => {
      if (!input) return choices;

      if (input.startsWith("/")) {
        let pattern = input.slice(1);
        if (!pattern) return choices;
        try {
          let regex = new RegExp(pattern, "i");
          return choices.filter((c) => regex.test(c.rawName));
        } catch {
          return [];
        }
      }

      let lower = input.toLowerCase();
      return choices.filter((c) => c.name.toLowerCase().includes(lower));
    },
  };
};

export let promptChannelSelect = (channels: Channel[]) => {
  return withEscapeHandling(search, getChannelSelectConfig(channels));
};

export type MenuAction = "view" | "edit" | "copy" | "paste" | "change" | "exit";

export let getMainMenuConfig = (canEdit: boolean, hasClipboard: boolean = false) => {
  let choices = [
    { name: "View permissions", value: "view" as MenuAction },
  ];

  if (canEdit) {
    choices.push({ name: "Edit permissions", value: "edit" as MenuAction });
    choices.push({ name: "Copy permissions", value: "copy" as MenuAction });
  }

  if (canEdit && hasClipboard) {
    choices.push({ name: "Paste permissions", value: "paste" as MenuAction });
  }

  choices.push(
    { name: "Change channel", value: "change" as MenuAction },
    { name: "Exit", value: "exit" as MenuAction }
  );

  let message = hasClipboard
    ? "What would you like to do? (clipboard: ready)"
    : "What would you like to do?";

  return {
    message,
    choices,
  };
};

// Legacy config for tests
export let mainMenuConfig = getMainMenuConfig(true);

export let promptMainMenu = (canEdit: boolean = true, hasClipboard: boolean = false) => {
  return withEscapeHandling(select, getMainMenuConfig(canEdit, hasClipboard)) as Promise<MenuAction>;
};

export let getRoleSelectConfig = (roles: Role[]) => {
  let choices = roles.map((role) => ({
    name: role.name,
    value: role.id,
  }));

  return {
    message: "Select a role:",
    source: async (input: string | undefined) => {
      if (!input) return choices;
      let lower = input.toLowerCase();
      return choices.filter((c) => c.name.toLowerCase().includes(lower));
    },
  };
};

export let promptRoleSelect = (roles: Role[]) => {
  return withEscapeHandling(search, getRoleSelectConfig(roles));
};

export let buildPermissionChoices = (
  currentOverwrite: PermissionOverwrite | undefined,
  botPermissions?: string
): TristateChoice[] => {
  let allowPerms = currentOverwrite ? decodePermissions(currentOverwrite.allow) : [];
  let denyPerms = currentOverwrite ? decodePermissions(currentOverwrite.deny) : [];
  let botPerms = botPermissions ? decodePermissions(botPermissions) : null;

  let permKeys = Object.keys(PERMISSION_FLAGS) as PermissionFlag[];
  let filteredPerms = botPerms ? permKeys.filter((p) => botPerms.includes(p)) : permKeys;

  return filteredPerms.map((perm) => {
    let state: PermissionState = "default";
    if (allowPerms.includes(perm)) {
      state = "allow";
    } else if (denyPerms.includes(perm)) {
      state = "deny";
    }
    return {
      name: perm,
      value: perm,
      state,
    };
  });
};

export let promptPermissionEdit = (
  roleName: string,
  channelName: string,
  currentOverwrite: PermissionOverwrite | undefined,
  botPermissions?: string
): Promise<TristateResult> => {
  let choices = buildPermissionChoices(currentOverwrite, botPermissions);
  let totalPerms = Object.keys(PERMISSION_FLAGS).length;
  let availableCount = choices.length;
  let countNote = availableCount < totalPerms
    ? ` (${availableCount}/${totalPerms} available to bot)`
    : "";
  let message = `Edit permissions for ${roleName} on #${channelName}${countNote}:`;
  return withEscapeHandling(createTristatePrompt, { message, choices });
};

export { type TristateResult };

export let promptConfirm = (message: string, defaultValue: boolean = true) => {
  return withEscapeHandling(confirm, { message, default: defaultValue });
};
