/**
 * CLI module tests
 *
 * Tests for configuration loading and argument parsing.
 */

import { loadConfig, parseArgs } from "../cli.js";

describe("cli", () => {
  describe("parseArgs", () => {
    it("parses channel ID from arguments", () => {
      let result = parseArgs(["node", "cli.js", "254763091240288256"]);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.channelId).toBe("254763091240288256");
        expect(result.data.debug).toBe(false);
        expect(result.data.interactive).toBe(false);
      }
    });

    it("parses --debug flag", () => {
      let result = parseArgs(["node", "cli.js", "123", "--debug"]);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.debug).toBe(true);
      }
    });

    it("enters interactive mode when no channel ID provided", () => {
      let result = parseArgs(["node", "cli.js"]);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.interactive).toBe(true);
        expect(result.data.channelId).toBeUndefined();
      }
    });

    it("enters interactive mode with -i flag", () => {
      let result = parseArgs(["node", "cli.js", "-i"]);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.interactive).toBe(true);
      }
    });

    it("parses guild ID for interactive mode", () => {
      let result = parseArgs(["node", "cli.js", "-i", "--guild", "123456"]);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.interactive).toBe(true);
        expect(result.data.guildId).toBe("123456");
      }
    });
  });

  describe("loadConfig", () => {
    let originalEnv: NodeJS.ProcessEnv;

    beforeEach(() => {
      originalEnv = { ...process.env };
    });

    afterEach(() => {
      process.env = originalEnv;
    });

    it("loads token from environment", () => {
      process.env.DISCORD_TOKEN = "test-token-123";

      let result = loadConfig();

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.token).toBe("test-token-123");
      }
    });

    it("returns error when token missing", () => {
      delete process.env.DISCORD_TOKEN;

      let result = loadConfig();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("CONFIG_ERROR");
        expect(result.error.message).toContain("DISCORD_TOKEN");
      }
    });
  });
});
