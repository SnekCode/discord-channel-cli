/**
 * API layer tests
 *
 * Uses fixtures recorded from real Discord API responses.
 * Tests validate our parsing and Result pattern handling.
 */

import { parseChannelResponse, parseRolesResponse, parseChannelsResponse } from "../api.js";
import channelFixture from "./fixtures/channel-254763091240288256.json" with { type: "json" };
import rolesFixture from "./fixtures/guild-roles-254763091240288256.json" with { type: "json" };
import channelsFixture from "./fixtures/guild-channels-254763091240288256.json" with { type: "json" };

describe("api", () => {
  describe("parseChannelResponse", () => {
    it("parses channel from fixture", () => {
      let result = parseChannelResponse(channelFixture);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe("254763091240288256");
        expect(result.data.name).toBe("general");
        expect(result.data.type).toBe(0);
        expect(result.data.guildId).toBe("254763091240288256");
      }
    });

    it("parses permission overwrites", () => {
      let result = parseChannelResponse(channelFixture);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.permissionOverwrites).toHaveLength(1);
        expect(result.data.permissionOverwrites[0]).toEqual({
          id: "254763091240288256",
          type: 0,
          allow: "0",
          deny: "268435472",
        });
      }
    });

    it("returns error for invalid response", () => {
      let result = parseChannelResponse({ invalid: "data" });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("API_ERROR");
      }
    });
  });

  describe("parseRolesResponse", () => {
    it("parses roles from fixture", () => {
      let result = parseRolesResponse(rolesFixture);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBeGreaterThan(0);
        expect(result.data[0].name).toBe("@everyone");
      }
    });

    it("parses role with all fields", () => {
      let result = parseRolesResponse(rolesFixture);

      expect(result.success).toBe(true);
      if (result.success) {
        let bossRole = result.data.find((r) => r.name === "Boss");
        expect(bossRole).toBeDefined();
        expect(bossRole?.id).toBe("254763871103877120");
        expect(bossRole?.color).toBe(2067276);
        expect(bossRole?.position).toBe(6);
      }
    });

    it("returns error for invalid response", () => {
      let result = parseRolesResponse({ not: "an array" });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("API_ERROR");
      }
    });
  });

  describe("parseChannelsResponse", () => {
    it("parses channels from fixture", () => {
      let result = parseChannelsResponse(channelsFixture);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(8);
        expect(result.data[0].name).toBe("general");
        expect(result.data[0].type).toBe(0);
      }
    });

    it("parses channel with position", () => {
      let result = parseChannelsResponse(channelsFixture);

      expect(result.success).toBe(true);
      if (result.success) {
        let testingChannel = result.data.find((c) => c.name === "testing");
        expect(testingChannel).toBeDefined();
        expect(testingChannel?.position).toBe(1);
      }
    });

    it("parses voice channels", () => {
      let result = parseChannelsResponse(channelsFixture);

      expect(result.success).toBe(true);
      if (result.success) {
        let voiceChannels = result.data.filter((c) => c.type === 2);
        expect(voiceChannels.length).toBe(5);
      }
    });

    it("returns error for invalid response", () => {
      let result = parseChannelsResponse({ not: "an array" });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe("API_ERROR");
      }
    });
  });
});
