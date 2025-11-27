/**
 * Display formatting tests
 *
 * Tests for formatting channel permissions for terminal output.
 */

import { formatPermissionOverwrites } from "../display.js";
import type { Channel, Role, PermissionOverwrite } from "../api.js";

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
});
