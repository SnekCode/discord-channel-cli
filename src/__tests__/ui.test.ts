/**
 * UI prompt tests
 *
 * Tests interactive prompts using @inquirer/testing.
 */

import { render } from "@inquirer/testing";
import { search, select } from "@inquirer/prompts";
import { getChannelSelectConfig, mainMenuConfig } from "../ui.js";
import type { Channel } from "../api.js";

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
      events.keypress("enter");

      await expect(answer).resolves.toBe("exit");
    });
  });
});
