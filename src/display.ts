/**
 * Display formatting for terminal output
 */

import type { PermissionOverwrite, Role } from "./api.js";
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

export let formatPermissionOverwrites = (
  overwrites: PermissionOverwrite[],
  roles: Role[]
): string => {
  if (overwrites.length === 0) {
    return `${COLORS.dim}No permission overwrites${COLORS.reset}`;
  }

  let lines: string[] = [];

  for (let overwrite of overwrites) {
    let targetName =
      overwrite.type === 0
        ? `${COLORS.cyan}[Role]${COLORS.reset} ${COLORS.bold}${findRoleName(overwrite.id, roles)}${COLORS.reset}`
        : `${COLORS.cyan}[Member]${COLORS.reset} ${COLORS.bold}${overwrite.id}${COLORS.reset}`;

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

let getChannelTypeName = (type: number): string => {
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
