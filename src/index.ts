#!/usr/bin/env node
/**
 * Discord Channel Permission CLI
 *
 * View and manage Discord channel permissions.
 */

import "dotenv/config";
import { parseArgs, loadConfig } from "./cli.js";
import {
  fetchChannel,
  fetchGuildRoles,
  fetchGuildChannels,
  fetchBotMember,
  fetchGuild,
  fetchBotUser,
  fetchBannerImage,
  fetchMember,
  updateChannelPermissions,
  applyPermissionOverwrites,
  type ApiConfig,
  type Channel,
  type Role,
  type BotMember,
  type Guild,
  type BotUser,
  type Member,
} from "./api.js";
import { formatChannelHeader, formatPermissionOverwrites, formatRecentActivity, formatGuildHeader, renderBannerImage, formatClipboardStatus } from "./display.js";
import {
  promptChannelSelect,
  promptMainMenu,
  promptRoleSelect,
  promptPermissionEdit,
  promptConfirm,
  type MenuAction,
  type TristateResult,
} from "./ui.js";
import { encodePermissions, computeChannelPermissions, hasPermission, type PermissionFlag } from "./permissions.js";
import type { ErrorInfo, ClipboardData } from "./types.js";

const EXIT_CODES = {
  SUCCESS: 0,
  CONFIG_ERROR: 2,
  API_ERROR: 3,
  USER_CANCELLED: 4,
} as const;

let printError = (error: ErrorInfo, debug: boolean): void => {
  if (debug) {
    console.error(`Error: ${error.message}`);
    console.error(`  Code: ${error.code}`);
    console.error(`  Context:`, JSON.stringify(error.context, null, 2));
  } else {
    console.error(`Error: ${error.message}`);
  }
};

let viewPermissions = (channel: Channel, roles: Role[], members: Map<string, Member>): void => {
  console.log(formatChannelHeader(channel.name, channel.type, channel.id));
  console.log(formatPermissionOverwrites(channel.permissionOverwrites, roles, members));
};

let fetchMembersForChannel = async (
  config: ApiConfig,
  guildId: string,
  channel: Channel,
  debug: boolean
): Promise<Map<string, Member>> => {
  let members = new Map<string, Member>();
  let memberOverwrites = channel.permissionOverwrites.filter((o) => o.type === 1);

  for (let overwrite of memberOverwrites) {
    if (debug) console.log(`[DEBUG] Fetching member ${overwrite.id}`);
    let result = await fetchMember(config, guildId, overwrite.id);
    if (result.success) {
      members.set(overwrite.id, result.data);
    }
  }

  return members;
};

let editPermissions = async (
  config: ApiConfig,
  channel: Channel,
  roles: Role[],
  botPermissions: string,
  debug: boolean
): Promise<boolean> => {
  let roleId: string;
  try {
    if (debug) console.log("[DEBUG] Prompting for role select...");
    roleId = await promptRoleSelect(roles);
    if (debug) console.log(`[DEBUG] Role selected: ${roleId}`);
  } catch (err) {
    if (debug) console.log(`[DEBUG] Role select cancelled/error: ${err}`);
    return false;
  }

  let role = roles.find((r) => r.id === roleId);
  let roleName = role?.name ?? roleId;

  let currentOverwrite = channel.permissionOverwrites.find(
    (o) => o.id === roleId
  );

  let permResult: TristateResult;
  try {
    if (debug) console.log("[DEBUG] Prompting for permission edit...");
    permResult = await promptPermissionEdit(roleName, channel.name, currentOverwrite, botPermissions);
    if (debug) console.log(`[DEBUG] Permission edit done: allow=${permResult.allow.length}, deny=${permResult.deny.length}`);
  } catch (err) {
    if (debug) console.log(`[DEBUG] Permission edit cancelled/error: ${err}`);
    return false;
  }

  let allowBitfield = encodePermissions(permResult.allow as PermissionFlag[]);
  let denyBitfield = encodePermissions(permResult.deny as PermissionFlag[]);

  console.log(`\nSummary for ${roleName}:`);
  console.log(`  Allow: ${permResult.allow.length > 0 ? permResult.allow.join(", ") : "(none)"}`);
  console.log(`  Deny: ${permResult.deny.length > 0 ? permResult.deny.join(", ") : "(none)"}`);

  let confirmed: boolean;
  try {
    confirmed = await promptConfirm("Apply these permissions?");
  } catch {
    return false;
  }

  if (!confirmed) {
    console.log("Cancelled.");
    return false;
  }

  if (debug) {
    console.log(`[DEBUG] PUT /channels/${channel.id}/permissions/${roleId}`);
    console.log(`[DEBUG] Body: { type: 0, allow: "${allowBitfield}", deny: "${denyBitfield}" }`);
  }

  let result = await updateChannelPermissions(config, {
    channelId: channel.id,
    targetId: roleId,
    type: 0,
    allow: allowBitfield,
    deny: denyBitfield,
  });

  if (!result.success) {
    console.error(`\n❌ Error: ${result.error.message}`);
    await new Promise((r) => setTimeout(r, 2000));
    return false;
  }

  console.log("\n✅ Permissions updated successfully!");
  await new Promise((r) => setTimeout(r, 1500));
  return true;
};

