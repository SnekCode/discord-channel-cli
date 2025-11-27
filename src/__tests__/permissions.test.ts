/**
 * Permission encoding/decoding tests
 *
 * Discord permissions are bitfields stored as strings (to handle bigint).
 * These tests validate our decoding logic against real Discord data.
 */

import { decodePermissions, PERMISSION_FLAGS } from "../permissions.js";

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
});
