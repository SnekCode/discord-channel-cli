/**
 * 3-state permission selector tests
 *
 * Tests for the custom tristate checkbox that cycles through:
 * ○ default (inherit) → ✓ allow → ✗ deny → ○ default
 */

import { render } from "@inquirer/testing";
import { createTristatePrompt, type TristateChoice, type TristateResult } from "../tristate.js";

describe("tristate", () => {
  let choices: TristateChoice[] = [
    { name: "VIEW_CHANNEL", value: "VIEW_CHANNEL" },
    { name: "SEND_MESSAGES", value: "SEND_MESSAGES" },
    { name: "MANAGE_MESSAGES", value: "MANAGE_MESSAGES" },
  ];

  it("shows all permissions with default state", async () => {
    let { getScreen } = await render(createTristatePrompt, {
      message: "Edit permissions:",
      choices,
    });

    expect(getScreen()).toContain("VIEW_CHANNEL");
    expect(getScreen()).toContain("SEND_MESSAGES");
    expect(getScreen()).toContain("○"); // default indicator
  });

  it("cycles through states with space", async () => {
    let { answer, events, getScreen } = await render(createTristatePrompt, {
      message: "Edit permissions:",
      choices,
    });

    // First space: default → allow
    events.keypress("space");
    expect(getScreen()).toContain("✓");

    // Second space: allow → deny
    events.keypress("space");
    expect(getScreen()).toContain("✗");

    // Third space: deny → default
    events.keypress("space");
    expect(getScreen()).toContain("○");

    events.keypress("enter");
    let result = await answer;
    expect(result.allow).toEqual([]);
    expect(result.deny).toEqual([]);
  });

  it("returns allow and deny arrays", async () => {
    let { answer, events } = await render(createTristatePrompt, {
      message: "Edit permissions:",
      choices,
    });

    // Set VIEW_CHANNEL to allow
    events.keypress("space");

    // Move to SEND_MESSAGES, set to deny
    events.keypress("down");
    events.keypress("space");
    events.keypress("space");

    events.keypress("enter");

    let result = await answer;
    expect(result.allow).toContain("VIEW_CHANNEL");
    expect(result.deny).toContain("SEND_MESSAGES");
  });

  it("pre-selects current permissions", async () => {
    let choicesWithState: TristateChoice[] = [
      { name: "VIEW_CHANNEL", value: "VIEW_CHANNEL", state: "allow" },
      { name: "SEND_MESSAGES", value: "SEND_MESSAGES", state: "deny" },
      { name: "MANAGE_MESSAGES", value: "MANAGE_MESSAGES" },
    ];

    let { answer, events } = await render(createTristatePrompt, {
      message: "Edit permissions:",
      choices: choicesWithState,
    });

    // Submit without changes
    events.keypress("enter");

    let result = await answer;
    expect(result.allow).toContain("VIEW_CHANNEL");
    expect(result.deny).toContain("SEND_MESSAGES");
  });

  it("supports type-to-filter", async () => {
    let { getScreen, events } = await render(createTristatePrompt, {
      message: "Edit permissions:",
      choices,
    });

    events.keypress("v");
    await new Promise((r) => setTimeout(r, 50));

    let screen = getScreen();
    expect(screen).toContain("VIEW_CHANNEL");
    expect(screen).not.toContain("MANAGE_MESSAGES");
  });
});
