/**
 * Display formatting for terminal output
 */

import type { PermissionOverwrite, Role, Channel, Guild, BotUser, Member } from "./api.js";
import type { GuildMember, MemberMessage } from "./types.js";
import { decodePermissions } from "./permissions.js";

const COLORS = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  dim: "\x1b[2m",
  bold: "\x1b[1m",
};

let findRoleName = (roleId: string, roles: Role[]): string => {
  let role = roles.find((r) => r.id === roleId);
  return role ? role.name : `Unknown Role (${roleId})`;
};

let formatMemberName = (memberId: string, members: Map<string, Member>): string => {
  let member = members.get(memberId);
  if (!member) return memberId;
  let display = member.nick ? `${member.nick} / ${member.username}` : member.username;
  return `${display} -- ${memberId}`;
};

export let formatPermissionOverwrites = (
  overwrites: PermissionOverwrite[],
  roles: Role[],
  members?: Map<string, Member>
): string => {
  if (overwrites.length === 0) {
    return `${COLORS.dim}No permission overwrites${COLORS.reset}`;
  }

  let lines: string[] = [];

  for (let overwrite of overwrites) {
    let targetName =
      overwrite.type === 0
        ? `${COLORS.cyan}[Role]${COLORS.reset} ${COLORS.bold}${findRoleName(overwrite.id, roles)}${COLORS.reset}`
        : `${COLORS.cyan}[Member]${COLORS.reset} ${COLORS.bold}${formatMemberName(overwrite.id, members ?? new Map())}${COLORS.reset}`;

    lines.push(targetName);

    let allowPerms = decodePermissions(overwrite.allow);
    let denyPerms = decodePermissions(overwrite.deny);

    if (allowPerms.length > 0) {
      lines.push(
        `  ${COLORS.green}Allow:${COLORS.reset} ${allowPerms.join(", ")}`
      );
    }

    if (denyPerms.length > 0) {
      lines.push(`  ${COLORS.red}Deny:${COLORS.reset} ${denyPerms.join(", ")}`);
    }

    lines.push("");
  }

  return lines.join("\n");
};

export let formatChannelHeader = (
  name: string,
  type: number,
  id: string
): string => {
  let typeName = getChannelTypeName(type);
  return [
    `${COLORS.yellow}Channel:${COLORS.reset} ${name}`,
    `${COLORS.yellow}Type:${COLORS.reset} ${typeName}`,
    `${COLORS.yellow}ID:${COLORS.reset} ${COLORS.dim}${id}${COLORS.reset}`,
    "",
  ].join("\n");
};

export let getChannelTypeName = (type: number): string => {
  switch (type) {
    case 0:
      return "Text Channel";
    case 2:
      return "Voice Channel";
    case 4:
      return "Category";
    case 5:
      return "Announcement";
    case 13:
      return "Stage Channel";
    case 15:
      return "Forum Channel";
    default:
      return `Type ${type}`;
  }
};

export let getChannelTypeIcon = (type: number): string => {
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

export let snowflakeToTimestamp = (snowflake: string): number => {
  return Number((BigInt(snowflake) >> 22n) + 1420070400000n);
};

export let formatTimeAgo = (timestamp: number): string => {
  let seconds = Math.floor((Date.now() - timestamp) / 1000);

  if (seconds < 60) return `${seconds}s ago`;
  let minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  let hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  let days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  let months = Math.floor(days / 30);
  return `${months}mo ago`;
};

export let formatRecentActivity = (channels: Channel[], limit: number = 5): string => {
  let textChannels = channels
    .filter((c) => c.lastMessageId && (c.type === 0 || c.type === 5 || c.type === 15))
    .map((c) => ({
      name: c.name,
      type: c.type,
      timestamp: snowflakeToTimestamp(c.lastMessageId!),
    }))
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, limit);

  if (textChannels.length === 0) {
    return `${COLORS.dim}No recent activity${COLORS.reset}`;
  }

  let lines = [`${COLORS.yellow}Recent Activity:${COLORS.reset}`];
  for (let ch of textChannels) {
    let icon = getChannelTypeIcon(ch.type);
    let timeAgo = formatTimeAgo(ch.timestamp);
    lines.push(`  ${icon} ${ch.name.padEnd(20)} ${COLORS.dim}${timeAgo}${COLORS.reset}`);
  }

  return lines.join("\n");
};

export let formatGuildHeader = (guild: Guild, bot: BotUser): string => {
  return [
    `${COLORS.bold}${guild.name}${COLORS.reset}`,
    `${guild.memberCount} members (${guild.onlineCount} online) • Bot: ${bot.username}`,
  ].join("\n");
};

export let renderBannerImage = async (buffer: Buffer): Promise<string> => {
  let terminalImage = await import("terminal-image");
  return terminalImage.default.buffer(buffer, {
    width: "120%",
    height: 15,
    preserveAspectRatio: true,
  });
};

export let formatClipboardStatus = (channelName: string, overwriteCount: number): string => {
  return `${COLORS.cyan}Clipboard:${COLORS.reset} #${channelName} (${overwriteCount} overwrites)`;
};

export let formatDate = (isoString: string): string => {
  let date = new Date(isoString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export let formatDateShort = (isoString: string): string => {
  let date = new Date(isoString);
  return date.toISOString().split("T")[0];
};

export let formatMemberRoles = (memberRoleIds: string[], allRoles: Role[]): string => {
  if (memberRoleIds.length === 0) {
    return "No roles";
  }

  let memberRoles = allRoles
    .filter((r) => memberRoleIds.includes(r.id) && r.name !== "@everyone")
    .sort((a, b) => b.position - a.position);

  if (memberRoles.length === 0) {
    return "No roles";
  }

  return memberRoles.map((r) => r.name).join(", ");
};

export let formatMemberHeader = (member: GuildMember, roles: Role[]): string => {
  let displayName = member.nick ?? member.user.globalName ?? member.user.username;
  let username = member.user.username;
  let joinedDate = formatDate(member.joinedAt);
  let rolesList = formatMemberRoles(member.roles, roles);

  let lines = [
    "\u2550".repeat(30),
    `${COLORS.bold}${displayName}${COLORS.reset} ${COLORS.cyan}(@${username})${COLORS.reset}`,
    `${COLORS.dim}Joined: ${joinedDate}${COLORS.reset}`,
    `Roles: ${rolesList}`,
    "\u2550".repeat(30),
  ];

  return lines.join("\n");
};

export let formatMemberMessage = (message: MemberMessage, guildId: string, channelName?: string): string => {
  let dateStr = formatDateShort(message.timestamp);
  let channel = channelName ?? message.channelId;
  let content = message.content.length > 100
    ? message.content.slice(0, 97) + "..."
    : message.content;
  let discordLink = `https://discord.com/channels/${guildId}/${message.channelId}/${message.id}`;

  return [
    `${COLORS.dim}[${dateStr}]${COLORS.reset} ${COLORS.cyan}#${channel}${COLORS.reset}`,
    content,
    `${COLORS.dim}${discordLink}${COLORS.reset}`,
  ].join("\n");
};

export let formatMessagePagination = (offset: number, limit: number, total: number): string => {
  let start = offset + 1;
  let end = Math.min(offset + limit, total);
  return `Messages ${start}-${end} of ${total}`;
};

export let formatMemberClipboardStatus = (memberName: string, roleCount: number): string => {
  return `${COLORS.cyan}Clipboard:${COLORS.reset} @${memberName} (${roleCount} roles)`;
};
