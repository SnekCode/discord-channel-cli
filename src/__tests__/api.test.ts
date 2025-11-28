/**
 * API layer tests
 *
 * Uses fixtures recorded from real Discord API responses.
 * Tests validate our parsing and Result pattern handling.
 */

import { jest } from "@jest/globals";
import {
  parseChannelResponse,
  parseRolesResponse,
  parseChannelsResponse,
  applyPermissionOverwrites,
  ApiConfig,
  PermissionOverwrite,
  parseGuildMembersResponse,
  fetchGuildMembers,
  searchGuildMembers,
  fetchGuildMember,
  addMemberRole,
  removeMemberRole,
  searchMemberMessages,
} from "../api.js";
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

  describe("applyPermissionOverwrites", () => {
    let mockConfig: ApiConfig = { token: "test-token" };
    let targetChannelId = "123456789";

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it("returns success with correct count when all overwrites succeed", async () => {
      let overwrites: PermissionOverwrite[] = [
        { id: "role1", type: 0, allow: "1024", deny: "0" },
        { id: "role2", type: 0, allow: "2048", deny: "0" },
        { id: "user1", type: 1, allow: "0", deny: "1024" },
      ];

      jest.spyOn(global, "fetch").mockResolvedValue(
        new Response(null, { status: 204 })
      );

      let result = await applyPermissionOverwrites(mockConfig, targetChannelId, overwrites);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.successCount).toBe(3);
        expect(result.data.failures).toHaveLength(0);
      }
    });

    it("continues on failure and reports failures with error info", async () => {
      let overwrites: PermissionOverwrite[] = [
        { id: "role1", type: 0, allow: "1024", deny: "0" },
        { id: "role2", type: 0, allow: "2048", deny: "0" },
        { id: "role3", type: 0, allow: "4096", deny: "0" },
      ];

      let callCount = 0;
      jest.spyOn(global, "fetch").mockImplementation(async () => {
        callCount++;
        if (callCount === 2) {
          return new Response(JSON.stringify({ message: "Missing Permissions" }), { status: 403 });
        }
        return new Response(null, { status: 204 });
      });

      let result = await applyPermissionOverwrites(mockConfig, targetChannelId, overwrites);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.successCount).toBe(2);
        expect(result.data.failures).toHaveLength(1);
        expect(result.data.failures[0].targetId).toBe("role2");
        expect(result.data.failures[0].error).toBeDefined();
      }
    });

    it("handles empty overwrites array", async () => {
      let overwrites: PermissionOverwrite[] = [];

      let result = await applyPermissionOverwrites(mockConfig, targetChannelId, overwrites);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.successCount).toBe(0);
        expect(result.data.failures).toHaveLength(0);
      }
    });
  });

  describe("Member API", () => {
    let mockConfig: ApiConfig = { token: "test-token" };
    let guildId = "123456789";

    afterEach(() => {
      jest.restoreAllMocks();
    });

    describe("parseGuildMembersResponse", () => {
      it("parses members array correctly", () => {
        let data = [
          {
            user: {
              id: "111",
              username: "testuser1",
              global_name: "Test User 1",
              avatar: "abc123",
            },
            nick: "Testy",
            avatar: null,
            roles: ["role1", "role2"],
            joined_at: "2023-01-01T00:00:00.000Z",
            premium_since: null,
            pending: false,
            communication_disabled_until: null,
          },
          {
            user: {
              id: "222",
              username: "testuser2",
              global_name: null,
              avatar: null,
            },
            nick: null,
            avatar: "xyz789",
            roles: [],
            joined_at: "2023-06-15T12:00:00.000Z",
            premium_since: "2023-07-01T00:00:00.000Z",
            pending: true,
            communication_disabled_until: "2024-01-01T00:00:00.000Z",
          },
        ];

        let result = parseGuildMembersResponse(data);

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toHaveLength(2);
          expect(result.data[0].user.id).toBe("111");
          expect(result.data[0].user.username).toBe("testuser1");
          expect(result.data[0].user.globalName).toBe("Test User 1");
          expect(result.data[0].nick).toBe("Testy");
          expect(result.data[0].roles).toEqual(["role1", "role2"]);
          expect(result.data[1].user.id).toBe("222");
          expect(result.data[1].pending).toBe(true);
          expect(result.data[1].premiumSince).toBe("2023-07-01T00:00:00.000Z");
        }
      });

      it("returns error for non-array response", () => {
        let result = parseGuildMembersResponse({ not: "an array" });

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.code).toBe("API_ERROR");
        }
      });
    });

    describe("fetchGuildMembers", () => {
      it("fetches members successfully", async () => {
        let mockMembers = [
          {
            user: { id: "111", username: "user1", global_name: null, avatar: null },
            nick: null,
            avatar: null,
            roles: [],
            joined_at: "2023-01-01T00:00:00.000Z",
            pending: false,
          },
        ];

        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify(mockMembers), { status: 200 })
        );

        let result = await fetchGuildMembers(mockConfig, guildId);

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toHaveLength(1);
          expect(result.data[0].user.id).toBe("111");
        }
        expect(fetch).toHaveBeenCalledWith(
          expect.stringContaining(`/guilds/${guildId}/members?limit=100`),
          expect.any(Object)
        );
      });

      it("passes custom limit and after parameters", async () => {
        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify([]), { status: 200 })
        );

        await fetchGuildMembers(mockConfig, guildId, 50, "12345");

        expect(fetch).toHaveBeenCalledWith(
          expect.stringContaining(`/guilds/${guildId}/members?limit=50&after=12345`),
          expect.any(Object)
        );
      });

      it("returns error on API failure", async () => {
        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify({ message: "Forbidden" }), { status: 403 })
        );

        let result = await fetchGuildMembers(mockConfig, guildId);

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.code).toBe("API_ERROR");
        }
      });
    });

    describe("searchGuildMembers", () => {
      it("searches members by query", async () => {
        let mockMembers = [
          {
            user: { id: "111", username: "testuser", global_name: "Test User", avatar: null },
            nick: null,
            avatar: null,
            roles: [],
            joined_at: "2023-01-01T00:00:00.000Z",
            pending: false,
          },
        ];

        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify(mockMembers), { status: 200 })
        );

        let result = await searchGuildMembers(mockConfig, guildId, "test");

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toHaveLength(1);
          expect(result.data[0].user.username).toBe("testuser");
        }
        expect(fetch).toHaveBeenCalledWith(
          expect.stringContaining(`/guilds/${guildId}/members/search?query=test&limit=25`),
          expect.any(Object)
        );
      });

      it("URL-encodes the query parameter", async () => {
        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify([]), { status: 200 })
        );

        await searchGuildMembers(mockConfig, guildId, "test user");

        expect(fetch).toHaveBeenCalledWith(
          expect.stringContaining("query=test%20user"),
          expect.any(Object)
        );
      });

      it("returns error on API failure", async () => {
        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify({ message: "Bad Request" }), { status: 400 })
        );

        let result = await searchGuildMembers(mockConfig, guildId, "test");

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.code).toBe("API_ERROR");
        }
      });
    });

    describe("fetchGuildMember", () => {
      it("fetches a single member successfully", async () => {
        let mockMember = {
          user: { id: "111", username: "testuser", global_name: "Test User", avatar: "abc" },
          nick: "Nickname",
          avatar: null,
          roles: ["role1"],
          joined_at: "2023-01-01T00:00:00.000Z",
          pending: false,
        };

        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify(mockMember), { status: 200 })
        );

        let result = await fetchGuildMember(mockConfig, guildId, "111");

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.user.id).toBe("111");
          expect(result.data.user.username).toBe("testuser");
          expect(result.data.nick).toBe("Nickname");
          expect(result.data.roles).toEqual(["role1"]);
        }
        expect(fetch).toHaveBeenCalledWith(
          expect.stringContaining(`/guilds/${guildId}/members/111`),
          expect.any(Object)
        );
      });

      it("returns error for invalid response", async () => {
        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify({ invalid: "data" }), { status: 200 })
        );

        let result = await fetchGuildMember(mockConfig, guildId, "111");

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.code).toBe("API_ERROR");
        }
      });

      it("returns error on 404", async () => {
        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify({ message: "Unknown Member" }), { status: 404 })
        );

        let result = await fetchGuildMember(mockConfig, guildId, "999");

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.code).toBe("API_ERROR");
        }
      });
    });

    describe("addMemberRole", () => {
      it("adds role successfully (returns 204)", async () => {
        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(null, { status: 204 })
        );

        let result = await addMemberRole(mockConfig, guildId, "111", "role123");

        expect(result.success).toBe(true);
        expect(fetch).toHaveBeenCalledWith(
          expect.stringContaining(`/guilds/${guildId}/members/111/roles/role123`),
          expect.objectContaining({ method: "PUT" })
        );
      });

      it("returns error on 403 (Missing Permissions)", async () => {
        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify({ message: "Missing Permissions" }), { status: 403 })
        );

        let result = await addMemberRole(mockConfig, guildId, "111", "role123");

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.code).toBe("API_ERROR");
        }
      });

      it("returns error on 404 (Unknown Member)", async () => {
        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify({ message: "Unknown Member" }), { status: 404 })
        );

        let result = await addMemberRole(mockConfig, guildId, "999", "role123");

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.code).toBe("API_ERROR");
        }
      });
    });

    describe("removeMemberRole", () => {
      it("removes role successfully (returns 204)", async () => {
        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(null, { status: 204 })
        );

        let result = await removeMemberRole(mockConfig, guildId, "111", "role123");

        expect(result.success).toBe(true);
        expect(fetch).toHaveBeenCalledWith(
          expect.stringContaining(`/guilds/${guildId}/members/111/roles/role123`),
          expect.objectContaining({ method: "DELETE" })
        );
      });

      it("returns error on 403 (Missing Permissions)", async () => {
        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify({ message: "Missing Permissions" }), { status: 403 })
        );

        let result = await removeMemberRole(mockConfig, guildId, "111", "role123");

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.code).toBe("API_ERROR");
        }
      });

      it("returns error on 404 (Unknown Role)", async () => {
        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify({ message: "Unknown Role" }), { status: 404 })
        );

        let result = await removeMemberRole(mockConfig, guildId, "111", "unknown");

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.code).toBe("API_ERROR");
        }
      });
    });

    describe("searchMemberMessages", () => {
      it("searches messages successfully", async () => {
        let mockResponse = {
          messages: [
            [
              {
                id: "msg1",
                content: "Hello world",
                timestamp: "2023-06-01T12:00:00.000Z",
                channel_id: "chan1",
                author: {
                  id: "111",
                  username: "testuser",
                  global_name: "Test User",
                },
              },
            ],
            [
              {
                id: "msg2",
                content: "Another message",
                timestamp: "2023-06-02T12:00:00.000Z",
                channel_id: "chan2",
                author: {
                  id: "111",
                  username: "testuser",
                  global_name: null,
                },
              },
            ],
          ],
          total_results: 50,
        };

        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify(mockResponse), { status: 200 })
        );

        let result = await searchMemberMessages(mockConfig, guildId, "111", 25, 0);

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.messages).toHaveLength(2);
          expect(result.data.total).toBe(50);
          expect(result.data.messages[0].id).toBe("msg1");
          expect(result.data.messages[0].content).toBe("Hello world");
          expect(result.data.messages[0].channelId).toBe("chan1");
          expect(result.data.messages[0].author.username).toBe("testuser");
          expect(result.data.messages[1].author.globalName).toBeNull();
        }
        expect(fetch).toHaveBeenCalledWith(
          expect.stringContaining(`/guilds/${guildId}/messages/search?author_id=111&limit=25&offset=0`),
          expect.any(Object)
        );
      });

      it("handles empty messages array", async () => {
        let mockResponse = {
          messages: [],
          total_results: 0,
        };

        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify(mockResponse), { status: 200 })
        );

        let result = await searchMemberMessages(mockConfig, guildId, "111", 25, 0);

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.messages).toHaveLength(0);
          expect(result.data.total).toBe(0);
        }
      });

      it("handles offset parameter for pagination", async () => {
        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify({ messages: [], total_results: 0 }), { status: 200 })
        );

        await searchMemberMessages(mockConfig, guildId, "111", 10, 20);

        expect(fetch).toHaveBeenCalledWith(
          expect.stringContaining("limit=10&offset=20"),
          expect.any(Object)
        );
      });

      it("returns error on API failure", async () => {
        jest.spyOn(global, "fetch").mockResolvedValue(
          new Response(JSON.stringify({ message: "Forbidden" }), { status: 403 })
        );

        let result = await searchMemberMessages(mockConfig, guildId, "111", 25, 0);

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.code).toBe("API_ERROR");
        }
      });
    });
  });
});
