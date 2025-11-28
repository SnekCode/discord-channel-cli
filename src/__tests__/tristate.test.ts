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

  it("backspace removes characters from filter", async () => {
    let { getScreen, events } = await render(createTristatePrompt, {
      message: "Edit permissions:",
      choices,
    });

    // Type "vi" to filter
    events.keypress("v");
    events.keypress("i");
    await new Promise((r) => setTimeout(r, 50));

    let screen = getScreen();
    expect(screen).toContain("VIEW_CHANNEL");
    expect(screen).not.toContain("SEND_MESSAGES");
    expect(screen).not.toContain("MANAGE_MESSAGES");

    // Backspace to remove "i", filter becomes "v"
    events.keypress("backspace");
    await new Promise((r) => setTimeout(r, 50));

    screen = getScreen();
    expect(screen).toContain("VIEW_CHANNEL");
    // Still filtered to "v" so others still hidden
    expect(screen).not.toContain("SEND_MESSAGES");
    expect(screen).not.toContain("MANAGE_MESSAGES");

    // Backspace again to clear filter entirely
    events.keypress("backspace");
    await new Promise((r) => setTimeout(r, 50));

    screen = getScreen();
    // All choices visible again
    expect(screen).toContain("VIEW_CHANNEL");
    expect(screen).toContain("SEND_MESSAGES");
    expect(screen).toContain("MANAGE_MESSAGES");
  });

  it("space adds space to filter text", async () => {
    let moreChoices: TristateChoice[] = [
      { name: "VIEW CHANNEL", value: "VIEW_CHANNEL" },
      { name: "SEND MESSAGES", value: "SEND_MESSAGES" },
      { name: "VIEW AUDIT LOG", value: "VIEW_AUDIT_LOG" },
    ];

    let { getScreen, events } = await render(createTristatePrompt, {
      message: "Edit permissions:",
      choices: moreChoices,
    });

    // Type "view " (with space)
    events.keypress("v");
    events.keypress("i");
    events.keypress("e");
    events.keypress("w");
    events.keypress("space");
    await new Promise((r) => setTimeout(r, 50));

    let screen = getScreen();
    // Both VIEW CHANNEL and VIEW AUDIT LOG match "view "
    expect(screen).toContain("VIEW CHANNEL");
    expect(screen).toContain("VIEW AUDIT LOG");
    expect(screen).not.toContain("SEND MESSAGES");

    // Add "c" to filter to "view c" - only VIEW CHANNEL matches
    events.keypress("c");
    await new Promise((r) => setTimeout(r, 50));

    screen = getScreen();
    expect(screen).toContain("VIEW CHANNEL");
    expect(screen).not.toContain("VIEW AUDIT LOG");
  });

  it("up key navigates to previous item", async () => {
    let { getScreen, events, answer } = await render(createTristatePrompt, {
      message: "Edit permissions:",
      choices,
    });

    // Move down to SEND_MESSAGES
    events.keypress("down");
    await new Promise((r) => setTimeout(r, 50));

    // Set it to allow
    events.keypress("right");
    await new Promise((r) => setTimeout(r, 50));

    // Move up back to VIEW_CHANNEL
    events.keypress("up");
    await new Promise((r) => setTimeout(r, 50));

    // Set it to deny
    events.keypress("left");
    await new Promise((r) => setTimeout(r, 50));

    events.keypress("enter");
    let result = await answer;

    // VIEW_CHANNEL should be deny (we navigated back up to it)
    expect(result.deny).toContain("VIEW_CHANNEL");
    // SEND_MESSAGES should be allow (we set it before navigating up)
    expect(result.allow).toContain("SEND_MESSAGES");
  });

});
