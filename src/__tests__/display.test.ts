/**
 * Display formatting tests
 *
 * Tests for formatting channel permissions for terminal output.
 */

import { formatPermissionOverwrites, formatRecentActivity, formatGuildHeader, formatClipboardStatus } from "../display.js";
import type { Channel, Role, PermissionOverwrite, Guild, BotUser } from "../api.js";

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
});
