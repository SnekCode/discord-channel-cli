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
  type ApiConfig,
  type Channel,
  type Role,
} from "./api.js";
import { formatChannelHeader, formatPermissionOverwrites } from "./display.js";
import { promptChannelSelect, promptMainMenu, type MenuAction } from "./ui.js";
import type { ErrorInfo } from "./types.js";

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

let viewPermissions = (channel: Channel, roles: Role[]): void => {
  console.log(formatChannelHeader(channel.name, channel.type, channel.id));
  console.log(formatPermissionOverwrites(channel.permissionOverwrites, roles));
};

let runInteractive = async (
  config: ApiConfig,
  guildId: string,
  debug: boolean
): Promise<number> => {
  if (debug) {
    console.log(`[DEBUG] Fetching channels for guild ${guildId}`);
  }

  let channelsResult = await fetchGuildChannels(config, guildId);
  if (!channelsResult.success) {
    printError(channelsResult.error, debug);
    return EXIT_CODES.API_ERROR;
  }

  let channels = channelsResult.data;

  if (debug) {
    console.log(`[DEBUG] Fetching roles for guild ${guildId}`);
  }

  let rolesResult = await fetchGuildRoles(config, guildId);
  if (!rolesResult.success) {
    printError(rolesResult.error, debug);
    return EXIT_CODES.API_ERROR;
  }

  let roles = rolesResult.data;

  let currentChannelId: string | undefined;
  let currentChannel: Channel | undefined;

  while (true) {
    if (!currentChannel) {
      try {
        currentChannelId = await promptChannelSelect(channels);
        currentChannel = channels.find((c) => c.id === currentChannelId);
      } catch {
        return EXIT_CODES.USER_CANCELLED;
      }
    }

    if (!currentChannel) {
      console.error("Channel not found");
      return EXIT_CODES.API_ERROR;
    }

    console.log();
    viewPermissions(currentChannel, roles);
    console.log();

    let action: MenuAction;
    try {
      action = await promptMainMenu();
    } catch {
      return EXIT_CODES.USER_CANCELLED;
    }

    switch (action) {
      case "view":
        let refreshResult = await fetchChannel(config, currentChannel.id);
        if (refreshResult.success) {
          currentChannel = refreshResult.data;
        }
        break;
      case "change":
        currentChannel = undefined;
        break;
      case "exit":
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

  viewPermissions(channel, rolesResult.data);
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