let runInteractive = async (
  config: ApiConfig,
  guildId: string,
  debug: boolean
): Promise<number> => {
  process.stdout.write("Loading...");

  if (debug) {
    console.log(`\n[DEBUG] Fetching channels for guild ${guildId}`);
  }

  let channelsResult = await fetchGuildChannels(config, guildId);
  if (!channelsResult.success) {
    console.log();
    printError(channelsResult.error, debug);
    return EXIT_CODES.API_ERROR;
  }

  let channels = channelsResult.data;

  if (debug) {
    console.log(`[DEBUG] Fetching roles for guild ${guildId}`);
  }

  let rolesResult = await fetchGuildRoles(config, guildId);
  if (!rolesResult.success) {
    console.log();
    printError(rolesResult.error, debug);
    return EXIT_CODES.API_ERROR;
  }

  let roles = rolesResult.data;

  if (debug) {
    console.log(`[DEBUG] Fetching bot member for guild ${guildId}`);
  }

  let botMemberResult = await fetchBotMember(config, guildId);
  if (!botMemberResult.success) {
    console.log();
    printError(botMemberResult.error, debug);
    return EXIT_CODES.API_ERROR;
  }

  let botMember = botMemberResult.data;

  if (debug) {
    console.log(`[DEBUG] Fetching guild info for ${guildId}`);
  }

  let guildResult = await fetchGuild(config, guildId);
  if (!guildResult.success) {
    console.log();
    printError(guildResult.error, debug);
    return EXIT_CODES.API_ERROR;
  }

  let guild = guildResult.data;

  if (debug) {
    console.log(`[DEBUG] Fetching bot user info`);
  }

  let botUserResult = await fetchBotUser(config);
  if (!botUserResult.success) {
    console.log();
    printError(botUserResult.error, debug);
    return EXIT_CODES.API_ERROR;
  }

  let botUser = botUserResult.data;

  let bannerArt: string | null = null;
  if (guild.banner) {
    if (debug) {
      console.log(`[DEBUG] Fetching guild banner`);
    }
    let bannerResult = await fetchBannerImage(guildId, guild.banner);
    if (bannerResult.success) {
      try {
        bannerArt = await renderBannerImage(bannerResult.data);
      } catch (err) {
        if (debug) console.log(`[DEBUG] Failed to render banner: ${err}`);
      }
    }
  }

  let currentChannelId: string | undefined;
  let currentChannel: Channel | undefined;
  let clipboard: ClipboardData | null = null;

  while (true) {
    if (debug) console.log("[DEBUG] Main loop iteration, currentChannel:", currentChannel?.name ?? "none");

    if (!currentChannel) {
      console.clear();
      if (bannerArt) {
        console.log(bannerArt);
      }
      console.log(formatGuildHeader(guild, botUser));
      console.log();
      console.log(formatRecentActivity(channels));
      console.log();
      try {
        if (debug) console.log("[DEBUG] Prompting for channel select...");
        currentChannelId = await promptChannelSelect(channels);
        if (debug) console.log(`[DEBUG] Channel selected: ${currentChannelId}`);
        currentChannel = channels.find((c) => c.id === currentChannelId);
      } catch (err) {
        if (debug) console.log(`[DEBUG] Channel select cancelled/error: ${err}`);
        return EXIT_CODES.USER_CANCELLED;
      }
    }

    if (!currentChannel) {
      console.error("Channel not found");
      return EXIT_CODES.API_ERROR;
    }

    let channelMembers = await fetchMembersForChannel(config, guildId, currentChannel, debug);

    console.clear();
    viewPermissions(currentChannel, roles, channelMembers);
    console.log();

    let botPermissions = computeChannelPermissions(
      guildId,
      botMember.roles,
      botMember.userId,
      roles,
      currentChannel.permissionOverwrites
    );
    let canEdit = hasPermission(botPermissions, "MANAGE_ROLES");
    if (debug) console.log(`[DEBUG] canEdit for ${currentChannel.name}: ${canEdit}`);

    if (clipboard) {
      console.log(formatClipboardStatus(clipboard.sourceChannel.name, clipboard.overwrites.length));
      console.log();
    }

    let action: MenuAction;
    try {
      if (debug) console.log("[DEBUG] Prompting for main menu...");
      action = await promptMainMenu(canEdit, clipboard !== null);
      if (debug) console.log(`[DEBUG] Menu action: ${action}`);
    } catch (err) {
      if (debug) console.log(`[DEBUG] Main menu cancelled/error: ${err}`);
      // Escape in main menu goes back to channel select
      currentChannel = undefined;
      continue;
    }

    switch (action) {
      case "view":
        if (debug) console.log("[DEBUG] Refreshing channel...");
        let refreshResult = await fetchChannel(config, currentChannel.id);
        if (refreshResult.success) {
          currentChannel = refreshResult.data;
        }
        break;
      case "edit":
        if (debug) console.log("[DEBUG] Starting edit flow...");
        let edited = await editPermissions(config, currentChannel, roles, botPermissions, debug);
        if (debug) console.log(`[DEBUG] Edit flow returned: ${edited}`);
        if (edited) {
          let updatedChannel = await fetchChannel(config, currentChannel.id);
          if (updatedChannel.success) {
            currentChannel = updatedChannel.data;
          }
        }
        break;
      case "copy":
        if (debug) console.log("[DEBUG] Copying permissions...");
        clipboard = {
          overwrites: currentChannel.permissionOverwrites,
          sourceChannel: {
            id: currentChannel.id,
            name: currentChannel.name,
          },
          timestamp: Date.now(),
        };
        console.log(`\n✅ Copied ${clipboard.overwrites.length} permission overwrites from #${currentChannel.name}`);
        await new Promise((r) => setTimeout(r, 1500));
        break;
      case "paste":
        if (debug) console.log("[DEBUG] Pasting permissions...");
        if (!clipboard) {
          console.log("\n❌ No permissions in clipboard");
          await new Promise((r) => setTimeout(r, 1500));
          break;
        }
        console.log(`\nPaste ${clipboard.overwrites.length} overwrites from #${clipboard.sourceChannel.name} to #${currentChannel.name}?`);
        let confirmPaste: boolean;
        try {
          confirmPaste = await promptConfirm("Apply permissions?");
        } catch {
          break;
        }
        if (!confirmPaste) {
          console.log("Cancelled.");
          break;
        }
        if (debug) console.log(`[DEBUG] Applying ${clipboard.overwrites.length} overwrites...`);
        let pasteResult = await applyPermissionOverwrites(config, currentChannel.id, clipboard.overwrites);
        if (pasteResult.success) {
          let { successCount, failures } = pasteResult.data;
          if (failures.length === 0) {
            console.log(`\n✅ Applied ${successCount} permission overwrites successfully!`);
          } else {
            console.log(`\n⚠️ Applied ${successCount} overwrites, ${failures.length} failed`);
            for (let failure of failures) {
              console.log(`  - ${failure.targetId}: ${failure.error.message}`);
            }
          }
          let updatedChannel = await fetchChannel(config, currentChannel.id);
          if (updatedChannel.success) {
            currentChannel = updatedChannel.data;
          }
        }
        await new Promise((r) => setTimeout(r, 2000));
        break;
      case "change":
        if (debug) console.log("[DEBUG] Changing channel...");
        currentChannel = undefined;
        break;
      case "exit":
        if (debug) console.log("[DEBUG] Exiting...");
        return EXIT_CODES.SUCCESS;
    }
  }
};

