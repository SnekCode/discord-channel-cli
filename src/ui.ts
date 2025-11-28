/**
 * Interactive UI prompts using @inquirer/prompts
 */

import * as readline from "node:readline";
import { search, select, confirm, checkbox } from "@inquirer/prompts";
import type { Channel, Role, PermissionOverwrite } from "./api.js";
import type { TopLevelAction, GuildMember, MemberMenuAction, MessageBrowseAction } from "./types.js";
import type { Role as TypesRole } from "./types.js";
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

  return {
    message: "What would you like to do?",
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

export let getTopLevelMenuConfig = () => {
  let choices = [
    { name: "Members", value: "members" as TopLevelAction, description: "Manage guild members and roles" },
    { name: "Channels", value: "channels" as TopLevelAction, description: "Manage channel permissions" },
    { name: "Exit", value: "exit" as TopLevelAction, description: "Exit application" },
  ];

  return {
    message: "What would you like to manage?",
    choices,
  };
};

export let promptTopLevelMenu = (): Promise<TopLevelAction> => {
  return withEscapeHandling(select, getTopLevelMenuConfig()) as Promise<TopLevelAction>;
};

// Member UI Prompts

export type MemberSelectMode = "recent" | "all";
export type MemberSelectValue =
  | { type: "member"; id: string }
  | { type: "switch"; to: MemberSelectMode }
  | { type: "back" };

export let getMemberSelectConfig = (members: GuildMember[], mode: MemberSelectMode = "recent") => {
  let memberChoices = members.map((member) => {
    let displayName = member.user.globalName
      ? `${member.user.globalName} (@${member.user.username})`
      : `@${member.user.username}`;
    return {
      name: displayName,
      value: { type: "member" as const, id: member.user.id },
      rawName: member.user.username,
      globalName: member.user.globalName || "",
    };
  });

  let separator = { name: "─────────────", value: { type: "back" as const }, disabled: true };

  let navChoices = mode === "recent"
    ? [
        separator,
        { name: "→ Show All Members", value: { type: "switch" as const, to: "all" as MemberSelectMode } },
        { name: "← Back", value: { type: "back" as const } },
      ]
    : [
        separator,
        { name: "→ Show Recent Members", value: { type: "switch" as const, to: "recent" as MemberSelectMode } },
        { name: "← Back", value: { type: "back" as const } },
      ];

  let choices = [...memberChoices, ...navChoices];

  return {
    message: mode === "recent" ? "Recent Members:" : "All Members:",
    source: async (input: string | undefined) => {
      if (!input) return choices;

      if (input.startsWith("/")) {
        let pattern = input.slice(1);
        if (!pattern) return choices;
        try {
          let regex = new RegExp(pattern, "i");
          let filtered = memberChoices.filter((c) => regex.test(c.rawName) || regex.test(c.globalName));
          return [...filtered, ...navChoices];
        } catch {
          return navChoices;
        }
      }

      let lower = input.toLowerCase();
      let filtered = memberChoices.filter((c) => c.name.toLowerCase().includes(lower));
      return [...filtered, ...navChoices];
    },
  };
};

export let promptMemberSelect = (
  members: GuildMember[],
  mode: MemberSelectMode = "recent"
): Promise<MemberSelectValue> => {
  // Cast needed because search prompt doesn't understand discriminated unions
  let config = getMemberSelectConfig(members, mode) as Parameters<typeof search>[0];
  return withEscapeHandling(search, config) as Promise<MemberSelectValue>;
};

type Choice<T> = { name: string; value: T; description?: string };

export let getMemberMenuConfig = (canEdit: boolean, hasClipboard: boolean): Choice<MemberMenuAction>[] => {
  let choices: Choice<MemberMenuAction>[] = [
    { name: "View Details", value: "view" },
  ];

  if (canEdit) {
    choices.push({ name: "Manage Roles", value: "roles" });
    choices.push({ name: "Copy Roles", value: "copy" });
  }

  if (canEdit && hasClipboard) {
    choices.push({ name: "Paste Roles", value: "paste" });
  }

  choices.push(
    { name: "Browse Messages", value: "messages" },
    { name: "Change Member", value: "change" },
    { name: "Back to Main Menu", value: "exit" }
  );

  return choices;
};

export let promptMemberMenu = (canEdit: boolean, hasClipboard: boolean): Promise<MemberMenuAction> => {
  return withEscapeHandling(select, {
    message: "What would you like to do?",
    choices: getMemberMenuConfig(canEdit, hasClipboard),
  }) as Promise<MemberMenuAction>;
};

export let getRoleToggleConfig = (currentRoleIds: string[], allRoles: TypesRole[], filter?: string) => {
  let filteredRoles = allRoles
    .filter((role) => role.name !== "@everyone")
    .filter((role) => !role.managed)
    .sort((a, b) => b.position - a.position);

  // Apply filter if provided
  if (filter && filter.trim()) {
    let lower = filter.toLowerCase();
    filteredRoles = filteredRoles.filter((role) =>
      role.name.toLowerCase().includes(lower)
    );
  }

  let choices = filteredRoles.map((role) => ({
    name: role.name,
    value: role.id,
    checked: currentRoleIds.includes(role.id),
  }));

  return {
    message: "Toggle roles (space to select/deselect, enter to confirm):",
    choices,
  };
};

export let promptRoleToggle = async (
  currentRoleIds: string[],
  allRoles: TypesRole[]
): Promise<{ add: string[]; remove: string[] }> => {
  // First, ask for optional filter
  let { input } = await import("@inquirer/prompts");
  let filter: string;
  try {
    filter = await input({
      message: "Filter roles (leave empty to show all):",
      default: "",
    });
  } catch {
    // Cancelled
    return { add: [], remove: [] };
  }

  let config = getRoleToggleConfig(currentRoleIds, allRoles, filter);

  if (config.choices.length === 0) {
    console.log("No roles match the filter.");
    return { add: [], remove: [] };
  }

  let selectedRoleIds = await withEscapeHandling(checkbox, config);

  // Only calculate diff for roles that were shown (filtered)
  let shownRoleIds = config.choices.map((c) => c.value);
  let add = selectedRoleIds.filter((id) => !currentRoleIds.includes(id));
  let remove = shownRoleIds.filter(
    (id) => currentRoleIds.includes(id) && !selectedRoleIds.includes(id)
  );

  return { add, remove };
};

type MessageNavAction = "older" | "newer" | "back";

export let getMessageNavigationConfig = (hasOlder: boolean, hasNewer: boolean) => {
  let choices: Choice<MessageNavAction>[] = [];

  if (hasOlder) {
    choices.push({ name: "Load Older Messages", value: "older" });
  }

  if (hasNewer) {
    choices.push({ name: "Load Newer Messages", value: "newer" });
  }

  choices.push({ name: "Back to Member", value: "back" });

  return {
    message: "Navigation:",
    choices,
  };
};

export let promptMessageNavigation = (hasOlder: boolean, hasNewer: boolean): Promise<MessageNavAction> => {
  return withEscapeHandling(select, getMessageNavigationConfig(hasOlder, hasNewer)) as Promise<MessageNavAction>;
};

// Message browse menu with search
export let getMessageBrowseConfig = (hasOlder: boolean, hasNewer: boolean) => {
  let choices: Choice<MessageBrowseAction>[] = [];

  if (hasOlder) {
    choices.push({ name: "Load Older Messages", value: "older" });
  }
  if (hasNewer) {
    choices.push({ name: "Load Newer Messages", value: "newer" });
  }

  choices.push({ name: "Search Messages", value: "search", description: "Search by keyword" });
  choices.push({ name: "Back to Member", value: "back" });

  return {
    message: "Navigation:",
    choices,
  };
};

export let promptMessageBrowse = (hasOlder: boolean, hasNewer: boolean): Promise<MessageBrowseAction> => {
  return withEscapeHandling(select, getMessageBrowseConfig(hasOlder, hasNewer)) as Promise<MessageBrowseAction>;
};
