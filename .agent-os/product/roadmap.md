# Product Roadmap

## Phase 1: Foundation

**Goal:** Working CLI with core permission viewing and editing
**Success Criteria:** Can view, add, edit, and remove permission overwrites on a channel

### Features

- [x] Project scaffolding (package.json, tsconfig, types) `XS`
- [x] Documentation (CLAUDE.md, ui-spec.md) `S`
- [ ] Experiment: Terminal UI testability `S`
- [ ] src/config.ts - Environment and CLI arg parsing `S`
- [ ] src/permissions.ts - Bitfield encoding/decoding `S`
- [ ] src/api.ts - Discord API wrapper `M`
- [ ] src/ui.ts - Inquirer prompts (fuzzy select, multi-select) `M`
- [ ] src/index.ts - Main menu and flows `M`

### Dependencies

- Node.js 20+
- Discord bot with appropriate permissions
- Valid bot token and guild ID

## Phase 2: Polish

**Goal:** Production-ready CLI with good error handling and debug support
**Success Criteria:** Handles all error cases gracefully, debug mode provides useful diagnostics

### Features

- [ ] Comprehensive error handling with Result pattern `S`
- [ ] Debug mode (--debug flag) with request/response logging `S`
- [ ] Semantic exit codes `XS`
- [ ] Input validation and user feedback `S`
- [ ] Permission inheritance display (show effective permissions) `M`

### Dependencies

- Phase 1 complete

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
