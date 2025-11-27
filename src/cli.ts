/**
 * CLI configuration and argument parsing
 */

import { Result, ErrorInfo, ERROR_CODES } from "./types.js";
import type { ApiConfig } from "./api.js";

export type CliArgs = {
  channelId: string;
  debug: boolean;
};

let makeError = (
  message: string,
  context: Record<string, unknown>
): ErrorInfo => ({
  code: ERROR_CODES.CONFIG_ERROR,
  message,
  context,
});

export let parseArgs = (argv: string[]): Result<CliArgs> => {
  let args = argv.slice(2);
  let channelId: string | undefined;
  let debug = false;

  for (let arg of args) {
    if (arg === "--debug") {
      debug = true;
    } else if (!channelId) {
      channelId = arg;
    }
  }

  if (!channelId) {
    return {
      success: false,
      error: makeError("Missing channel ID argument", {
        usage: "discord-perms <channel-id> [--debug]",
      }),
    };
  }

  return {
    success: true,
    data: { channelId, debug },
  };
};

export let loadConfig = (): Result<ApiConfig> => {
  let token = process.env.DISCORD_TOKEN;

  if (!token) {
    return {
      success: false,
      error: makeError("DISCORD_TOKEN environment variable not set", {
        hint: "Set DISCORD_TOKEN in .env file",
      }),
    };
  }

  return {
    success: true,
    data: { token },
  };
};
