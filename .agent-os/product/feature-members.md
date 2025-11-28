# Feature: Member Management Page

## Summary

Add member management to the CLI with a top-level menu split between Members and Channels.

## User Stories

1. As a moderator, I want to search and select a member to view their details
2. As a moderator, I want to add/remove roles from a member
3. As a moderator, I want to copy roles from one member and paste to another
4. As a moderator, I want to browse a member's message history (newest first, scroll to older)

## API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/guilds/{id}/members?limit=N&after=ID` | GET | List members (paginated, max 1000) |
| `/guilds/{id}/members/search?query=X` | GET | Search by username/nickname |
| `/guilds/{id}/members/{user.id}` | GET | Get single member |
| `/guilds/{id}/members/{user.id}/roles/{role.id}` | PUT | Add role to member |
| `/guilds/{id}/members/{user.id}/roles/{role.id}` | DELETE | Remove role from member |
| `/guilds/{id}/messages/search?author_id=X&limit=N&offset=N` | GET | Search member messages |

## Implementation Chunks

### Wave 1 (Parallel - No Dependencies)

**Chunk A: Types & API** `S`
- A1: Add types (GuildMember, MemberMessage, MemberClipboard, MemberMenuAction)
- A2: Add API functions (fetchGuildMembers, searchGuildMembers, fetchGuildMember, addMemberRole, removeMemberRole, searchMemberMessages)

**Chunk B: Display** `S`
- B1: formatMemberHeader, formatMemberRoles, formatMemberMessage, formatMessagePagination, formatMemberClipboardStatus

**Chunk C: UI Prompts** `S`
- C1: promptMemberSelect (search prompt)
- C2: getMemberMenuConfig, promptMemberMenu
- C3: promptRoleToggle (multi-select with diff)
- C4: promptMessageNavigation

**Chunk D: Top-Level Menu** `S`
- D1: promptTopLevelMenu (Members | Channels | Exit)
- D2: Refactor runInteractive() routing

### Wave 2 (Sequential - Depends on Wave 1)

**Chunk E: Integration** `M`
- E1: Member selection flow
- E2: Role management flow with clipboard
- E3: Message browser flow with pagination

### Wave 3 (Parallel - Testing)

- Tests for member API functions
- Tests for member UI prompts
- Tests for member display formatters

## UI Flow

```
Top Level Menu
  ├── Members
  │     ├── Search/Select Member
  │     └── Member Menu
  │           ├── View Details
  │           ├── Manage Roles (with copy/paste)
  │           ├── Browse Messages (paginated)
  │           ├── Change Member
  │           └── Back to Main
  └── Channels
        └── (existing flow)
```

## Permissions Required

- `MANAGE_ROLES` - To add/remove roles from members
- Bot role must be higher than target roles in hierarchy

## Notes

- Message search endpoint is undocumented but functional
- Member list requires `GUILD_MEMBERS` privileged intent (already enabled)
- Role clipboard is separate from channel permission clipboard
