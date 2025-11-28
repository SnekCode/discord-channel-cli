/**
 * 3-state permission selector tests
 *
 * Tests for the custom tristate checkbox that cycles through:
 * Right arrow: ○ default → ✓ allow → ✗ deny
 * Left arrow:  ○ default → ✗ deny → ✓ allow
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

  it("cycles left arrow (default → deny → allow)", async () => {
    let { answer, events, getScreen } = await render(createTristatePrompt, {
      message: "Edit permissions:",
      choices,
    });

    // First left: default → deny
    events.keypress("left");
    expect(getScreen()).toContain("✗");

    // Second left: deny → allow
    events.keypress("left");
    expect(getScreen()).toContain("✓");

    // Third left: allow → default
    events.keypress("left");
    expect(getScreen()).toContain("○");

    events.keypress("enter");
    let result = await answer;
    expect(result.allow).toEqual([]);
    expect(result.deny).toEqual([]);
  });

  it("cycles right arrow (default → allow → deny)", async () => {
    let { answer, events, getScreen } = await render(createTristatePrompt, {
      message: "Edit permissions:",
      choices,
    });

    // First right: default → allow
    events.keypress("right");
    expect(getScreen()).toContain("✓");

    // Second right: allow → deny
    events.keypress("right");
    expect(getScreen()).toContain("✗");

    // Third right: deny → default
    events.keypress("right");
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

    // Set VIEW_CHANNEL to allow (right arrow: default → allow)
    events.keypress("right");

    // Move to SEND_MESSAGES, set to deny (left arrow: default → deny)
    events.keypress("down");
    events.keypress("left");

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
