/**
 * Permission encoding/decoding tests
 *
 * Discord permissions are bitfields stored as strings (to handle bigint).
 * These tests validate our decoding logic against real Discord data.
 */

import { decodePermissions, computeChannelPermissions, hasPermission, PERMISSION_FLAGS } from "../permissions.js";

describe("permissions", () => {
  describe("decodePermissions", () => {
    it("decodes VIEW_CHANNEL (1024)", () => {
      let result = decodePermissions("1024");
      expect(result).toContain("VIEW_CHANNEL");
      expect(result).toHaveLength(1);
    });

    it("decodes CONNECT (1048576)", () => {
      let result = decodePermissions("1048576");
      expect(result).toContain("CONNECT");
      expect(result).toHaveLength(1);
    });

    it("decodes multiple permissions (3146768)", () => {
      // 3146768 = VIEW_CHANNEL (1024) + CONNECT (1048576) + SPEAK (2097152) + some others
      let result = decodePermissions("3146768");
      expect(result).toContain("VIEW_CHANNEL");
      expect(result).toContain("CONNECT");
      expect(result).toContain("SPEAK");
    });

    it("decodes deny permission from real data (268435472)", () => {
      // From test guild: deny": "268435472"
      // 268435472 = MANAGE_ROLES (268435456) + MANAGE_CHANNELS (16)
      let result = decodePermissions("268435472");
      expect(result).toContain("MANAGE_ROLES");
      expect(result).toContain("MANAGE_CHANNELS");
    });

    it("returns empty array for 0", () => {
      let result = decodePermissions("0");
      expect(result).toEqual([]);
    });

    it("handles large permission values", () => {
      // ADMINISTRATOR = 8
      let result = decodePermissions("8");
      expect(result).toContain("ADMINISTRATOR");
    });
  });

  describe("PERMISSION_FLAGS", () => {
    it("has VIEW_CHANNEL defined", () => {
      expect(PERMISSION_FLAGS.VIEW_CHANNEL).toBe(1024n);
    });

    it("has ADMINISTRATOR defined", () => {
      expect(PERMISSION_FLAGS.ADMINISTRATOR).toBe(8n);
    });
  });

  describe("computeChannelPermissions", () => {
    let guildId = "guild123";
    let roles = [
      { id: "guild123", permissions: "1024" }, // @everyone: VIEW_CHANNEL
      { id: "role1", permissions: "2048" },    // SEND_MESSAGES
      { id: "role2", permissions: "8" },       // ADMINISTRATOR
    ];

    it("starts with @everyone permissions", () => {
      let perms = computeChannelPermissions(guildId, [], "user1", roles, []);
      expect(hasPermission(perms, "VIEW_CHANNEL")).toBe(true);
      expect(hasPermission(perms, "SEND_MESSAGES")).toBe(false);
    });

    it("combines role permissions", () => {
      let perms = computeChannelPermissions(guildId, ["role1"], "user1", roles, []);
      expect(hasPermission(perms, "VIEW_CHANNEL")).toBe(true);
      expect(hasPermission(perms, "SEND_MESSAGES")).toBe(true);
    });

    it("grants all permissions for administrator", () => {
      let perms = computeChannelPermissions(guildId, ["role2"], "user1", roles, []);
      expect(hasPermission(perms, "MANAGE_ROLES")).toBe(true);
      expect(hasPermission(perms, "ADMINISTRATOR")).toBe(true);
    });

    it("applies channel @everyone deny overwrite", () => {
      let overwrites = [
        { id: "guild123", type: 0 as const, allow: "0", deny: "1024" }, // deny VIEW_CHANNEL
      ];
      let perms = computeChannelPermissions(guildId, [], "user1", roles, overwrites);
      expect(hasPermission(perms, "VIEW_CHANNEL")).toBe(false);
    });

    it("applies channel @everyone allow overwrite", () => {
      let overwrites = [
        { id: "guild123", type: 0 as const, allow: "2048", deny: "0" }, // allow SEND_MESSAGES
      ];
      let perms = computeChannelPermissions(guildId, [], "user1", roles, overwrites);
      expect(hasPermission(perms, "SEND_MESSAGES")).toBe(true);
    });

    it("applies channel role overwrites", () => {
      let overwrites = [
        { id: "role1", type: 0 as const, allow: "0", deny: "2048" }, // deny SEND_MESSAGES for role1
      ];
      let perms = computeChannelPermissions(guildId, ["role1"], "user1", roles, overwrites);
      expect(hasPermission(perms, "SEND_MESSAGES")).toBe(false);
    });

    it("applies member overwrites last", () => {
      let overwrites = [
        { id: "guild123", type: 0 as const, allow: "0", deny: "1024" }, // deny VIEW_CHANNEL for everyone
        { id: "user1", type: 1 as const, allow: "1024", deny: "0" },    // allow VIEW_CHANNEL for user
      ];
      let perms = computeChannelPermissions(guildId, [], "user1", roles, overwrites);
      expect(hasPermission(perms, "VIEW_CHANNEL")).toBe(true);
    });
  });

  describe("hasPermission", () => {
    it("returns true when permission is set", () => {
      expect(hasPermission("1024", "VIEW_CHANNEL")).toBe(true);
    });

    it("returns false when permission is not set", () => {
      expect(hasPermission("0", "VIEW_CHANNEL")).toBe(false);
    });

    it("works with multiple permissions", () => {
      // 1024 + 2048 = 3072
      expect(hasPermission("3072", "VIEW_CHANNEL")).toBe(true);
      expect(hasPermission("3072", "SEND_MESSAGES")).toBe(true);
      expect(hasPermission("3072", "ADMINISTRATOR")).toBe(false);
    });
  });
});
