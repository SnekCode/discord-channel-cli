export const ERROR_CODES = {
  GENERAL_ERROR: "GENERAL_ERROR",
  CONFIG_ERROR: "CONFIG_ERROR",
  API_ERROR: "API_ERROR",
  USER_CANCELLED: "USER_CANCELLED",
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export type ErrorInfo = {
  code: ErrorCode;
  message: string;
  context: Record<string, unknown>;
};

export type Result<T> =
  | { success: true; data: T }
  | { success: false; error: ErrorInfo };

export const EXIT_CODES = {
  SUCCESS: 0,
  GENERAL_ERROR: 1,
  CONFIG_ERROR: 2,
  API_ERROR: 3,
  USER_CANCELLED: 4,
} as const;

export type ExitCode = (typeof EXIT_CODES)[keyof typeof EXIT_CODES];

export type Role = {
  id: string;
  name: string;
  color: number;
  position: number;
  permissions: string;
  managed?: boolean;
};

export type PermissionOverwrite = {
  id: string;
  type: 0 | 1;
  allow: string;
  deny: string;
};

export type Channel = {
  id: string;
  name: string;
  type: number;
  guild_id?: string;
  permission_overwrites?: PermissionOverwrite[];
};

export type ClipboardData = {
  overwrites: PermissionOverwrite[];
  sourceChannel: {
    id: string;
    name: string;
  };
  timestamp: number;
};

export type TopLevelAction = "members" | "channels" | "exit";

export type GuildMember = {
  user: {
    id: string;
    username: string;
    globalName: string | null;
    avatar: string | null;
  };
  nick: string | null;
  avatar: string | null;
  roles: string[];
  joinedAt: string;
  premiumSince: string | null;
  pending: boolean;
  communicationDisabledUntil: string | null;
};

export type MemberMenuAction = "view" | "roles" | "messages" | "copy" | "paste" | "change" | "exit";

export type MessageBrowseAction = "older" | "newer" | "search" | "back";

export type MemberMessage = {
  id: string;
  content: string;
  timestamp: string;
  channelId: string;
  author: {
    id: string;
    username: string;
    globalName: string | null;
  };
};

export type MemberClipboard = {
  roles: string[];
  sourceMember: {
    id: string;
    name: string;
  };
  timestamp: number;
};