let runNonInteractive = async (
  config: ApiConfig,
  channelId: string,
  debug: boolean
): Promise<number> => {
  if (debug) {
    console.log(`[DEBUG] Fetching channel ${channelId}`);
  }

  let channelResult = await fetchChannel(config, channelId);
  if (!channelResult.success) {
    printError(channelResult.error, debug);
    return EXIT_CODES.API_ERROR;
  }

  let channel = channelResult.data;

  if (debug) {
    console.log(`[DEBUG] Channel guild: ${channel.guildId}`);
    console.log(`[DEBUG] Fetching roles for guild ${channel.guildId}`);
  }

  let rolesResult = await fetchGuildRoles(config, channel.guildId);
  if (!rolesResult.success) {
    printError(rolesResult.error, debug);
    return EXIT_CODES.API_ERROR;
  }

  let members = await fetchMembersForChannel(config, channel.guildId, channel, debug);
  viewPermissions(channel, rolesResult.data, members);
  return EXIT_CODES.SUCCESS;
};

let main = async (): Promise<number> => {
  let argsResult = parseArgs(process.argv);
  if (!argsResult.success) {
    printError(argsResult.error, false);
    return EXIT_CODES.CONFIG_ERROR;
  }

  let { channelId, guildId, debug, interactive } = argsResult.data;

  let configResult = loadConfig();
  if (!configResult.success) {
    printError(configResult.error, debug);
    return EXIT_CODES.CONFIG_ERROR;
  }

  let config = configResult.data;

  if (interactive) {
    let resolvedGuildId = guildId ?? process.env.DISCORD_GUILD_ID;
    if (!resolvedGuildId) {
      console.error(
        "Error: Guild ID required for interactive mode. Use --guild <id> or set DISCORD_GUILD_ID"
      );
      return EXIT_CODES.CONFIG_ERROR;
    }
    return runInteractive(config, resolvedGuildId, debug);
  }

  if (!channelId) {
    console.error("Error: Channel ID required for non-interactive mode");
    return EXIT_CODES.CONFIG_ERROR;
  }

  return runNonInteractive(config, channelId, debug);
};

main().then((code) => process.exit(code));
