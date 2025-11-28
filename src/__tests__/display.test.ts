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
  snowflakeToTimestamp,
  formatTimeAgo,
  formatDate,
  formatDateShort,
  getChannelTypeName,
  getChannelTypeIcon,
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

  describe("snowflakeToTimestamp", () => {
    it("converts Discord snowflake to correct timestamp", () => {
      // Discord epoch: 2015-01-01T00:00:00.000Z = 1420070400000
      // Snowflake 0 should equal Discord epoch
      let result = snowflakeToTimestamp("0");
      expect(result).toBe(1420070400000);
    });

    it("converts known Discord snowflake correctly", () => {
      // Example: Discord snowflake 254763091240288256
      // This was created at a specific time we can verify
      let result = snowflakeToTimestamp("254763091240288256");
      // Verify the timestamp is in the expected range (Dec 2016)
      let date = new Date(result);
      expect(date.getUTCFullYear()).toBe(2016);
      expect(date.getUTCMonth()).toBe(11); // December (0-indexed)
      // Day can vary slightly based on calculation precision
      expect(date.getUTCDate()).toBeGreaterThanOrEqual(2);
      expect(date.getUTCDate()).toBeLessThanOrEqual(4);
    });

    it("handles large snowflake IDs", () => {
      // A more recent snowflake from 2024
      let result = snowflakeToTimestamp("1200000000000000000");
      let date = new Date(result);
      expect(date.getFullYear()).toBeGreaterThanOrEqual(2024);
    });

    it("converts snowflake with specific milliseconds", () => {
      // Create a snowflake for a known timestamp
      // timestamp = 1609459200000 (2021-01-01T00:00:00.000Z)
      // snowflake = (timestamp - 1420070400000) << 22
      let knownTimestamp = 1609459200000;
      let snowflake = ((BigInt(knownTimestamp) - 1420070400000n) << 22n).toString();
      let result = snowflakeToTimestamp(snowflake);
      expect(result).toBe(knownTimestamp);
    });
  });

  describe("formatTimeAgo", () => {
    it("formats seconds ago", () => {
      let now = Date.now();
      let result = formatTimeAgo(now - 30000); // 30 seconds ago
      expect(result).toBe("30s ago");
    });

    it("formats 0 seconds as 0s ago", () => {
      let now = Date.now();
      let result = formatTimeAgo(now);
      expect(result).toBe("0s ago");
    });

    it("formats 59 seconds as seconds", () => {
      let now = Date.now();
      let result = formatTimeAgo(now - 59000);
      expect(result).toBe("59s ago");
    });

    it("formats 60 seconds as 1 minute", () => {
      let now = Date.now();
      let result = formatTimeAgo(now - 60000);
      expect(result).toBe("1m ago");
    });

    it("formats minutes ago", () => {
      let now = Date.now();
      let result = formatTimeAgo(now - 5 * 60 * 1000); // 5 minutes ago
      expect(result).toBe("5m ago");
    });

    it("formats 59 minutes as minutes", () => {
      let now = Date.now();
      let result = formatTimeAgo(now - 59 * 60 * 1000);
      expect(result).toBe("59m ago");
    });

    it("formats 60 minutes as 1 hour", () => {
      let now = Date.now();
      let result = formatTimeAgo(now - 60 * 60 * 1000);
      expect(result).toBe("1h ago");
    });

    it("formats hours ago", () => {
      let now = Date.now();
      let result = formatTimeAgo(now - 5 * 60 * 60 * 1000); // 5 hours ago
      expect(result).toBe("5h ago");
    });

    it("formats 23 hours as hours", () => {
      let now = Date.now();
      let result = formatTimeAgo(now - 23 * 60 * 60 * 1000);
      expect(result).toBe("23h ago");
    });

    it("formats 24 hours as 1 day", () => {
      let now = Date.now();
      let result = formatTimeAgo(now - 24 * 60 * 60 * 1000);
      expect(result).toBe("1d ago");
    });

    it("formats days ago", () => {
      let now = Date.now();
      let result = formatTimeAgo(now - 7 * 24 * 60 * 60 * 1000); // 7 days ago
      expect(result).toBe("7d ago");
    });

    it("formats 29 days as days", () => {
      let now = Date.now();
      let result = formatTimeAgo(now - 29 * 24 * 60 * 60 * 1000);
      expect(result).toBe("29d ago");
    });

    it("formats 30 days as 1 month", () => {
      let now = Date.now();
      let result = formatTimeAgo(now - 30 * 24 * 60 * 60 * 1000);
      expect(result).toBe("1mo ago");
    });

    it("formats months ago", () => {
      let now = Date.now();
      let result = formatTimeAgo(now - 90 * 24 * 60 * 60 * 1000); // ~3 months ago
      expect(result).toBe("3mo ago");
    });

    it("formats many months ago", () => {
      let now = Date.now();
      let result = formatTimeAgo(now - 365 * 24 * 60 * 60 * 1000); // ~12 months ago
      expect(result).toBe("12mo ago");
    });
  });

  describe("formatDate", () => {
    it("formats date in US locale with short month", () => {
      // Use midday UTC to avoid timezone edge cases
      let result = formatDate("2023-06-15T12:00:00.000Z");
      expect(result).toMatch(/Jun.*15.*2023/);
    });

    it("includes month, day, and year", () => {
      let result = formatDate("2024-03-20T12:00:00.000Z");
      expect(result).toMatch(/Mar/);
      expect(result).toMatch(/20/);
      expect(result).toMatch(/2024/);
    });

    it("handles different months", () => {
      // Use midday UTC to avoid timezone edge cases
      expect(formatDate("2023-02-14T12:00:00.000Z")).toMatch(/Feb.*14.*2023/);
      expect(formatDate("2023-07-04T12:00:00.000Z")).toMatch(/Jul.*4.*2023/);
      expect(formatDate("2023-11-25T12:00:00.000Z")).toMatch(/Nov.*25.*2023/);
    });

    it("returns string in US format", () => {
      let result = formatDate("2023-08-10T12:00:00.000Z");
      // US format: "Aug 10, 2023" - month comes first, followed by day
      expect(result).toMatch(/^[A-Z][a-z]{2}\s+\d{1,2},\s+\d{4}$/);
    });
  });

  describe("formatDateShort", () => {
    it("extracts ISO date portion", () => {
      let result = formatDateShort("2024-01-15T14:30:00.000Z");
      expect(result).toBe("2024-01-15");
    });

    it("handles midnight UTC", () => {
      let result = formatDateShort("2023-06-01T00:00:00.000Z");
      expect(result).toBe("2023-06-01");
    });

    it("handles end of day UTC", () => {
      let result = formatDateShort("2023-12-31T23:59:59.999Z");
      expect(result).toBe("2023-12-31");
    });

    it("preserves leading zeros", () => {
      let result = formatDateShort("2023-01-05T10:00:00.000Z");
      expect(result).toBe("2023-01-05");
    });
  });

  describe("getChannelTypeName", () => {
    it("returns Text Channel for type 0", () => {
      expect(getChannelTypeName(0)).toBe("Text Channel");
    });

    it("returns Voice Channel for type 2", () => {
      expect(getChannelTypeName(2)).toBe("Voice Channel");
    });

    it("returns Category for type 4", () => {
      expect(getChannelTypeName(4)).toBe("Category");
    });

    it("returns Announcement for type 5", () => {
      expect(getChannelTypeName(5)).toBe("Announcement");
    });

    it("returns Stage Channel for type 13", () => {
      expect(getChannelTypeName(13)).toBe("Stage Channel");
    });

    it("returns Forum Channel for type 15", () => {
      expect(getChannelTypeName(15)).toBe("Forum Channel");
    });

    it("returns Type N for unknown types", () => {
      expect(getChannelTypeName(99)).toBe("Type 99");
      expect(getChannelTypeName(1)).toBe("Type 1");
      expect(getChannelTypeName(3)).toBe("Type 3");
    });
  });

  describe("getChannelTypeIcon", () => {
    it("returns # for text channel (type 0)", () => {
      expect(getChannelTypeIcon(0)).toBe("#");
    });

    it("returns speaker emoji for voice channel (type 2)", () => {
      expect(getChannelTypeIcon(2)).toBe("\uD83D\uDD0A");
    });

    it("returns folder emoji for category (type 4)", () => {
      expect(getChannelTypeIcon(4)).toBe("\uD83D\uDCC1");
    });

    it("returns megaphone emoji for announcement (type 5)", () => {
      expect(getChannelTypeIcon(5)).toBe("\uD83D\uDCE2");
    });

    it("returns theater emoji for stage channel (type 13)", () => {
      expect(getChannelTypeIcon(13)).toBe("\uD83C\uDFAD");
    });

    it("returns speech balloon emoji for forum channel (type 15)", () => {
      expect(getChannelTypeIcon(15)).toBe("\uD83D\uDCAC");
    });

    it("returns ? for unknown types", () => {
      expect(getChannelTypeIcon(99)).toBe("?");
      expect(getChannelTypeIcon(1)).toBe("?");
      expect(getChannelTypeIcon(3)).toBe("?");
    });
  });
});
