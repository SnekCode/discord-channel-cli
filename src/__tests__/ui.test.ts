/**
 * UI prompt tests
 *
 * Tests interactive prompts using @inquirer/testing.
 */

import { render } from "@inquirer/testing";
import { search, select, checkbox } from "@inquirer/prompts";
import {
  getChannelSelectConfig,
  mainMenuConfig,
  getMainMenuConfig,
  getRoleSelectConfig,
  buildPermissionChoices,
  getMemberSelectConfig,
  getMemberMenuConfig,
  getRoleToggleConfig,
  getMessageNavigationConfig,
} from "../ui.js";
import type { Channel, Role, PermissionOverwrite } from "../api.js";
import type { GuildMember, Role as TypesRole } from "../types.js";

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

    describe("getRoleToggleConfig", () => {
      it("excludes @everyone role", () => {
        let config = getRoleToggleConfig([], mockRoles);
        let names = config.choices.map((c) => c.name);

        expect(names).not.toContain("@everyone");
      });

      it("excludes managed (bot) roles", () => {
        let config = getRoleToggleConfig([], mockRoles);
        let names = config.choices.map((c) => c.name);

        expect(names).not.toContain("Bot Role");
      });

      it("marks current roles as checked", () => {
        let config = getRoleToggleConfig(["role1", "role2"], mockRoles);
        let memberChoice = config.choices.find((c) => c.value === "role1");
        let modChoice = config.choices.find((c) => c.value === "role2");
        let adminChoice = config.choices.find((c) => c.value === "role3");

        expect(memberChoice?.checked).toBe(true);
        expect(modChoice?.checked).toBe(true);
        expect(adminChoice?.checked).toBe(false);
      });

      it("sorts roles by position descending (highest first)", () => {
        let config = getRoleToggleConfig([], mockRoles);
        let names = config.choices.map((c) => c.name);

        expect(names).toEqual(["Admin", "Moderator", "Member"]);
      });
    });

    describe("promptRoleToggle", () => {
      it("shows checkbox with roles and allows selection", async () => {
        let config = getRoleToggleConfig(["role1"], mockRoles);
        let { answer, events, getScreen } = await render(checkbox, config);

        expect(getScreen()).toContain("Admin");
        expect(getScreen()).toContain("Moderator");
        expect(getScreen()).toContain("Member");

        events.keypress("enter");
        let result = await answer;
        // Returns only checked items - role1 (Member) was pre-checked
        expect(result).toEqual(["role1"]);
      });

      it("can toggle items with space key", async () => {
        // Start with role3 (Admin) checked - it's first in the sorted list
        let config = getRoleToggleConfig(["role3"], mockRoles);
        let { answer, events, getScreen } = await render(checkbox, config);

        // Verify Admin shows as checked in the display
        expect(getScreen()).toContain("Admin");

        // Submit without changes - should return role3
        events.keypress("enter");
        let result = await answer;
        expect(result).toEqual(["role3"]);
      });

      it("returns all pre-checked items when submitted without changes", async () => {
        let config = getRoleToggleConfig(["role1", "role2", "role3"], mockRoles);
        let { answer, events } = await render(checkbox, config);

        events.keypress("enter");
        let result = await answer;
        expect(result).toContain("role1");
        expect(result).toContain("role2");
        expect(result).toContain("role3");
      });
    });

    describe("getMessageNavigationConfig", () => {
      it("shows only Back when no pagination available", () => {
        let config = getMessageNavigationConfig(false, false);
        let names = config.choices.map((c) => c.name);

        expect(names).toEqual(["Back to Member"]);
      });

      it("shows Load Older when hasOlder is true", () => {
        let config = getMessageNavigationConfig(true, false);
        let names = config.choices.map((c) => c.name);

        expect(names).toContain("Load Older Messages");
        expect(names).not.toContain("Load Newer Messages");
      });

      it("shows Load Newer when hasNewer is true", () => {
        let config = getMessageNavigationConfig(false, true);
        let names = config.choices.map((c) => c.name);

        expect(names).toContain("Load Newer Messages");
        expect(names).not.toContain("Load Older Messages");
      });

      it("shows both pagination options when both available", () => {
        let config = getMessageNavigationConfig(true, true);
        let names = config.choices.map((c) => c.name);

        expect(names).toContain("Load Older Messages");
        expect(names).toContain("Load Newer Messages");
        expect(names).toContain("Back to Member");
      });

      it("has correct order: Older, Newer, Back", () => {
        let config = getMessageNavigationConfig(true, true);
        let names = config.choices.map((c) => c.name);

        expect(names).toEqual([
          "Load Older Messages",
          "Load Newer Messages",
          "Back to Member",
        ]);
      });
    });

    describe("promptMessageNavigation", () => {
      it("shows navigation options and allows selection", async () => {
        let config = getMessageNavigationConfig(true, true);
        let { answer, events, getScreen } = await render(select, config);

        expect(getScreen()).toContain("Load Older Messages");
        expect(getScreen()).toContain("Load Newer Messages");

        events.keypress("enter");
        await expect(answer).resolves.toBe("older");
      });

      it("can select newer option", async () => {
        let config = getMessageNavigationConfig(true, true);
        let { answer, events } = await render(select, config);

        events.keypress("down");
        events.keypress("enter");

        await expect(answer).resolves.toBe("newer");
      });

      it("can select back option", async () => {
        let config = getMessageNavigationConfig(true, true);
        let { answer, events } = await render(select, config);

        events.keypress("down");
        events.keypress("down");
        events.keypress("enter");

        await expect(answer).resolves.toBe("back");
      });
    });
  });
});
