/**
 * UI prompt tests
 *
 * Tests interactive prompts using @inquirer/testing.
 */

import { render } from "@inquirer/testing";
import { search, select, checkbox, confirm } from "@inquirer/prompts";
import {
  getChannelSelectConfig,
  mainMenuConfig,
  getMainMenuConfig,
  getRoleSelectConfig,
  buildPermissionChoices,
  getMemberSelectConfig,
  getMemberMenuConfig,
  getRoleToggleChoices,
  getMessageListConfig,
  getTopLevelMenuConfig,
  checkDoubleCtrlC,
  resetCtrlCState,
  DOUBLE_CTRLC_THRESHOLD_MS,
} from "../ui.js";
import { createCheckboxFilterPrompt } from "../checkbox-filter.js";
import type { Channel, Role, PermissionOverwrite } from "../api.js";
import type { GuildMember, Role as TypesRole, MemberMessage } from "../types.js";

describe("ui", () => {
  describe("channelSelect", () => {
    let mockChannels: Channel[] = [
      {
        id: "111",
        name: "general",
        type: 0,
        guildId: "999",
        position: 0,
        permissionOverwrites: [],
      },
      {
        id: "222",
        name: "voice-chat",
        type: 2,
        guildId: "999",
        position: 1,
        permissionOverwrites: [],
      },
      {
        id: "333",
        name: "announcements",
        type: 5,
        guildId: "999",
        position: 2,
        permissionOverwrites: [],
      },
    ];

    it("shows channel list with type indicators", async () => {
      let { answer, events, getScreen } = await render(
        search,
        getChannelSelectConfig(mockChannels)
      );

      expect(getScreen()).toContain("general");
      expect(getScreen()).toContain("voice-chat");
      expect(getScreen()).toContain("announcements");

      events.keypress("enter");
      await expect(answer).resolves.toBe("111");
    });

    it("allows selecting channel with arrow keys", async () => {
      let { answer, events } = await render(
        search,
        getChannelSelectConfig(mockChannels)
      );

      events.keypress("down");
      events.keypress("enter");

      await expect(answer).resolves.toBe("222");
    });

    it("supports fuzzy search", async () => {
      let { answer, events, getScreen } = await render(
        search,
        getChannelSelectConfig(mockChannels)
      );

      events.type("voice");
      await new Promise((r) => setTimeout(r, 50));

      expect(getScreen()).toContain("voice-chat");

      events.keypress("enter");
      await expect(answer).resolves.toBe("222");
    });

    describe("regex filtering", () => {
      let regexTestChannels: Channel[] = [
        {
          id: "1",
          name: "general-chat",
          type: 0,
          guildId: "999",
          position: 0,
          permissionOverwrites: [],
        },
        {
          id: "2",
          name: "general-voice",
          type: 2,
          guildId: "999",
          position: 1,
          permissionOverwrites: [],
        },
        {
          id: "3",
          name: "announcements",
          type: 5,
          guildId: "999",
          position: 2,
          permissionOverwrites: [],
        },
        {
          id: "4",
          name: "mod-admin",
          type: 0,
          guildId: "999",
          position: 3,
          permissionOverwrites: [],
        },
        {
          id: "5",
          name: "admin-logs",
          type: 0,
          guildId: "999",
          position: 4,
          permissionOverwrites: [],
        },
      ];

      it("normal input matches channels containing text (existing behavior)", async () => {
        let config = getChannelSelectConfig(regexTestChannels);
        let result = await config.source("gen");

        expect(result.length).toBe(2);
        expect(result.map((c) => c.value)).toContain("1");
        expect(result.map((c) => c.value)).toContain("2");
      });

      it("/^general matches only channels starting with general", async () => {
        let config = getChannelSelectConfig(regexTestChannels);
        let result = await config.source("/^general");

        expect(result.length).toBe(2);
        expect(result.map((c) => c.value)).toContain("1");
        expect(result.map((c) => c.value)).toContain("2");
      });

      it("/admin$ matches only channels ending with admin", async () => {
        let config = getChannelSelectConfig(regexTestChannels);
        let result = await config.source("/admin$");

        expect(result.length).toBe(1);
        expect(result[0].value).toBe("4");
      });

      it("invalid regex like /[invalid returns empty results", async () => {
        let config = getChannelSelectConfig(regexTestChannels);
        let result = await config.source("/[invalid");

        expect(result.length).toBe(0);
      });

      it("just / with no pattern returns all choices", async () => {
        let config = getChannelSelectConfig(regexTestChannels);
        let result = await config.source("/");

        expect(result.length).toBe(5);
      });
    });
  });

  describe("mainMenu", () => {
    it("shows menu options", async () => {
      let { answer, events, getScreen } = await render(select, mainMenuConfig);

      expect(getScreen()).toContain("View permissions");
      expect(getScreen()).toContain("Change channel");
      expect(getScreen()).toContain("Exit");

      events.keypress("enter");
      await expect(answer).resolves.toBe("view");
    });

    it("allows selecting different options", async () => {
      let { answer, events } = await render(select, mainMenuConfig);

      events.keypress("down");
      events.keypress("down");
      events.keypress("down");
      events.keypress("down");
      events.keypress("enter");

      await expect(answer).resolves.toBe("exit");
    });

    it("includes Copy permissions when canEdit is true", async () => {
      let config = getMainMenuConfig(true);
      let { getScreen } = await render(select, config);

      expect(getScreen()).toContain("Copy permissions");
    });

    it("excludes Copy permissions when canEdit is false", async () => {
      let config = getMainMenuConfig(false);
      let { getScreen } = await render(select, config);

      expect(getScreen()).not.toContain("Copy permissions");
    });

    it("includes Paste permissions when canEdit=true AND hasClipboard=true", async () => {
      let config = getMainMenuConfig(true, true);
      let { getScreen } = await render(select, config);

      expect(getScreen()).toContain("Paste permissions");
    });

    it("excludes Paste permissions when hasClipboard=false", async () => {
      let config = getMainMenuConfig(true, false);
      let { getScreen } = await render(select, config);

      expect(getScreen()).not.toContain("Paste permissions");
    });

    it("has correct menu order: View -> Edit -> Copy -> Paste -> Change -> Exit", async () => {
      let config = getMainMenuConfig(true, true);
      let choiceNames = config.choices.map((c) => c.name);

      expect(choiceNames).toEqual([
        "View permissions",
        "Edit permissions",
        "Copy permissions",
        "Paste permissions",
        "Change channel",
        "Exit",
      ]);
    });
  });

  describe("roleSelect", () => {
    let mockRoles: Role[] = [
      { id: "111", name: "@everyone", color: 0, position: 0, permissions: "0" },
      { id: "222", name: "Moderator", color: 0, position: 1, permissions: "0" },
      { id: "333", name: "Admin", color: 0, position: 2, permissions: "0" },
    ];

    it("shows role list", async () => {
      let { answer, events, getScreen } = await render(
        search,
        getRoleSelectConfig(mockRoles)
      );

      expect(getScreen()).toContain("@everyone");
      expect(getScreen()).toContain("Moderator");
      expect(getScreen()).toContain("Admin");

      events.keypress("enter");
      await expect(answer).resolves.toBe("111");
    });

    it("supports fuzzy search", async () => {
      let { answer, events, getScreen } = await render(
        search,
        getRoleSelectConfig(mockRoles)
      );

      events.type("mod");
      await new Promise((r) => setTimeout(r, 50));

      expect(getScreen()).toContain("Moderator");

      events.keypress("enter");
      await expect(answer).resolves.toBe("222");
    });
  });

  describe("buildPermissionChoices", () => {
    it("builds choices with default state when no overwrite", () => {
      let choices = buildPermissionChoices(undefined);

      expect(choices.length).toBeGreaterThan(0);
      expect(choices[0].state).toBe("default");
    });

    it("marks allow permissions as allow state", () => {
      let overwrite: PermissionOverwrite = {
        id: "111",
        type: 0,
        allow: "1", // CREATE_INSTANT_INVITE
        deny: "0",
      };

      let choices = buildPermissionChoices(overwrite);
      let createInvite = choices.find((c) => c.name === "CREATE_INSTANT_INVITE");

      expect(createInvite?.state).toBe("allow");
    });

    it("marks deny permissions as deny state", () => {
      let overwrite: PermissionOverwrite = {
        id: "111",
        type: 0,
        allow: "0",
        deny: "2", // KICK_MEMBERS
      };

      let choices = buildPermissionChoices(overwrite);
      let kickMembers = choices.find((c) => c.name === "KICK_MEMBERS");

      expect(kickMembers?.state).toBe("deny");
    });

    it("filters to only bot permissions when provided", () => {
      let botPerms = "1025"; // CREATE_INSTANT_INVITE (1) + VIEW_CHANNEL (1024)

      let choices = buildPermissionChoices(undefined, botPerms);

      expect(choices.length).toBe(2);
      expect(choices.map((c) => c.name)).toContain("CREATE_INSTANT_INVITE");
      expect(choices.map((c) => c.name)).toContain("VIEW_CHANNEL");
      expect(choices.map((c) => c.name)).not.toContain("KICK_MEMBERS");
    });
  });

  describe("Member UI", () => {
    let mockMembers: GuildMember[] = [
      {
        user: {
          id: "111",
          username: "testuser",
          globalName: "Test User",
          avatar: null,
        },
        nick: null,
        avatar: null,
        roles: ["role1"],
        joinedAt: "2024-01-01T00:00:00Z",
        premiumSince: null,
        pending: false,
        communicationDisabledUntil: null,
      },
      {
        user: {
          id: "222",
          username: "anotheruser",
          globalName: null,
          avatar: null,
        },
        nick: null,
        avatar: null,
        roles: [],
        joinedAt: "2024-01-02T00:00:00Z",
        premiumSince: null,
        pending: false,
        communicationDisabledUntil: null,
      },
      {
        user: {
          id: "333",
          username: "moderator",
          globalName: "Mod User",
          avatar: null,
        },
        nick: null,
        avatar: null,
        roles: ["role1", "role2"],
        joinedAt: "2024-01-03T00:00:00Z",
        premiumSince: null,
        pending: false,
        communicationDisabledUntil: null,
      },
    ];

    let mockRoles: TypesRole[] = [
      { id: "everyone", name: "@everyone", color: 0, position: 0, permissions: "0" },
      { id: "role1", name: "Member", color: 0, position: 1, permissions: "0" },
      { id: "role2", name: "Moderator", color: 0, position: 2, permissions: "0" },
      { id: "role3", name: "Admin", color: 0, position: 3, permissions: "0" },
      { id: "botRole", name: "Bot Role", color: 0, position: 4, permissions: "0", managed: true },
    ];

    describe("getMemberSelectConfig", () => {
      it("shows member list with display names and navigation", async () => {
        let { answer, events, getScreen } = await render(
          search,
          getMemberSelectConfig(mockMembers) as Parameters<typeof search>[0]
        );

        expect(getScreen()).toContain("Test User (@testuser)");
        expect(getScreen()).toContain("@anotheruser");
        expect(getScreen()).toContain("Mod User (@moderator)");
        // Navigation options
        expect(getScreen()).toContain("Show All Members");
        expect(getScreen()).toContain("Back");

        events.keypress("enter");
        await expect(answer).resolves.toEqual({ type: "member", id: "111" });
      });

      it("allows selecting member with arrow keys", async () => {
        let { answer, events } = await render(
          search,
          getMemberSelectConfig(mockMembers) as Parameters<typeof search>[0]
        );

        events.keypress("down");
        events.keypress("enter");

        await expect(answer).resolves.toEqual({ type: "member", id: "222" });
      });

      it("supports fuzzy search by username", async () => {
        let { answer, events, getScreen } = await render(
          search,
          getMemberSelectConfig(mockMembers) as Parameters<typeof search>[0]
        );

        events.type("mod");
        await new Promise((r) => setTimeout(r, 50));

        expect(getScreen()).toContain("Mod User");

        events.keypress("enter");
        await expect(answer).resolves.toEqual({ type: "member", id: "333" });
      });

      it("supports fuzzy search by global name", async () => {
        let { answer, events, getScreen } = await render(
          search,
          getMemberSelectConfig(mockMembers) as Parameters<typeof search>[0]
        );

        events.type("Test");
        await new Promise((r) => setTimeout(r, 50));

        expect(getScreen()).toContain("Test User");

        events.keypress("enter");
        await expect(answer).resolves.toEqual({ type: "member", id: "111" });
      });

      it("supports regex search with / prefix", async () => {
        let config = getMemberSelectConfig(mockMembers);
        let result = await config.source("/^test");

        // 1 matching member + 3 nav options (separator, switch mode, back)
        let memberResults = result.filter((r: any) => r.value?.type === "member");
        expect(memberResults.length).toBe(1);
        expect(memberResults[0].value).toEqual({ type: "member", id: "111" });
      });

      it("returns only nav for invalid regex", async () => {
        let config = getMemberSelectConfig(mockMembers);
        let result = await config.source("/[invalid");

        // Only nav options remain (3: separator, switch mode, back)
        let memberResults = result.filter((r: any) => r.value?.type === "member");
        expect(memberResults.length).toBe(0);
        expect(result.length).toBe(3);
      });

      it("shows Recent message for default mode", async () => {
        let config = getMemberSelectConfig(mockMembers, "recent");
        expect(config.message).toBe("Recent Members:");
      });

      it("shows All message and Recent switch for all mode", async () => {
        let { getScreen } = await render(
          search,
          getMemberSelectConfig(mockMembers, "all") as Parameters<typeof search>[0]
        );

        expect(getScreen()).toContain("Show Recent Members");
      });
    });

    describe("getMemberMenuConfig", () => {
      it("includes View Details and navigation for all users", () => {
        let choices = getMemberMenuConfig(false, false);
        let names = choices.map((c) => c.name);

        expect(names).toContain("View Details");
        expect(names).toContain("Browse Messages");
        expect(names).toContain("Change Member");
        expect(names).toContain("Back to Main Menu");
      });

      it("excludes edit options when canEdit is false", () => {
        let choices = getMemberMenuConfig(false, false);
        let names = choices.map((c) => c.name);

        expect(names).not.toContain("Manage Roles");
        expect(names).not.toContain("Copy Roles");
        expect(names).not.toContain("Paste Roles");
      });

      it("includes Manage Roles and Copy Roles when canEdit is true", () => {
        let choices = getMemberMenuConfig(true, false);
        let names = choices.map((c) => c.name);

        expect(names).toContain("Manage Roles");
        expect(names).toContain("Copy Roles");
      });

      it("excludes Paste Roles when hasClipboard is false", () => {
        let choices = getMemberMenuConfig(true, false);
        let names = choices.map((c) => c.name);

        expect(names).not.toContain("Paste Roles");
      });

      it("includes Paste Roles when canEdit and hasClipboard are both true", () => {
        let choices = getMemberMenuConfig(true, true);
        let names = choices.map((c) => c.name);

        expect(names).toContain("Paste Roles");
      });

      it("has correct menu order when all options available", () => {
        let choices = getMemberMenuConfig(true, true);
        let names = choices.map((c) => c.name);

        expect(names).toEqual([
          "View Details",
          "Manage Roles",
          "Copy Roles",
          "Paste Roles",
          "Browse Messages",
          "Change Member",
          "Back to Main Menu",
        ]);
      });
    });

    describe("promptMemberMenu", () => {
      it("shows menu options and allows selection", async () => {
        let { answer, events, getScreen } = await render(select, {
          message: "What would you like to do?",
          choices: getMemberMenuConfig(true, false),
        });

        expect(getScreen()).toContain("View Details");
        expect(getScreen()).toContain("Manage Roles");

        events.keypress("enter");
        await expect(answer).resolves.toBe("view");
      });

      it("allows navigating to different options", async () => {
        let { answer, events } = await render(select, {
          message: "What would you like to do?",
          choices: getMemberMenuConfig(true, false),
        });

        events.keypress("down");
        events.keypress("enter");

        await expect(answer).resolves.toBe("roles");
      });
    });

    describe("getRoleToggleChoices", () => {
      it("excludes @everyone role", () => {
        let choices = getRoleToggleChoices([], mockRoles);
        let names = choices.map((c) => c.name);

        expect(names).not.toContain("@everyone");
      });

      it("excludes managed (bot) roles", () => {
        let choices = getRoleToggleChoices([], mockRoles);
        let names = choices.map((c) => c.name);

        expect(names).not.toContain("Bot Role");
      });

      it("marks current roles as checked", () => {
        let choices = getRoleToggleChoices(["role1", "role2"], mockRoles);
        let memberChoice = choices.find((c) => c.value === "role1");
        let modChoice = choices.find((c) => c.value === "role2");
        let adminChoice = choices.find((c) => c.value === "role3");

        expect(memberChoice?.checked).toBe(true);
        expect(modChoice?.checked).toBe(true);
        expect(adminChoice?.checked).toBe(false);
      });

      it("sorts roles by position descending (highest first)", () => {
        let choices = getRoleToggleChoices([], mockRoles);
        let names = choices.map((c) => c.name);

        expect(names).toEqual(["Admin", "Moderator", "Member"]);
      });
    });

    describe("promptRoleToggle (checkbox-filter)", () => {
      it("shows roles with filtering and selection", async () => {
        let choices = getRoleToggleChoices(["role1"], mockRoles);
        let { answer, events, getScreen } = await render(createCheckboxFilterPrompt, {
          message: "Toggle roles:",
          choices,
        });

        expect(getScreen()).toContain("Admin");
        expect(getScreen()).toContain("Moderator");
        expect(getScreen()).toContain("Member");

        events.keypress("enter");
        let result = await answer;
        // Returns only checked items - role1 (Member) was pre-checked
        expect(result).toEqual(["role1"]);
      });

      it("can toggle items with left/right arrows", async () => {
        let choices = getRoleToggleChoices(["role3"], mockRoles);
        let { answer, events, getScreen } = await render(createCheckboxFilterPrompt, {
          message: "Toggle roles:",
          choices,
        });

        // Verify Admin is first (highest position) and checked
        expect(getScreen()).toContain("Admin");

        // Toggle Admin off with left arrow
        events.keypress("left");

        // Submit - should return empty since we toggled off role3
        events.keypress("enter");
        let result = await answer;
        expect(result).toEqual([]);
      });

      it("returns all pre-checked items when submitted without changes", async () => {
        let choices = getRoleToggleChoices(["role1", "role2", "role3"], mockRoles);
        let { answer, events } = await render(createCheckboxFilterPrompt, {
          message: "Toggle roles:",
          choices,
        });

        events.keypress("enter");
        let result = await answer;
        expect(result).toContain("role1");
        expect(result).toContain("role2");
        expect(result).toContain("role3");
      });

      it("supports type-to-filter", async () => {
        let choices = getRoleToggleChoices([], mockRoles);
        let { answer, events, getScreen } = await render(createCheckboxFilterPrompt, {
          message: "Toggle roles:",
          choices,
        });

        // Type to filter - use keypress for individual characters
        events.keypress("m");
        events.keypress("o");
        events.keypress("d");

        // Should only show Moderator after filtering
        let screen = getScreen();
        expect(screen).toContain("Moderator");
        expect(screen).toContain("mod"); // Filter text should appear

        events.keypress("enter");
        await answer;
      });

      it("shows selection count in footer", async () => {
        let choices = getRoleToggleChoices(["role1", "role2"], mockRoles);
        let { getScreen } = await render(createCheckboxFilterPrompt, {
          message: "Toggle roles:",
          choices,
        });

        // Should show 2/3 selected
        expect(getScreen()).toContain("2/3");
      });

      it("'a' key selects all visible items", async () => {
        let choices = getRoleToggleChoices([], mockRoles);
        let { answer, events, getScreen } = await render(createCheckboxFilterPrompt, {
          message: "Toggle roles:",
          choices,
        });

        // Initially no items selected (0/3)
        expect(getScreen()).toContain("0/3");

        // Press 'a' to select all
        events.keypress("a");

        // Should show 3/3 selected
        expect(getScreen()).toContain("3/3");

        events.keypress("enter");
        let result = await answer;
        expect(result).toContain("role1");
        expect(result).toContain("role2");
        expect(result).toContain("role3");
      });

      it("'i' key inverts selection of visible items", async () => {
        let choices = getRoleToggleChoices(["role1"], mockRoles);
        let { answer, events, getScreen } = await render(createCheckboxFilterPrompt, {
          message: "Toggle roles:",
          choices,
        });

        // Initially role1 selected (1/3)
        expect(getScreen()).toContain("1/3");

        // Press 'i' to invert selection
        events.keypress("i");

        // Should show 2/3 selected (role2 and role3, not role1)
        expect(getScreen()).toContain("2/3");

        events.keypress("enter");
        let result = await answer;
        expect(result).not.toContain("role1");
        expect(result).toContain("role2");
        expect(result).toContain("role3");
      });

      // Note: Ctrl+C to clear filter cannot be tested with @inquirer/testing
      // because @inquirer/core intercepts SIGINT at the readline level before
      // our custom keypress handler runs. The branch at checkbox-filter.ts:88-92
      // (key.name === "c" && key.ctrl when filter is truthy) clears the filter
      // but cannot be reached in tests. This would require manual testing.

      it("up arrow at first item stays at first item", async () => {
        let choices = getRoleToggleChoices([], mockRoles);
        let { answer, events, getScreen } = await render(createCheckboxFilterPrompt, {
          message: "Toggle roles:",
          choices,
        });

        // Cursor starts at first item (Admin - highest position)
        // Try pressing up multiple times
        events.keypress("up");
        events.keypress("up");
        events.keypress("up");

        // Toggle the current item to verify we're still at first (Admin)
        events.keypress("right");

        // Should have Admin selected
        expect(getScreen()).toContain("1/3");

        events.keypress("enter");
        await answer;
      });

      it("down arrow at last item stays at last item", async () => {
        let choices = getRoleToggleChoices([], mockRoles);
        let { answer, events } = await render(createCheckboxFilterPrompt, {
          message: "Toggle roles:",
          choices,
        });

        // Move to last item (3 items, so down twice, then keep pressing)
        events.keypress("down");
        events.keypress("down");
        events.keypress("down");
        events.keypress("down");
        events.keypress("down");

        // Toggle the current item to verify we're at last (Member - role1)
        events.keypress("right");

        events.keypress("enter");
        let result = await answer;
        // Should have selected the last item (Member = role1)
        expect(result).toEqual(["role1"]);
      });

      it("backspace removes filter characters", async () => {
        let choices = getRoleToggleChoices([], mockRoles);
        let { events, getScreen } = await render(createCheckboxFilterPrompt, {
          message: "Toggle roles:",
          choices,
        });

        // Type filter
        events.keypress("m");
        events.keypress("o");
        events.keypress("d");
        expect(getScreen()).toContain("mod");

        // Backspace to remove characters
        events.keypress("backspace");
        expect(getScreen()).toContain("mo");

        events.keypress("backspace");
        expect(getScreen()).toContain("m");

        events.keypress("backspace");
        // Filter should be empty, all items visible
        expect(getScreen()).toContain("Admin");
        expect(getScreen()).toContain("Moderator");
        expect(getScreen()).toContain("Member");
      });

      it("handles empty filter with no matches gracefully", async () => {
        let choices = getRoleToggleChoices([], mockRoles);
        let { answer, events, getScreen } = await render(createCheckboxFilterPrompt, {
          message: "Toggle roles:",
          choices,
        });

        // Type filter that matches nothing
        events.keypress("x");
        events.keypress("y");
        events.keypress("z");

        // No roles should be visible (but footer should still show)
        expect(getScreen()).not.toContain("Admin");
        expect(getScreen()).not.toContain("Moderator");
        expect(getScreen()).not.toContain("Member");
        // Selection count still shows
        expect(getScreen()).toContain("0/3");

        // Can still submit with no visible items
        events.keypress("enter");
        let result = await answer;
        expect(result).toEqual([]);
      });

      it("'a' key only selects visible filtered items", async () => {
        let choices = getRoleToggleChoices([], mockRoles);
        let { answer, events, getScreen } = await render(createCheckboxFilterPrompt, {
          message: "Toggle roles:",
          choices,
        });

        // Filter to show only Moderator
        events.keypress("m");
        events.keypress("o");
        events.keypress("d");

        // Press 'a' to select all visible (only Moderator)
        events.keypress("a");

        // Should show 1/3 selected (only Moderator)
        expect(getScreen()).toContain("1/3");

        events.keypress("enter");
        let result = await answer;
        expect(result).toEqual(["role2"]); // Only Moderator
      });

      it("'i' key only inverts visible filtered items", async () => {
        let choices = getRoleToggleChoices(["role2"], mockRoles);
        let { answer, events, getScreen } = await render(createCheckboxFilterPrompt, {
          message: "Toggle roles:",
          choices,
        });

        // Filter to show only Moderator (role2)
        events.keypress("m");
        events.keypress("o");
        events.keypress("d");

        // Initially Moderator is selected
        expect(getScreen()).toContain("1/3");

        // Press 'i' to invert (deselect Moderator since it's the only visible)
        events.keypress("i");

        // Should show 0/3 selected
        expect(getScreen()).toContain("0/3");

        events.keypress("enter");
        let result = await answer;
        expect(result).toEqual([]);
      });
    });

    describe("getMessageListConfig", () => {
      let mockMessages: MemberMessage[] = [
        {
          id: "msg1",
          content: "Hello world",
          timestamp: "2024-01-15T12:00:00.000Z",
          channelId: "ch1",
          author: { id: "111", username: "testuser", globalName: "Test User" },
        },
        {
          id: "msg2",
          content: "Another message here",
          timestamp: "2024-01-14T10:00:00.000Z",
          channelId: "ch2",
          author: { id: "111", username: "testuser", globalName: null },
        },
      ];

      let guildId = "guild123";
      let channelMap = new Map([["ch1", "general"], ["ch2", "random"]]);

      it("shows messages with date and channel", async () => {
        let { getScreen } = await render(
          search,
          getMessageListConfig(mockMessages, guildId, channelMap, false, false) as Parameters<typeof search>[0]
        );

        expect(getScreen()).toContain("2024-01-15");
        expect(getScreen()).toContain("#general");
        expect(getScreen()).toContain("Hello world");
      });

      it("shows older at top when hasOlder", async () => {
        let { getScreen } = await render(
          search,
          getMessageListConfig(mockMessages, guildId, channelMap, true, false) as Parameters<typeof search>[0]
        );

        expect(getScreen()).toContain("^ Load Older ^");
      });

      it("shows newer at bottom when hasNewer", async () => {
        let { getScreen } = await render(
          search,
          getMessageListConfig(mockMessages, guildId, channelMap, false, true) as Parameters<typeof search>[0]
        );

        expect(getScreen()).toContain("v Load Newer v");
      });

      it("shows navigation options", async () => {
        let { getScreen } = await render(
          search,
          getMessageListConfig(mockMessages, guildId, channelMap, true, true) as Parameters<typeof search>[0]
        );

        expect(getScreen()).toContain("^ Load Older ^");
        expect(getScreen()).toContain("v Load Newer v");
        expect(getScreen()).toContain("Search by Keyword");
        expect(getScreen()).toContain("Back to Member");
      });

      it("hides Older when hasOlder is false", async () => {
        let { getScreen } = await render(
          search,
          getMessageListConfig(mockMessages, guildId, channelMap, false, true) as Parameters<typeof search>[0]
        );

        expect(getScreen()).not.toContain("^ Load Older ^");
        expect(getScreen()).toContain("v Load Newer v");
      });

      it("hides Newer when hasNewer is false", async () => {
        let { getScreen } = await render(
          search,
          getMessageListConfig(mockMessages, guildId, channelMap, true, false) as Parameters<typeof search>[0]
        );

        expect(getScreen()).toContain("^ Load Older ^");
        expect(getScreen()).not.toContain("v Load Newer v");
      });

      it("returns message with link when selected (skipping older nav)", async () => {
        let { answer, events } = await render(
          search,
          getMessageListConfig(mockMessages, guildId, channelMap, true, false) as Parameters<typeof search>[0]
        );

        // First item is "^ Load Older ^", so press down to get to first message
        // Messages are reversed (oldest first), so msg2 is first
        events.keypress("down");
        events.keypress("enter");
        await expect(answer).resolves.toEqual({
          type: "message",
          id: "msg2",
          link: "https://discord.com/channels/guild123/ch2/msg2",
        });
      });

      it("returns message directly when no older nav", async () => {
        let { answer, events } = await render(
          search,
          getMessageListConfig(mockMessages, guildId, channelMap, false, false) as Parameters<typeof search>[0]
        );

        // Messages are reversed (oldest first), so msg2 is first
        events.keypress("enter");
        await expect(answer).resolves.toEqual({
          type: "message",
          id: "msg2",
          link: "https://discord.com/channels/guild123/ch2/msg2",
        });
      });

      it("filters messages by content when typing", async () => {
        let config = getMessageListConfig(mockMessages, guildId, channelMap, false, false);
        let result = await config.source("hello");

        let messageResults = result.filter((r) => r.value?.type === "message");
        expect(messageResults.length).toBe(1);
        let firstResult = messageResults[0].value;
        if (firstResult.type === "message") {
          expect(firstResult.id).toBe("msg1");
        }
      });

      it("filters messages by channel name", async () => {
        let config = getMessageListConfig(mockMessages, guildId, channelMap, false, false);
        let result = await config.source("random");

        let messageResults = result.filter((r) => r.value?.type === "message");
        expect(messageResults.length).toBe(1);
        let firstResult = messageResults[0].value;
        if (firstResult.type === "message") {
          expect(firstResult.id).toBe("msg2");
        }
      });

      it("shows search query in header when provided", () => {
        let config = getMessageListConfig(mockMessages, guildId, channelMap, false, false, "test query");
        expect(config.message).toContain("test query");
      });

      it("truncates long message content", async () => {
        let longMessage: MemberMessage = {
          id: "long",
          content: "A".repeat(200),
          timestamp: "2024-01-15T12:00:00.000Z",
          channelId: "ch1",
          author: { id: "111", username: "testuser", globalName: null },
        };

        let { getScreen } = await render(
          search,
          getMessageListConfig([longMessage], guildId, channelMap, false, false) as Parameters<typeof search>[0]
        );

        expect(getScreen()).toContain("...");
        expect(getScreen()).not.toContain("A".repeat(200));
      });
    });
  });

  describe("topLevelMenu", () => {
    it("shows menu options with Members, Channels, and Exit", async () => {
      let { answer, events, getScreen } = await render(select, getTopLevelMenuConfig());

      expect(getScreen()).toContain("Members");
      expect(getScreen()).toContain("Channels");
      expect(getScreen()).toContain("Exit");

      events.keypress("enter");
      await expect(answer).resolves.toBe("members");
    });

    it("allows selecting Channels option", async () => {
      let { answer, events } = await render(select, getTopLevelMenuConfig());

      events.keypress("down");
      events.keypress("enter");

      await expect(answer).resolves.toBe("channels");
    });

    it("allows selecting Exit option", async () => {
      let { answer, events } = await render(select, getTopLevelMenuConfig());

      events.keypress("down");
      events.keypress("down");
      events.keypress("enter");

      await expect(answer).resolves.toBe("exit");
    });

    it("has correct menu order: Members -> Channels -> Exit", () => {
      let config = getTopLevelMenuConfig();
      let choiceValues = config.choices.map((c) => c.value);

      expect(choiceValues).toEqual(["members", "channels", "exit"]);
    });

    it("has correct message", () => {
      let config = getTopLevelMenuConfig();
      expect(config.message).toBe("What would you like to manage?");
    });
  });

  describe("confirm prompt", () => {
    it("returns true when confirmed with default=true", async () => {
      let { answer, events, getScreen } = await render(confirm, {
        message: "Are you sure?",
        default: true,
      });

      expect(getScreen()).toContain("Are you sure?");

      events.keypress("enter");
      await expect(answer).resolves.toBe(true);
    });

    it("returns false when confirmed with default=false", async () => {
      let { answer, events } = await render(confirm, {
        message: "Are you sure?",
        default: false,
      });

      events.keypress("enter");
      await expect(answer).resolves.toBe(false);
    });

    it("returns true when user types y", async () => {
      let { answer, events } = await render(confirm, {
        message: "Are you sure?",
        default: false,
      });

      events.type("y");
      events.keypress("enter");
      await expect(answer).resolves.toBe(true);
    });

    it("returns false when user types n", async () => {
      let { answer, events } = await render(confirm, {
        message: "Are you sure?",
        default: true,
      });

      events.type("n");
      events.keypress("enter");
      await expect(answer).resolves.toBe(false);
    });
  });

  describe("checkDoubleCtrlC", () => {
    beforeEach(() => {
      resetCtrlCState();
    });

    it("returns false on first Ctrl+C", () => {
      let result = checkDoubleCtrlC(1000);
      expect(result).toBe(false);
    });

    it("returns true on second Ctrl+C within threshold", () => {
      checkDoubleCtrlC(1000);
      let result = checkDoubleCtrlC(1000 + DOUBLE_CTRLC_THRESHOLD_MS - 1);
      expect(result).toBe(true);
    });

    it("returns false on second Ctrl+C outside threshold", () => {
      checkDoubleCtrlC(1000);
      let result = checkDoubleCtrlC(1000 + DOUBLE_CTRLC_THRESHOLD_MS + 1);
      expect(result).toBe(false);
    });

    it("returns false on second Ctrl+C exactly at threshold", () => {
      checkDoubleCtrlC(1000);
      let result = checkDoubleCtrlC(1000 + DOUBLE_CTRLC_THRESHOLD_MS);
      expect(result).toBe(false);
    });

    it("resets state after successful double Ctrl+C detection", () => {
      checkDoubleCtrlC(1000);
      checkDoubleCtrlC(1100); // triggers double, but we need to verify next is fresh
      resetCtrlCState();
      let result = checkDoubleCtrlC(2000);
      expect(result).toBe(false);
    });

    it("tracks timing correctly across multiple presses", () => {
      // First press
      expect(checkDoubleCtrlC(1000)).toBe(false);
      // Second press outside threshold - resets timer
      expect(checkDoubleCtrlC(2000)).toBe(false);
      // Third press within threshold of second - should trigger
      expect(checkDoubleCtrlC(2400)).toBe(true);
    });
  });
});
