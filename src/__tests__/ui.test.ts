/**
 * UI prompt tests
 *
 * Tests interactive prompts using @inquirer/testing.
 */

import { render } from "@inquirer/testing";
import { search, select } from "@inquirer/prompts";
import {
  getChannelSelectConfig,
  mainMenuConfig,
  getRoleSelectConfig,
  buildPermissionChoices,
} from "../ui.js";
import type { Channel, Role, PermissionOverwrite } from "../api.js";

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
      events.keypress("enter");

      await expect(answer).resolves.toBe("exit");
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
});
