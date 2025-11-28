# Product Roadmap

## Phase 1: Foundation

**Goal:** Working CLI with core permission viewing and editing
**Success Criteria:** Can view, add, edit, and remove permission overwrites on a channel

### Features

- [x] Project scaffolding (package.json, tsconfig, types) `XS`
- [x] Documentation (CLAUDE.md, ui-spec.md) `S`
- [x] Experiment: Terminal UI testability `S`
- [x] src/permissions.ts - Bitfield encoding/decoding `S`
- [x] src/api.ts - Discord API wrapper `M`
- [x] src/cli.ts - Environment and CLI arg parsing `S`
- [x] src/display.ts - Terminal output formatting `S`
- [x] View permissions feature (non-interactive) `S`
- [x] src/ui.ts - Inquirer prompts (fuzzy select, tristate) `M`
- [x] src/index.ts - Interactive shell and main menu `M`
- [x] Edit permissions with 3-state selector `M`
- [x] Escape key back navigation `S`
- [x] Recent activity display `S`

### Dependencies

- Node.js 20+
- Discord bot with appropriate permissions
- Valid bot token and guild ID

## Phase 2: Polish

**Goal:** Production-ready CLI with good error handling and debug support
**Success Criteria:** Handles all error cases gracefully, debug mode provides useful diagnostics

### Features

- [x] Comprehensive error handling with Result pattern `S`
- [x] Debug mode (--debug flag) with request/response logging `S`
- [x] Semantic exit codes `XS`
- [x] Input validation and user feedback `S`
- [x] Guild header display (name, member count, online count, bot info) `S`
- [x] Guild banner image display `S`
- [x] Member info display for permission overwrites `S`
- [ ] Permission inheritance display (show effective permissions) `M`

### Dependencies

- Phase 1 complete

## Phase 2.5: Copy/Paste Permissions

**Goal:** Copy permissions from one channel and paste to another
**Success Criteria:** Can copy all overwrites from source channel, paste to target channel

### Features (Parallel-Ready Chunks)

**Chunk A: Data Layer** (no deps)
- [x] A1: Add `ClipboardData` type to types.ts `XS`
- [x] A2: Add `applyPermissionOverwrites()` to api.ts (loops updateChannelPermissions) `XS`

**Chunk B: Menu Actions** (no deps)
- [x] B1: Extend `MenuAction` type with "copy" | "paste" `XS`
- [x] B2: Update `getMainMenuConfig()` with copy/paste options `XS`

**Chunk C: UI Enhancements** (no deps)
- [x] C1: Add `/` prefix detection to search `source` function for vim-style filtering `S`
- [x] C2: Add clipboard status line above menu `XS`

**Chunk D: Integration** (depends on A, B)
- [x] D1: Wire up copy action in index.ts switch (store to in-memory clipboard) `S`
- [x] D2: Wire up paste action with confirmation prompt `S`
- [x] D3: Add paste progress/result feedback `XS`

### Dependencies

- Phase 2 in progress

## Phase 3: Member Management

**Goal:** Add member management with top-level menu split (Members | Channels)
**Success Criteria:** Can view members, manage roles (with copy/paste), browse message history

See [feature-members.md](feature-members.md) for detailed spec.

### Features (Parallel-Ready Chunks)

**Chunk A: Types & API** (no deps)
- [x] A1: Add member types (GuildMember, MemberMessage, MemberClipboard) `XS`
- [x] A2: Add member API functions (fetch, search, role add/remove, messages) `S`

**Chunk B: Display** (no deps)
- [x] B1: Add member display formatters (header, roles, messages, pagination) `S`

**Chunk C: UI Prompts** (no deps)
- [x] C1: Add promptMemberSelect (search prompt) `S`
- [x] C2: Add member menu config and prompt `XS`
- [x] C3: Add promptRoleToggle (multi-select with diff) `S`
- [x] C4: Add promptMessageNavigation `XS`

**Chunk D: Top-Level Menu** (no deps)
- [x] D1: Add promptTopLevelMenu (Members | Channels | Exit) `S`
- [x] D2: Refactor runInteractive() routing `S`

**Chunk E: Integration** (depends on A, B, C, D)
- [x] E1: Wire up member selection flow `S`
- [x] E2: Wire up role management with clipboard copy/paste `M`
- [x] E3: Wire up message browser with pagination `M`

### Dependencies

- Phase 2.5 complete

## Phase 3.5: UX Polish

**Goal:** Improve UI/UX with better controls and test coverage
**Success Criteria:** Intuitive keyboard controls, robust test coverage, no API errors

### Features

- [x] Custom checkbox-filter prompt with inline type-to-filter `S`
- [x] DRY refactor: shared prompt-utils.ts for tristate and checkbox-filter `S`
- [x] Switch toggle key from space to left/right arrows (space now filters) `S`
- [x] Fix tristate arrow directions (right=allow, left=deny) `XS`
- [x] Fix message search 400 error (cap limit to Discord max 25) `XS`
- [x] Dynamic message list scaling to terminal height `XS`
- [x] Double Ctrl+C to exit application `S`
- [x] Improve test coverage (+87 tests, 167→260 total) `M`

### Dependencies

- Phase 3 complete

## Phase 4: Distribution

**Goal:** Installable package others can use
**Success Criteria:** Can install via npm and run with npx

### Features

- [x] npm package configuration `S`
- [x] CLI bin setup `XS`
- [x] README with usage examples `S`
- [x] GitHub repository setup `S`
- [x] npm publish workflow (manual) `S`

### Dependencies

- Phase 3 complete
- npm account (for publishing)

---

## Future Ideas

### Gateway Integration (Online Members)

The REST API doesn't provide member presence/online status. To show online members:

- Add Discord Gateway (WebSocket) connection
- Subscribe to `GUILD_PRESENCES` intent
- Maintain real-time presence cache
- Add "Online Members" option to member browse menu

This is a significant architectural addition (~L effort) that would enable:
- Show online/idle/dnd/offline status
- Real-time member status updates
- Activity status display

---

## Effort Scale

| Size | Duration |
|------|----------|
| XS | 1 day |
| S | 2-3 days |
| M | 1 week |
| L | 2 weeks |
| XL | 3+ weeks |
