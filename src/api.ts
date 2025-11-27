/**
 * Discord API layer
 *
 * Handles API requests and response parsing with Result pattern.
 */

import { Result, ErrorInfo, ERROR_CODES } from "./types.js";

export type PermissionOverwrite = {
  id: string;
  type: 0 | 1;
  allow: string;
  deny: string;
};

export type Channel = {
  id: string;
  name: string;
  type: number;
  guildId: string;
  position: number;
  permissionOverwrites: PermissionOverwrite[];
};

export type Role = {
  id: string;
  name: string;
  color: number;
  position: number;
  permissions: string;
};

let makeError = (message: string, context: Record<string, unknown>): ErrorInfo => ({
  code: ERROR_CODES.API_ERROR,
  message,
  context,
});

export let parseChannelResponse = (data: unknown): Result<Channel> => {
  if (
    typeof data !== "object" ||
    data === null ||
    !("id" in data) ||
    !("name" in data) ||
    !("type" in data)
  ) {
    return {
      success: false,
      error: makeError("Invalid channel response", { received: data }),
    };
  }

  let raw = data as Record<string, unknown>;

  return {
    success: true,
    data: {
      id: String(raw.id),
      name: String(raw.name),
      type: Number(raw.type),
      guildId: String(raw.guild_id ?? ""),
      position: Number(raw.position ?? 0),
      permissionOverwrites: parsePermissionOverwrites(raw.permission_overwrites),
    },
  };
};

let parsePermissionOverwrites = (data: unknown): PermissionOverwrite[] => {
  if (!Array.isArray(data)) return [];

  return data.map((item) => ({
    id: String(item.id),
    type: item.type as 0 | 1,
    allow: String(item.allow),
    deny: String(item.deny),
  }));
};

export let parseRolesResponse = (data: unknown): Result<Role[]> => {
  if (!Array.isArray(data)) {
    return {
      success: false,
      error: makeError("Invalid roles response: expected array", { received: data }),
    };
  }

  let roles = data.map((item) => ({
    id: String(item.id),
    name: String(item.name),
    color: Number(item.color ?? 0),
    position: Number(item.position ?? 0),
    permissions: String(item.permissions ?? "0"),
  }));

  return { success: true, data: roles };
};

const API_BASE = "https://discord.com/api/v10";

export type ApiConfig = {
  token: string;
};

let apiRequest = async (
  config: ApiConfig,
  endpoint: string
): Promise<Result<unknown>> => {
  try {
    let response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        Authorization: `Bot ${config.token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      let errorBody = await response.text();
      return {
        success: false,
        error: makeError(`API request failed: ${response.status}`, {
          status: response.status,
          statusText: response.statusText,
          endpoint,
          body: errorBody,
        }),
      };
    }

    let data = await response.json();
    return { success: true, data };
  } catch (err) {
    return {
      success: false,
      error: makeError("Network error", {
        endpoint,
        error: err instanceof Error ? err.message : String(err),
      }),
    };
  }
};

export let fetchChannel = async (
  config: ApiConfig,
  channelId: string
): Promise<Result<Channel>> => {
  let response = await apiRequest(config, `/channels/${channelId}`);
  if (!response.success) return response;
  return parseChannelResponse(response.data);
};

export let fetchGuildRoles = async (
  config: ApiConfig,
  guildId: string
): Promise<Result<Role[]>> => {
  let response = await apiRequest(config, `/guilds/${guildId}/roles`);
  if (!response.success) return response;
  return parseRolesResponse(response.data);
};

export let parseChannelsResponse = (data: unknown): Result<Channel[]> => {
  if (!Array.isArray(data)) {
    return {
      success: false,
      error: makeError("Invalid channels response: expected array", { received: data }),
    };
  }

  let channels = data.map((item) => ({
    id: String(item.id),
    name: String(item.name),
    type: Number(item.type),
    guildId: String(item.guild_id ?? ""),
    position: Number(item.position ?? 0),
    permissionOverwrites: parsePermissionOverwrites(item.permission_overwrites),
  }));

  return { success: true, data: channels };
};

export let fetchGuildChannels = async (
  config: ApiConfig,
  guildId: string
): Promise<Result<Channel[]>> => {
  let response = await apiRequest(config, `/guilds/${guildId}/channels`);
  if (!response.success) return response;
  return parseChannelsResponse(response.data);
};
