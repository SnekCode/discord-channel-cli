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
- [ ] C2: Add clipboard status indicator to menu message `XS`

**Chunk D: Integration** (depends on A, B)
- [x] D1: Wire up copy action in index.ts switch (store to in-memory clipboard) `S`
- [x] D2: Wire up paste action with confirmation prompt `S`
- [x] D3: Add paste progress/result feedback `XS`

### Dependencies

- Phase 2 in progress

## Phase 3: Distribution

**Goal:** Installable package others can use
**Success Criteria:** Can install via npm and run with npx

### Features

- [ ] npm package configuration `S`
- [ ] CLI bin setup `XS`
- [ ] README with usage examples `S`
- [ ] GitHub repository setup `S`
- [ ] npm publish workflow `S`

### Dependencies

- Phase 2 complete
- npm account

---

## Effort Scale

| Size | Duration |
|------|----------|
| XS | 1 day |
| S | 2-3 days |
| M | 1 week |
| L | 2 weeks |
| XL | 3+ weeks |
