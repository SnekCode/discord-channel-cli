/**
 * Display formatting tests
 *
 * Tests for formatting channel permissions for terminal output.
 */

import {
  formatPermissionOverwrites,
  formatRecentActivity,
  formatGuildHeader,
  formatClipboardStatus,
  formatMemberHeader,
  formatMemberRoles,
  formatMemberMessage,
  formatMessagePagination,
  formatMemberClipboardStatus,
} from "../display.js";
import type { Channel, Role, PermissionOverwrite, Guild, BotUser } from "../api.js";
import type { GuildMember, MemberMessage } from "../types.js";

describe("display", () => {
  let mockRoles: Role[] = [
    { id: "111", name: "@everyone", color: 0, position: 0, permissions: "0" },
    { id: "222", name: "Moderator", color: 0, position: 1, permissions: "0" },
    { id: "333", name: "Admin", color: 0, position: 2, permissions: "0" },
  ];

  describe("formatPermissionOverwrites", () => {
    it("formats single role overwrite with allow", () => {
      let overwrites: PermissionOverwrite[] = [
        { id: "222", type: 0, allow: "1024", deny: "0" },
      ];

      let result = formatPermissionOverwrites(overwrites, mockRoles);

      expect(result).toContain("Moderator");
      expect(result).toContain("VIEW_CHANNEL");
      expect(result).toContain("Allow");
    });

    it("formats role overwrite with deny", () => {
      let overwrites: PermissionOverwrite[] = [
        { id: "111", type: 0, allow: "0", deny: "268435456" },
      ];

      let result = formatPermissionOverwrites(overwrites, mockRoles);

      expect(result).toContain("@everyone");
      expect(result).toContain("MANAGE_ROLES");
      expect(result).toContain("Deny");
    });

    it("formats multiple overwrites", () => {
      let overwrites: PermissionOverwrite[] = [
        { id: "111", type: 0, allow: "1024", deny: "0" },
        { id: "222", type: 0, allow: "0", deny: "2048" },
      ];

      let result = formatPermissionOverwrites(overwrites, mockRoles);

      expect(result).toContain("@everyone");
      expect(result).toContain("Moderator");
    });

    it("shows member ID for type 1 overwrites", () => {
      let overwrites: PermissionOverwrite[] = [
        { id: "999888777", type: 1, allow: "1024", deny: "0" },
      ];

      let result = formatPermissionOverwrites(overwrites, mockRoles);

      expect(result).toContain("Member");
      expect(result).toContain("999888777");
    });

    it("returns message for empty overwrites", () => {
      let result = formatPermissionOverwrites([], mockRoles);

      expect(result).toContain("No permission overwrites");
    });

    it("shows unknown role for missing role ID", () => {
      let overwrites: PermissionOverwrite[] = [
        { id: "unknown-id", type: 0, allow: "1024", deny: "0" },
      ];

      let result = formatPermissionOverwrites(overwrites, mockRoles);

      expect(result).toContain("Unknown Role");
      expect(result).toContain("unknown-id");
    });
  });

  describe("formatRecentActivity", () => {
    let makeChannel = (name: string, type: number, lastMessageId?: string): Channel => ({
      id: `ch-${name}`,
      name,
      type,
      guildId: "guild1",
      position: 0,
      permissionOverwrites: [],
      lastMessageId,
    });

    it("shows recent text channels sorted by activity", () => {
      let now = Date.now();
      let older = ((BigInt(now - 3600000) - 1420070400000n) << 22n).toString();
      let newer = ((BigInt(now - 60000) - 1420070400000n) << 22n).toString();

      let channels = [
        makeChannel("old-channel", 0, older),
        makeChannel("new-channel", 0, newer),
      ];

      let result = formatRecentActivity(channels);

      expect(result).toContain("Recent Activity");
      expect(result).toContain("new-channel");
      expect(result).toContain("old-channel");
      expect(result.indexOf("new-channel")).toBeLessThan(result.indexOf("old-channel"));
    });

    it("limits to specified number of channels", () => {
      let now = Date.now();
      let channels = [1, 2, 3, 4, 5, 6].map((i) => {
        let snowflake = ((BigInt(now - i * 1000) - 1420070400000n) << 22n).toString();
        return makeChannel(`channel-${i}`, 0, snowflake);
      });

      let result = formatRecentActivity(channels, 3);

      expect(result).toContain("channel-1");
      expect(result).toContain("channel-2");
      expect(result).toContain("channel-3");
      expect(result).not.toContain("channel-4");
    });

    it("excludes voice channels and categories", () => {
      let now = Date.now();
      let snowflake = ((BigInt(now) - 1420070400000n) << 22n).toString();

      let channels = [
        makeChannel("text", 0, snowflake),
        makeChannel("voice", 2, snowflake),
        makeChannel("category", 4, snowflake),
      ];

      let result = formatRecentActivity(channels);

      expect(result).toContain("text");
      expect(result).not.toContain("voice");
      expect(result).not.toContain("category");
    });

    it("shows message when no activity", () => {
      let result = formatRecentActivity([]);

      expect(result).toContain("No recent activity");
    });

    it("formats time ago correctly", () => {
      let now = Date.now();
      let secondsAgo = ((BigInt(now - 30000) - 1420070400000n) << 22n).toString();
      let minutesAgo = ((BigInt(now - 300000) - 1420070400000n) << 22n).toString();
      let hoursAgo = ((BigInt(now - 7200000) - 1420070400000n) << 22n).toString();

      let channels = [
        makeChannel("seconds", 0, secondsAgo),
        makeChannel("minutes", 0, minutesAgo),
        makeChannel("hours", 0, hoursAgo),
      ];

      let result = formatRecentActivity(channels);

      expect(result).toMatch(/\d+s ago/);
      expect(result).toMatch(/\d+m ago/);
      expect(result).toMatch(/\d+h ago/);
    });
  });

  describe("formatGuildHeader", () => {
    let mockGuild: Guild = {
      id: "123456789",
      name: "The Snake Hole",
      memberCount: 16,
      onlineCount: 6,
      banner: null,
    };

    let mockBot: BotUser = {
      id: "987654321",
      username: "Poke Game Server",
    };

    it("displays guild name", () => {
      let result = formatGuildHeader(mockGuild, mockBot);

      expect(result).toContain("The Snake Hole");
    });

    it("displays member count", () => {
      let result = formatGuildHeader(mockGuild, mockBot);

      expect(result).toContain("16 members");
    });

    it("displays online count", () => {
      let result = formatGuildHeader(mockGuild, mockBot);

      expect(result).toContain("6 online");
    });

    it("displays bot name", () => {
      let result = formatGuildHeader(mockGuild, mockBot);

      expect(result).toContain("Poke Game Server");
    });

    it("formats all info in a readable layout", () => {
      let result = formatGuildHeader(mockGuild, mockBot);

      expect(result).toMatch(/The Snake Hole/);
      expect(result).toMatch(/16 members.*6 online/);
      expect(result).toMatch(/Bot:.*Poke Game Server/);
    });
  });

  describe("formatClipboardStatus", () => {
    it("shows channel name and overwrite count", () => {
      let result = formatClipboardStatus("general", 5);

      expect(result).toContain("Clipboard");
      expect(result).toContain("#general");
      expect(result).toContain("5 overwrites");
    });
  });

  describe("Member display functions", () => {
    let mockRolesForMember: Role[] = [
      { id: "111", name: "@everyone", color: 0, position: 0, permissions: "0" },
      { id: "222", name: "Member", color: 0, position: 1, permissions: "0" },
      { id: "333", name: "Moderator", color: 0x3498db, position: 5, permissions: "0" },
      { id: "444", name: "Admin", color: 0xe74c3c, position: 10, permissions: "0" },
    ];

    describe("formatMemberHeader", () => {
      let makeMember = (overrides: Partial<GuildMember> = {}): GuildMember => ({
        user: {
          id: "123456789",
          username: "testuser",
          globalName: "Test User",
          avatar: null,
        },
        nick: null,
        avatar: null,
        roles: ["222", "333"],
        joinedAt: "2023-06-15T10:30:00.000Z",
        premiumSince: null,
        pending: false,
        communicationDisabledUntil: null,
        ...overrides,
      });

      it("displays member global name and username", () => {
        let member = makeMember();
        let result = formatMemberHeader(member, mockRolesForMember);

        expect(result).toContain("Test User");
        expect(result).toContain("@testuser");
      });

      it("displays nickname when present", () => {
        let member = makeMember({ nick: "Testy" });
        let result = formatMemberHeader(member, mockRolesForMember);

        expect(result).toContain("Testy");
      });

      it("falls back to username when no global name", () => {
        let member = makeMember({
          user: {
            id: "123456789",
            username: "justusername",
            globalName: null,
            avatar: null,
          },
        });
        let result = formatMemberHeader(member, mockRolesForMember);

        expect(result).toContain("justusername");
      });

      it("displays join date", () => {
        let member = makeMember();
        let result = formatMemberHeader(member, mockRolesForMember);

        expect(result).toContain("Joined:");
        expect(result).toContain("Jun 15, 2023");
      });

      it("displays member roles", () => {
        let member = makeMember({ roles: ["333", "444"] });
        let result = formatMemberHeader(member, mockRolesForMember);

        expect(result).toContain("Roles:");
        expect(result).toContain("Moderator");
        expect(result).toContain("Admin");
      });
    });

    describe("formatMemberRoles", () => {
      it("converts role IDs to names", () => {
        let result = formatMemberRoles(["222", "333"], mockRolesForMember);

        expect(result).toContain("Member");
        expect(result).toContain("Moderator");
      });

      it("sorts roles by position descending", () => {
        let result = formatMemberRoles(["222", "333", "444"], mockRolesForMember);

        expect(result.indexOf("Admin")).toBeLessThan(result.indexOf("Moderator"));
        expect(result.indexOf("Moderator")).toBeLessThan(result.indexOf("Member"));
      });

      it("excludes @everyone role", () => {
        let result = formatMemberRoles(["111", "222"], mockRolesForMember);

        expect(result).not.toContain("@everyone");
        expect(result).toContain("Member");
      });

      it("returns 'No roles' for empty role list", () => {
        let result = formatMemberRoles([], mockRolesForMember);

        expect(result).toBe("No roles");
      });

      it("returns 'No roles' when only @everyone", () => {
        let result = formatMemberRoles(["111"], mockRolesForMember);

        expect(result).toBe("No roles");
      });
    });

    describe("formatMemberMessage", () => {
      let makeMessage = (overrides: Partial<MemberMessage> = {}): MemberMessage => ({
        id: "987654321",
        content: "Hello, this is a test message!",
        timestamp: "2024-01-15T14:30:00.000Z",
        channelId: "channel123",
        author: {
          id: "123456789",
          username: "testuser",
          globalName: "Test User",
        },
        ...overrides,
      });

      let testGuildId = "guild123";

      it("formats message with date", () => {
        let message = makeMessage();
        let result = formatMemberMessage(message, testGuildId);

        expect(result).toContain("2024-01-15");
      });

      it("displays channel name when provided", () => {
        let message = makeMessage();
        let result = formatMemberMessage(message, testGuildId, "general");

        expect(result).toContain("#general");
      });

      it("falls back to channel ID when name not provided", () => {
        let message = makeMessage({ channelId: "ch999" });
        let result = formatMemberMessage(message, testGuildId);

        expect(result).toContain("#ch999");
      });

      it("displays message content", () => {
        let message = makeMessage({ content: "This is my message" });
        let result = formatMemberMessage(message, testGuildId);

        expect(result).toContain("This is my message");
      });

      it("truncates long content at 100 characters", () => {
        let longContent = "A".repeat(150);
        let message = makeMessage({ content: longContent });
        let result = formatMemberMessage(message, testGuildId);

        expect(result).toContain("A".repeat(97) + "...");
        expect(result).not.toContain("A".repeat(100));
      });

      it("does not truncate content under 100 characters", () => {
        let shortContent = "A".repeat(99);
        let message = makeMessage({ content: shortContent });
        let result = formatMemberMessage(message, testGuildId);

        expect(result).toContain(shortContent);
        expect(result).not.toContain("...");
      });

      it("includes Discord message link", () => {
        let message = makeMessage({ id: "msg123", channelId: "ch456" });
        let result = formatMemberMessage(message, testGuildId);

        expect(result).toContain("https://discord.com/channels/guild123/ch456/msg123");
      });
    });

    describe("formatMessagePagination", () => {
      it("shows correct range for first page", () => {
        let result = formatMessagePagination(0, 10, 155);

        expect(result).toBe("Messages 1-10 of 155");
      });

      it("shows correct range for middle page", () => {
        let result = formatMessagePagination(50, 10, 155);

        expect(result).toBe("Messages 51-60 of 155");
      });

      it("shows correct range for last page", () => {
        let result = formatMessagePagination(150, 10, 155);

        expect(result).toBe("Messages 151-155 of 155");
      });

      it("handles small result set", () => {
        let result = formatMessagePagination(0, 10, 3);

        expect(result).toBe("Messages 1-3 of 3");
      });
    });

    describe("formatMemberClipboardStatus", () => {
      it("shows member name and role count", () => {
        let result = formatMemberClipboardStatus("TestUser", 5);

        expect(result).toContain("Clipboard");
        expect(result).toContain("@TestUser");
        expect(result).toContain("5 roles");
      });

      it("shows singular for one role", () => {
        let result = formatMemberClipboardStatus("SingleRole", 1);

        expect(result).toContain("1 roles");
      });
    });
  });
});
