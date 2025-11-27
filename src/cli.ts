/**
 * CLI configuration and argument parsing
 */

import { Result, ErrorInfo, ERROR_CODES } from "./types.js";
import type { ApiConfig } from "./api.js";

export type CliArgs = {
  channelId?: string;
  guildId?: string;
  debug: boolean;
  interactive: boolean;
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
  let guildId: string | undefined;
  let debug = false;
  let interactive = false;

  for (let i = 0; i < args.length; i++) {
    let arg = args[i];
    if (arg === "--debug") {
      debug = true;
    } else if (arg === "-i" || arg === "--interactive") {
      interactive = true;
    } else if (arg === "--guild" && i + 1 < args.length) {
      guildId = args[++i];
    } else if (!channelId && !arg.startsWith("-")) {
      channelId = arg;
    }
  }

  if (!channelId) {
    interactive = true;
  }

  return {
    success: true,
    data: { channelId, guildId, debug, interactive },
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
