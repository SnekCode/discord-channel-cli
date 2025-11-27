/**
 * UI Testing Examples
 *
 * Reference patterns for testing @inquirer/prompts using @inquirer/testing.
 * Use these as templates when writing TDD tests for UI components.
 *
 * Key utilities:
 * - render(prompt, config) - instruments a prompt for testing
 * - getScreen() - returns current terminal display
 * - events.keypress(key) - simulates key press (enter, down, up, space, etc.)
 * - events.type(text) - simulates typing
 * - answer - promise that resolves to final selection
 */

import { render } from "@inquirer/testing";
import { select, checkbox, search } from "@inquirer/prompts";

describe("UI Testing Examples", () => {
  describe("select prompt", () => {
    it("can render and verify initial display", async () => {
      let { getScreen } = await render(select, {
        message: "Choose a role",
        choices: [
          { name: "Admin", value: "admin" },
          { name: "Moderator", value: "mod" },
          { name: "Member", value: "member" },
        ],
      });

      let screen = getScreen();
      expect(screen).toContain("Choose a role");
      expect(screen).toContain("Admin");
    });

    it("can navigate with arrow keys and select", async () => {
      let { answer, events, getScreen } = await render(select, {
        message: "Choose a role",
        choices: [
          { name: "Admin", value: "admin" },
          { name: "Moderator", value: "mod" },
          { name: "Member", value: "member" },
        ],
      });

      events.keypress("down");
      let screen = getScreen();
      expect(screen).toContain("Moderator");

      events.keypress("enter");
      await expect(answer).resolves.toEqual("mod");
    });
  });

  describe("checkbox prompt", () => {
    it("can toggle multiple selections", async () => {
      let { answer, events, getScreen } = await render(checkbox, {
        message: "Select permissions",
        choices: [
          { name: "VIEW_CHANNEL", value: "view" },
          { name: "SEND_MESSAGES", value: "send" },
          { name: "MANAGE_MESSAGES", value: "manage" },
        ],
      });

      events.keypress("space");
      events.keypress("down");
      events.keypress("space");

      let screen = getScreen();
      expect(screen).toContain("Select permissions");

      events.keypress("enter");
      await expect(answer).resolves.toEqual(["view", "send"]);
    });
  });

  describe("search prompt", () => {
    it("can type to filter and select", async () => {
      let { answer, events, getScreen } = await render(search, {
        message: "Search for a role",
        source: async (input: string | undefined) => {
          let roles = [
            { name: "Admin", value: "admin" },
            { name: "Moderator", value: "mod" },
            { name: "Member", value: "member" },
          ];
          if (!input) return roles;
          return roles.filter((r) =>
            r.name.toLowerCase().includes(input.toLowerCase())
          );
        },
      });

      let screen = getScreen();
      expect(screen).toContain("Search for a role");

      events.type("mod");

      await new Promise((r) => setTimeout(r, 50));

      screen = getScreen();
      expect(screen).toContain("Moderator");

      events.keypress("enter");
      await expect(answer).resolves.toEqual("mod");
    });
  });
});
