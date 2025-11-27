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
      }
    });

    it("parses --debug flag", () => {
      let result = parseArgs(["node", "cli.js", "123", "--debug"]);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.debug).toBe(true);
      }
    });

    it("returns error when channel ID missing", () => {
      let result = parseArgs(["node", "cli.js"]);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("CONFIG_ERROR");
        expect(result.error.message).toContain("channel ID");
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
