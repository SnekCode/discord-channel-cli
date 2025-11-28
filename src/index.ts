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
  searchGuildMembers,
  fetchGuildMembers,
  fetchGuildMember,
  addMemberRole,
  removeMemberRole,
  searchMemberMessages,
  searchMemberMessagesByContent,
  MemberCache,
  type ApiConfig,
  type Channel,
  type Role,
  type BotMember,
  type Guild,
  type BotUser,
  type Member,
} from "./api.js";
import {
  formatChannelHeader,
  formatPermissionOverwrites,
  formatRecentActivity,
  formatGuildHeader,
  renderBannerImage,
  formatClipboardStatus,
  formatMemberHeader,
  formatMemberMessage,
  formatMessagePagination,
  formatMemberClipboardStatus,
} from "./display.js";
import {
  promptChannelSelect,
  promptMainMenu,
  promptRoleSelect,
  promptPermissionEdit,
  promptConfirm,
  promptTopLevelMenu,
  promptMemberSelect,
  promptMemberMenu,
  promptRoleToggle,
  promptMessageList,
  type MenuAction,
  type TristateResult,
  type MemberSelectMode,
  type MemberSelectValue,
  type MessageSelectValue,
} from "./ui.js";
import { encodePermissions, computeChannelPermissions, hasPermission, type PermissionFlag } from "./permissions.js";
import type { ErrorInfo, ClipboardData, TopLevelAction, GuildMember, MemberClipboard, MemberMenuAction } from "./types.js";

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
  let memberClipboard: MemberClipboard | null = null;
  let currentMember: GuildMember | undefined;

  // Start background member cache fetch (non-blocking)
  let memberCache = new MemberCache(debug);
  memberCache.startBackgroundFetch(config, guildId);

  // Top-level menu loop
  while (true) {
    console.clear();
    if (bannerArt) {
      console.log(bannerArt);
    }
    console.log(formatGuildHeader(guild, botUser));
    console.log();

    let topLevelAction: TopLevelAction;
    try {
      if (debug) console.log("[DEBUG] Prompting for top-level menu...");
      topLevelAction = await promptTopLevelMenu();
      if (debug) console.log(`[DEBUG] Top-level action: ${topLevelAction}`);
    } catch (err) {
      if (debug) console.log(`[DEBUG] Top-level menu cancelled/error: ${err}`);
      return EXIT_CODES.USER_CANCELLED;
    }

    switch (topLevelAction) {
      case "members":
        // Member management flow
        currentMember = undefined;
        let memberMode: MemberSelectMode = "recent";
        let members: GuildMember[] = [];
        let membersFetched = false;

        memberLoop: while (true) {
          if (debug) console.log("[DEBUG] Member loop iteration, currentMember:", currentMember?.user?.username ?? "none");

          if (!currentMember) {
            console.clear();
            if (bannerArt) {
              console.log(bannerArt);
            }
            console.log(formatGuildHeader(guild, botUser));
            console.log();

            // Use cache for member data (background fetch started at app launch)
            if (!membersFetched) {
              // Wait briefly for cache if still loading
              if (memberCache.isLoading() && !memberCache.isLoaded()) {
                if (debug) console.log("[DEBUG] Waiting for member cache...");
                process.stdout.write("Loading members...");
                // Wait up to 3 seconds for cache to load
                for (let i = 0; i < 30 && memberCache.isLoading(); i++) {
                  await new Promise((r) => setTimeout(r, 100));
                }
                console.log();
              }

              if (memberCache.isLoaded()) {
                if (debug) console.log(`[DEBUG] Using cached members (${memberCache.getMemberCount()} total)`);
                if (memberMode === "recent") {
                  members = memberCache.getRecent(25);
                } else {
                  members = memberCache.getAll();
                }
              } else {
                // Fallback to API if cache failed
                if (debug) console.log("[DEBUG] Cache not ready, falling back to API...");
                if (memberMode === "recent") {
                  let result = await fetchGuildMembers(config, guildId, 25);
                  if (!result.success) {
                    console.error(`Error: ${result.error.message}`);
                    await new Promise((r) => setTimeout(r, 2000));
                    break memberLoop;
                  }
                  members = result.data.sort((a, b) =>
                    new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime()
                  );
                } else {
                  // For "all" mode without cache, just fetch first batch
                  let result = await fetchGuildMembers(config, guildId, 1000);
                  if (!result.success) {
                    console.error(`Error: ${result.error.message}`);
                    await new Promise((r) => setTimeout(r, 2000));
                    break memberLoop;
                  }
                  members = result.data;
                }
              }
              membersFetched = true;
            }

            if (members.length === 0) {
              console.log("\nNo members found.");
              await new Promise((r) => setTimeout(r, 1500));
              break memberLoop;
            }

            let selectResult: MemberSelectValue;
            try {
              if (debug) console.log(`[DEBUG] Found ${members.length} members, prompting select...`);
              selectResult = await promptMemberSelect(members, memberMode);
              if (debug) console.log(`[DEBUG] Member select result:`, selectResult);
            } catch (err) {
              if (debug) console.log(`[DEBUG] Member select cancelled/error: ${err}`);
              break memberLoop;
            }

            // Handle the result
            if (selectResult.type === "back") {
              break memberLoop;
            } else if (selectResult.type === "switch") {
              memberMode = selectResult.to;
              membersFetched = false; // Trigger refetch
              continue;
            }

            // It's a member selection
            let memberResult = await fetchGuildMember(config, guildId, selectResult.id);
            if (!memberResult.success) {
              console.error(`Error: ${memberResult.error.message}`);
              await new Promise((r) => setTimeout(r, 2000));
              continue;
            }
            currentMember = memberResult.data;
          }

          if (!currentMember) {
            console.error("Member not found");
            break memberLoop;
          }

          // Check if bot can manage roles
          let botPermissions = computeChannelPermissions(
            guildId,
            botMember.roles,
            botMember.userId,
            roles,
            [] // No channel overwrites for guild-level permission check
          );
          let canEdit = hasPermission(botPermissions, "MANAGE_ROLES");
          if (debug) console.log(`[DEBUG] canEdit roles: ${canEdit}`);

          console.clear();
          console.log(formatMemberHeader(currentMember, roles));
          console.log();

          if (memberClipboard) {
            console.log(formatMemberClipboardStatus(memberClipboard.sourceMember.name, memberClipboard.roles.length));
            console.log();
          }

          let memberAction: MemberMenuAction;
          try {
            if (debug) console.log("[DEBUG] Prompting for member menu...");
            memberAction = await promptMemberMenu(canEdit, memberClipboard !== null);
            if (debug) console.log(`[DEBUG] Member action: ${memberAction}`);
          } catch (err) {
            if (debug) console.log(`[DEBUG] Member menu cancelled/error: ${err}`);
            currentMember = undefined;
            continue;
          }

          switch (memberAction) {
            case "view":
              // Refresh member data
              if (debug) console.log("[DEBUG] Refreshing member...");
              let refreshResult = await fetchGuildMember(config, guildId, currentMember.user.id);
              if (refreshResult.success) {
                currentMember = refreshResult.data;
              }
              break;

            case "roles":
              // Role management
              if (debug) console.log("[DEBUG] Managing roles...");
              let roleChanges: { add: string[]; remove: string[] };
              try {
                roleChanges = await promptRoleToggle(currentMember.roles, roles);
              } catch (err) {
                if (debug) console.log(`[DEBUG] Role toggle cancelled: ${err}`);
                break;
              }

              if (roleChanges.add.length === 0 && roleChanges.remove.length === 0) {
                console.log("\nNo role changes selected.");
                await new Promise((r) => setTimeout(r, 1000));
                break;
              }

              console.log(`\nRole changes for ${currentMember.user.globalName ?? currentMember.user.username}:`);
              if (roleChanges.add.length > 0) {
                let addNames = roleChanges.add.map((id) => roles.find((r) => r.id === id)?.name ?? id);
                console.log(`  Add: ${addNames.join(", ")}`);
              }
              if (roleChanges.remove.length > 0) {
                let removeNames = roleChanges.remove.map((id) => roles.find((r) => r.id === id)?.name ?? id);
                console.log(`  Remove: ${removeNames.join(", ")}`);
              }

              let confirmRoles: boolean;
              try {
                confirmRoles = await promptConfirm("Apply role changes?");
              } catch {
                break;
              }

              if (!confirmRoles) {
                console.log("Cancelled.");
                break;
              }

              // Apply role changes
              let successCount = 0;
              let failCount = 0;

              for (let roleId of roleChanges.add) {
                if (debug) console.log(`[DEBUG] Adding role ${roleId}...`);
                let result = await addMemberRole(config, guildId, currentMember.user.id, roleId);
                if (result.success) {
                  successCount++;
                } else {
                  failCount++;
                  console.log(`  ❌ Failed to add ${roles.find((r) => r.id === roleId)?.name ?? roleId}: ${result.error.message}`);
                }
              }

              for (let roleId of roleChanges.remove) {
                if (debug) console.log(`[DEBUG] Removing role ${roleId}...`);
                let result = await removeMemberRole(config, guildId, currentMember.user.id, roleId);
                if (result.success) {
                  successCount++;
                } else {
                  failCount++;
                  console.log(`  ❌ Failed to remove ${roles.find((r) => r.id === roleId)?.name ?? roleId}: ${result.error.message}`);
                }
              }

              if (failCount === 0) {
                console.log(`\n✅ Applied ${successCount} role changes successfully!`);
              } else {
                console.log(`\n⚠️ Applied ${successCount} changes, ${failCount} failed`);
              }

              // Refresh member
              let updatedMember = await fetchGuildMember(config, guildId, currentMember.user.id);
              if (updatedMember.success) {
                currentMember = updatedMember.data;
              }
              await new Promise((r) => setTimeout(r, 1500));
              break;

            case "messages":
              // Message browser
              if (debug) console.log("[DEBUG] Browsing messages...");
              let messageOffset = 0;
              let messageSearchQuery: string | null = null;

              // Build channel name map for message display
              let channelMap = new Map<string, string>();
              for (let ch of channels) {
                channelMap.set(ch.id, ch.name);
              }

              messageLoop: while (true) {
                // Dynamic page size based on current terminal height
                // Discord search API max limit is 25
                let termRows = process.stdout.rows || 24;
                let messageLimit = Math.max(10, Math.min(25, termRows - 10));

                if (debug) console.log(`[DEBUG] Fetching messages, offset: ${messageOffset}, limit: ${messageLimit}, search: ${messageSearchQuery}`);

                let messagesResult;
                if (messageSearchQuery) {
                  messagesResult = await searchMemberMessagesByContent(
                    config, guildId, currentMember.user.id, messageSearchQuery, messageLimit, messageOffset
                  );
                } else {
                  messagesResult = await searchMemberMessages(
                    config, guildId, currentMember.user.id, messageLimit, messageOffset
                  );
                }

                if (!messagesResult.success) {
                  console.error(`Error: ${messagesResult.error.message}`);
                  await new Promise((r) => setTimeout(r, 2000));
                  break messageLoop;
                }

                let { messages, total } = messagesResult.data;

                console.clear();
                console.log(`Messages by ${currentMember.user.globalName ?? currentMember.user.username}`);
                console.log(formatMessagePagination(messageOffset, messageLimit, total));
                console.log();

                if (messages.length === 0) {
                  console.log(messageSearchQuery ? "No messages found matching search." : "No messages found.");
                  await new Promise((r) => setTimeout(r, 1500));
                  break messageLoop;
                }

                let hasOlder = messageOffset + messageLimit < total;
                let hasNewer = messageOffset > 0;

                // Calculate page size for message list display
                // Account for header (1), nav options (4), and margin (2)
                let messagePageSize = Math.max(10, termRows - 7);

                let selectResult: MessageSelectValue;
                try {
                  selectResult = await promptMessageList(
                    messages, guildId, channelMap, hasOlder, hasNewer, messageSearchQuery, messagePageSize
                  );
                  if (debug) console.log(`[DEBUG] Message select result:`, selectResult);
                } catch (err) {
                  if (debug) console.log(`[DEBUG] Message list cancelled: ${err}`);
                  break messageLoop;
                }

                switch (selectResult.type) {
                  case "message":
                    // Copy link to clipboard
                    try {
                      let { execSync } = await import("child_process");
                      execSync(`echo "${selectResult.link}" | pbcopy`, { stdio: "pipe" });
                      console.log(`\n✅ Copied link to clipboard`);
                      await new Promise((r) => setTimeout(r, 1000));
                    } catch {
                      console.log(`\n📋 ${selectResult.link}`);
                      await new Promise((r) => setTimeout(r, 2000));
                    }
                    break;
                  case "older":
                    messageOffset += messageLimit;
                    break;
                  case "newer":
                    messageOffset = Math.max(0, messageOffset - messageLimit);
                    break;
                  case "search":
                    let { input } = await import("@inquirer/prompts");
                    try {
                      let query = await input({ message: "Search messages:" });
                      if (query.trim()) {
                        messageSearchQuery = query.trim();
                        messageOffset = 0; // Reset pagination for new search
                      } else {
                        messageSearchQuery = null; // Clear search
                        messageOffset = 0;
                      }
                    } catch (err) {
                      if (debug) console.log(`[DEBUG] Search input cancelled: ${err}`);
                    }
                    break;
                  case "back":
                    break messageLoop;
                }
              }
              break;

            case "copy":
              // Copy member roles to clipboard
              if (debug) console.log("[DEBUG] Copying roles...");
              memberClipboard = {
                roles: currentMember.roles,
                sourceMember: {
                  id: currentMember.user.id,
                  name: currentMember.user.globalName ?? currentMember.user.username,
                },
                timestamp: Date.now(),
              };
              console.log(`\n✅ Copied ${memberClipboard.roles.length} roles from ${memberClipboard.sourceMember.name}`);
              await new Promise((r) => setTimeout(r, 1500));
              break;

            case "paste":
              // Paste roles from clipboard
              if (debug) console.log("[DEBUG] Pasting roles...");
              if (!memberClipboard) {
                console.log("\n❌ No roles in clipboard");
                await new Promise((r) => setTimeout(r, 1500));
                break;
              }

              // Calculate diff: what to add (in clipboard but not on member) and what to remove (on member but not in clipboard)
              let currentRoleSet = new Set(currentMember.roles);
              let clipboardRoleSet = new Set(memberClipboard.roles);

              // Filter out @everyone and managed roles
              let everyoneRoleId = guildId; // @everyone role ID equals guild ID
              let managedRoleIds = new Set(roles.filter((r) => r.managed).map((r) => r.id));

              let rolesToAdd = memberClipboard.roles.filter(
                (r) => !currentRoleSet.has(r) && r !== everyoneRoleId && !managedRoleIds.has(r)
              );
              let rolesToRemove = currentMember.roles.filter(
                (r) => !clipboardRoleSet.has(r) && r !== everyoneRoleId && !managedRoleIds.has(r)
              );

              if (rolesToAdd.length === 0 && rolesToRemove.length === 0) {
                console.log("\nNo role changes needed (roles already match clipboard).");
                await new Promise((r) => setTimeout(r, 1500));
                break;
              }

              console.log(`\nPaste roles from ${memberClipboard.sourceMember.name} to ${currentMember.user.globalName ?? currentMember.user.username}?`);
              if (rolesToAdd.length > 0) {
                let addNames = rolesToAdd.map((id) => roles.find((r) => r.id === id)?.name ?? id);
                console.log(`  Add: ${addNames.join(", ")}`);
              }
              if (rolesToRemove.length > 0) {
                let removeNames = rolesToRemove.map((id) => roles.find((r) => r.id === id)?.name ?? id);
                console.log(`  Remove: ${removeNames.join(", ")}`);
              }

              let confirmPasteRoles: boolean;
              try {
                confirmPasteRoles = await promptConfirm("Apply role changes?");
              } catch {
                break;
              }

              if (!confirmPasteRoles) {
                console.log("Cancelled.");
                break;
              }

              let pasteSuccessCount = 0;
              let pasteFailCount = 0;

              for (let roleId of rolesToAdd) {
                let result = await addMemberRole(config, guildId, currentMember.user.id, roleId);
                if (result.success) {
                  pasteSuccessCount++;
                } else {
                  pasteFailCount++;
                  console.log(`  ❌ Failed to add ${roles.find((r) => r.id === roleId)?.name ?? roleId}: ${result.error.message}`);
                }
              }

              for (let roleId of rolesToRemove) {
                let result = await removeMemberRole(config, guildId, currentMember.user.id, roleId);
                if (result.success) {
                  pasteSuccessCount++;
                } else {
                  pasteFailCount++;
                  console.log(`  ❌ Failed to remove ${roles.find((r) => r.id === roleId)?.name ?? roleId}: ${result.error.message}`);
                }
              }

              if (pasteFailCount === 0) {
                console.log(`\n✅ Applied ${pasteSuccessCount} role changes successfully!`);
              } else {
                console.log(`\n⚠️ Applied ${pasteSuccessCount} changes, ${pasteFailCount} failed`);
              }

              // Refresh member
              let pastedMember = await fetchGuildMember(config, guildId, currentMember.user.id);
              if (pastedMember.success) {
                currentMember = pastedMember.data;
              }
              await new Promise((r) => setTimeout(r, 2000));
              break;

            case "change":
              if (debug) console.log("[DEBUG] Changing member...");
              currentMember = undefined;
              break;

            case "exit":
              if (debug) console.log("[DEBUG] Exiting member flow...");
              break memberLoop;
          }
        }
        break;

      case "exit":
        if (debug) console.log("[DEBUG] Exiting from top-level menu...");
        return EXIT_CODES.SUCCESS;

      case "channels":
        // Channel management flow
        currentChannel = undefined;

        channelLoop: while (true) {
          if (debug) console.log("[DEBUG] Channel loop iteration, currentChannel:", currentChannel?.name ?? "none");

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
              // Escape goes back to top-level menu
              break channelLoop;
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
              if (debug) console.log("[DEBUG] Exiting channel flow...");
              break channelLoop;
          }
        }
        break;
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
