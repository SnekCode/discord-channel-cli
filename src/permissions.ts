/**
 * Discord permission bitfield encoding/decoding
 *
 * Discord permissions are bitfields - each permission is a power of 2.
 * The API returns them as strings to handle values larger than JS Number.MAX_SAFE_INTEGER.
 * We use BigInt for all calculations.
 */

export const PERMISSION_FLAGS = {
  CREATE_INSTANT_INVITE: 1n,
  KICK_MEMBERS: 2n,
  BAN_MEMBERS: 4n,
  ADMINISTRATOR: 8n,
  MANAGE_CHANNELS: 16n,
  MANAGE_GUILD: 32n,
  ADD_REACTIONS: 64n,
  VIEW_AUDIT_LOG: 128n,
  PRIORITY_SPEAKER: 256n,
  STREAM: 512n,
  VIEW_CHANNEL: 1024n,
  SEND_MESSAGES: 2048n,
  SEND_TTS_MESSAGES: 4096n,
  MANAGE_MESSAGES: 8192n,
  EMBED_LINKS: 16384n,
  ATTACH_FILES: 32768n,
  READ_MESSAGE_HISTORY: 65536n,
  MENTION_EVERYONE: 131072n,
  USE_EXTERNAL_EMOJIS: 262144n,
  VIEW_GUILD_INSIGHTS: 524288n,
  CONNECT: 1048576n,
  SPEAK: 2097152n,
  MUTE_MEMBERS: 4194304n,
  DEAFEN_MEMBERS: 8388608n,
  MOVE_MEMBERS: 16777216n,
  USE_VAD: 33554432n,
  CHANGE_NICKNAME: 67108864n,
  MANAGE_NICKNAMES: 134217728n,
  MANAGE_ROLES: 268435456n,
  MANAGE_WEBHOOKS: 536870912n,
  MANAGE_EMOJIS_AND_STICKERS: 1073741824n,
  USE_APPLICATION_COMMANDS: 2147483648n,
  REQUEST_TO_SPEAK: 4294967296n,
  MANAGE_EVENTS: 8589934592n,
  MANAGE_THREADS: 17179869184n,
  CREATE_PUBLIC_THREADS: 34359738368n,
  CREATE_PRIVATE_THREADS: 68719476736n,
  USE_EXTERNAL_STICKERS: 137438953472n,
  SEND_MESSAGES_IN_THREADS: 274877906944n,
  USE_EMBEDDED_ACTIVITIES: 549755813888n,
  MODERATE_MEMBERS: 1099511627776n,
  VIEW_CREATOR_MONETIZATION_ANALYTICS: 2199023255552n,
  USE_SOUNDBOARD: 4398046511104n,
  USE_EXTERNAL_SOUNDS: 8796093022208n,
  SEND_VOICE_MESSAGES: 70368744177664n,
} as const;

export type PermissionFlag = keyof typeof PERMISSION_FLAGS;

export let decodePermissions = (bitfieldString: string): PermissionFlag[] => {
  let bitfield = BigInt(bitfieldString);
  let result: PermissionFlag[] = [];

  for (let [name, value] of Object.entries(PERMISSION_FLAGS)) {
    if ((bitfield & value) === value) {
      result.push(name as PermissionFlag);
    }
  }

  return result;
};

export let encodePermissions = (permissions: PermissionFlag[]): string => {
  let bitfield = 0n;

  for (let permission of permissions) {
    bitfield |= PERMISSION_FLAGS[permission];
  }

  return bitfield.toString();
};

type PermissionOverwrite = {
  id: string;
  type: 0 | 1;
  allow: string;
  deny: string;
};

type Role = {
  id: string;
  permissions: string;
};

/**
 * Compute effective permissions for a member on a channel.
 *
 * Algorithm from Discord docs:
 * 1. Start with @everyone role permissions
 * 2. OR together all permissions from the member's roles
 * 3. If Administrator, return all permissions
 * 4. Apply channel @everyone overwrite
 * 5. Apply channel role overwrites (ORed together)
 * 6. Apply channel member overwrite
 *
 * @param guildId - The guild ID (used to find @everyone role)
 * @param memberRoleIds - Array of role IDs the member has
 * @param memberId - The member's user ID
 * @param roles - All guild roles
 * @param channelOverwrites - Channel permission overwrites
 * @returns The computed permissions bitfield as a string
 */
export let computeChannelPermissions = (
  guildId: string,
  memberRoleIds: string[],
  memberId: string,
  roles: Role[],
  channelOverwrites: PermissionOverwrite[]
): string => {
  let permissions = 0n;

  // 1. Start with @everyone permissions (role id = guild id)
  let everyoneRole = roles.find((r) => r.id === guildId);
  if (everyoneRole) {
    permissions = BigInt(everyoneRole.permissions);
  }

  // 2. OR together all member's role permissions
  for (let roleId of memberRoleIds) {
    let role = roles.find((r) => r.id === roleId);
    if (role) {
      permissions |= BigInt(role.permissions);
    }
  }

  // 3. If Administrator, return all permissions
  if ((permissions & PERMISSION_FLAGS.ADMINISTRATOR) !== 0n) {
    return "0xFFFFFFFFFFFFFFFF";
  }

  // 4. Apply channel @everyone overwrite
  let everyoneOverwrite = channelOverwrites.find((o) => o.id === guildId);
  if (everyoneOverwrite) {
    permissions &= ~BigInt(everyoneOverwrite.deny);
    permissions |= BigInt(everyoneOverwrite.allow);
  }

  // 5. Apply channel role overwrites (all ORed together)
  let roleAllow = 0n;
  let roleDeny = 0n;
  for (let roleId of memberRoleIds) {
    let overwrite = channelOverwrites.find((o) => o.id === roleId && o.type === 0);
    if (overwrite) {
      roleAllow |= BigInt(overwrite.allow);
      roleDeny |= BigInt(overwrite.deny);
    }
  }
  permissions &= ~roleDeny;
  permissions |= roleAllow;

  // 6. Apply channel member overwrite
  let memberOverwrite = channelOverwrites.find((o) => o.id === memberId && o.type === 1);
  if (memberOverwrite) {
    permissions &= ~BigInt(memberOverwrite.deny);
    permissions |= BigInt(memberOverwrite.allow);
  }

  return permissions.toString();
};

export let hasPermission = (permissionsString: string, flag: PermissionFlag): boolean => {
  let permissions = BigInt(permissionsString);
  let flagValue = PERMISSION_FLAGS[flag];
  return (permissions & flagValue) === flagValue;
};
