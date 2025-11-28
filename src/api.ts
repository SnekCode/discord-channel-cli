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
  lastMessageId?: string;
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
      lastMessageId: raw.last_message_id ? String(raw.last_message_id) : undefined,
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

type RequestOptions = {
  method?: "GET" | "PUT" | "DELETE";
  body?: unknown;
};

let apiRequest = async (
  config: ApiConfig,
  endpoint: string,
  options: RequestOptions = {}
): Promise<Result<unknown>> => {
  let { method = "GET", body } = options;

  try {
    let response = await fetch(`${API_BASE}${endpoint}`, {
      method,
      headers: {
        Authorization: `Bot ${config.token}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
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

    if (response.status === 204) {
      return { success: true, data: null };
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
    lastMessageId: item.last_message_id ? String(item.last_message_id) : undefined,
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

export type UpdatePermissionParams = {
  channelId: string;
  targetId: string;
  type: 0 | 1;
  allow: string;
  deny: string;
};

export let updateChannelPermissions = async (
  config: ApiConfig,
  params: UpdatePermissionParams
): Promise<Result<null>> => {
  let { channelId, targetId, type, allow, deny } = params;
  let response = await apiRequest(
    config,
    `/channels/${channelId}/permissions/${targetId}`,
    {
      method: "PUT",
      body: { type, allow, deny },
    }
  );
  if (!response.success) return response;
  return { success: true, data: null };
};

export let deleteChannelPermissions = async (
  config: ApiConfig,
  channelId: string,
  targetId: string
): Promise<Result<null>> => {
  let response = await apiRequest(
    config,
    `/channels/${channelId}/permissions/${targetId}`,
    { method: "DELETE" }
  );
  if (!response.success) return response;
  return { success: true, data: null };
};

export type BotMember = {
  userId: string;
  roles: string[];
};

export type Guild = {
  id: string;
  name: string;
  memberCount: number;
  onlineCount: number;
  banner: string | null;
};

export type BotUser = {
  id: string;
  username: string;
};

export type Member = {
  id: string;
  username: string;
  nick: string | null;
};

export let fetchBotMember = async (
  config: ApiConfig,
  guildId: string
): Promise<Result<BotMember>> => {
  // First get the bot's user ID
  let userResponse = await apiRequest(config, "/users/@me");
  if (!userResponse.success) return userResponse;

  let userData = userResponse.data as { id: string };
  let botId = userData.id;

  // Then get the bot's member info
  let memberResponse = await apiRequest(
    config,
    `/guilds/${guildId}/members/${botId}`
  );
  if (!memberResponse.success) return memberResponse;

  let memberData = memberResponse.data as { roles: string[] };

  return {
    success: true,
    data: {
      userId: botId,
      roles: memberData.roles,
    },
  };
};

export let fetchGuild = async (
  config: ApiConfig,
  guildId: string
): Promise<Result<Guild>> => {
  let response = await apiRequest(config, `/guilds/${guildId}?with_counts=true`);
  if (!response.success) return response;

  let data = response.data as {
    id: string;
    name: string;
    banner?: string | null;
    approximate_member_count?: number;
    approximate_presence_count?: number;
  };

  return {
    success: true,
    data: {
      id: String(data.id),
      name: String(data.name),
      memberCount: data.approximate_member_count ?? 0,
      onlineCount: data.approximate_presence_count ?? 0,
      banner: data.banner ?? null,
    },
  };
};

export let fetchBannerImage = async (
  guildId: string,
  bannerId: string
): Promise<Result<Buffer>> => {
  let url = `https://cdn.discordapp.com/banners/${guildId}/${bannerId}.png?size=480`;

  try {
    let response = await fetch(url);
    if (!response.ok) {
      return {
        success: false,
        error: makeError(`Failed to fetch banner: ${response.status}`, { url }),
      };
    }
    let buffer = Buffer.from(await response.arrayBuffer());
    return { success: true, data: buffer };
  } catch (err) {
    return {
      success: false,
      error: makeError("Failed to fetch banner image", {
        url,
        error: err instanceof Error ? err.message : String(err),
      }),
    };
  }
};

export let fetchBotUser = async (
  config: ApiConfig
): Promise<Result<BotUser>> => {
  let response = await apiRequest(config, "/users/@me");
  if (!response.success) return response;

  let data = response.data as { id: string; username: string };

  return {
    success: true,
    data: {
      id: String(data.id),
      username: String(data.username),
    },
  };
};

export let fetchMember = async (
  config: ApiConfig,
  guildId: string,
  memberId: string
): Promise<Result<Member>> => {
  let response = await apiRequest(config, `/guilds/${guildId}/members/${memberId}`);
  if (!response.success) return response;

  let data = response.data as {
    user: { id: string; username: string };
    nick?: string | null;
  };

  return {
    success: true,
    data: {
      id: String(data.user.id),
      username: String(data.user.username),
      nick: data.nick ?? null,
    },
  };
};

export type ApplyOverwritesResult = {
  successCount: number;
  failures: Array<{
    targetId: string;
    error: ErrorInfo;
  }>;
};

export let applyPermissionOverwrites = async (
  config: ApiConfig,
  targetChannelId: string,
  overwrites: PermissionOverwrite[]
): Promise<Result<ApplyOverwritesResult>> => {
  let successCount = 0;
  let failures: Array<{ targetId: string; error: ErrorInfo }> = [];

  for (let overwrite of overwrites) {
    let result = await updateChannelPermissions(config, {
      channelId: targetChannelId,
      targetId: overwrite.id,
      type: overwrite.type,
      allow: overwrite.allow,
      deny: overwrite.deny,
    });

    if (result.success) {
      successCount++;
    } else {
      failures.push({
        targetId: overwrite.id,
        error: result.error,
      });
    }
  }

  return {
    success: true,
    data: {
      successCount,
      failures,
    },
  };
};
