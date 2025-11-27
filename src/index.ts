#!/usr/bin/env node
/**
 * Discord Channel Permission CLI
 *
 * View and manage Discord channel permissions.
 */

import "dotenv/config";
import { parseArgs, loadConfig } from "./cli.js";
import { fetchChannel, fetchGuildRoles } from "./api.js";
import { formatChannelHeader, formatPermissionOverwrites } from "./display.js";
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

let main = async (): Promise<number> => {
  let argsResult = parseArgs(process.argv);
  if (!argsResult.success) {
    printError(argsResult.error, false);
    return EXIT_CODES.CONFIG_ERROR;
  }

  let { channelId, debug } = argsResult.data;

  let configResult = loadConfig();
  if (!configResult.success) {
    printError(configResult.error, debug);
    return EXIT_CODES.CONFIG_ERROR;
  }

  let config = configResult.data;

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

  let roles = rolesResult.data;

  console.log(formatChannelHeader(channel.name, channel.type, channel.id));
  console.log(formatPermissionOverwrites(channel.permissionOverwrites, roles));

  return EXIT_CODES.SUCCESS;
};

main().then((code) => process.exit(code));
