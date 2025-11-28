# Discord Channel Permission CLI

## Project Overview

Node.js CLI tool for Discord channel permission management using @inquirer/prompts for interactive UI.

See [docs/ui-spec.md](docs/ui-spec.md) for UI interaction specifications.

## Agent OS

Product documentation lives in `.agent-os/product/`:

- [mission.md](.agent-os/product/mission.md) - Product vision, users, problems, features
- [mission-lite.md](.agent-os/product/mission-lite.md) - Condensed mission for AI context
- [tech-stack.md](.agent-os/product/tech-stack.md) - Technical architecture
- [roadmap.md](.agent-os/product/roadmap.md) - Development phases and progress
- [decisions.md](.agent-os/product/decisions.md) - Decision log (highest override priority)

## Project Structure

```
src/
  api.ts          # Discord API calls
  ui.ts           # Inquirer prompts and display
  permissions.ts  # Permission encoding/decoding
  config.ts       # Environment and CLI config
  types.ts        # Shared type definitions
  index.ts        # Entry point and main menu
docs/
  ui-spec.md      # UI interaction specifications
```

## Technical Stack

- Node.js v20.x LTS (specified in engines field)
- TypeScript with strict mode
- ES Modules (`"type": "module"`)
- Native fetch for HTTP
- @inquirer/prompts for interactive UI
- dotenv for environment variables

## Coding Standards

### TypeScript

- Strict mode enabled (`"strict": true`)
- Shared types centralized in `src/types.ts`
- Local types defined inline where used
- `tsc` must pass before any commit is ready

### Style

- Arrow functions preferred
- async/await for all async operations
- camelCase for variables, functions, files
- SCREAMING_SNAKE_CASE for true constants
- `let` for variables, `const` only for true constants
- Minimal comments - code should be self-documenting

### Result Object Pattern

All functions that can fail return a Result type:

```typescript
type Result<T> =
  | { success: true; data: T }
  | { success: false; error: ErrorInfo };

type ErrorInfo = {
  code: ErrorCode;
  message: string;
  context: Record<string, unknown>;
};
```

Error codes include: `CONFIG_ERROR`, `API_ERROR`, `USER_CANCELLED`, etc.

### Exit Codes

- 0: Success
- 1: General error
- 2: Config error (missing env vars, invalid config)
- 3: API error (Discord API failures)
- 4: User cancelled

### Debug Mode

Enable with `--debug` CLI flag. When enabled:

- Log all API requests/responses
- Show full error context
- Display timing information

## Dependencies Philosophy

Pragmatic - use well-maintained packages that save significant time. Avoid unnecessary dependencies.

## Workflow

### Commits

Flow: Code → Typecheck → Tests + Coverage → Review (with coverage check) → Commit

- Small, incremental commits after each feature
- Human reviews changes before commit is made
- `tsc` must pass before commit is ready
- `npm run test` must pass before commit is ready
- Never push automatically

**Coverage tracking:**

Pre-commit hook runs tests with coverage and displays comparison to previous commit:
- Tracks both line coverage and function coverage independently
- Green = maintained or improved, Red = dropped (per metric)
- Informational only, does not block commit

Post-commit hook records coverage keyed by commit hash in `coverage-history.json`.

Review all changes: `git diff`

Review summary template:

```
| File | Changes | Notes |
|------|---------|-------|
| src/foo.ts | New | Brief description |
| src/bar.ts | +XX lines | What changed |

Code quality:
- Key patterns used
- Testing coverage
```

### When Uncertain (HTV)

**HTV = Hypothesis → Test → Validate**

1. Form a hypothesis
2. Write an empirical test
3. Learn from results and proceed

Use HTV before TDD when modeling external dependencies (APIs, libraries). Spike with real data first, then write tests based on validated assumptions.

### Testing Philosophy

Tests emerge from the "When Uncertain" workflow. Empirical tests written to validate hypotheses become regression tests that guard those decisions.

**Approach: TDD for all code (including UI)**

Terminal UI is testable using `@inquirer/testing` (validated via experiment - see DEC-003).

- TDD for pure functions (permissions, formatting, API parsing)
- TDD for UI components using `@inquirer/testing`
- Every test should trace back to a decision or uncertainty it validated

**UI Testing with @inquirer/testing:**

```typescript
import { render } from "@inquirer/testing";
import { select } from "@inquirer/prompts";

let { answer, events, getScreen } = await render(select, { ... });
events.keypress("down");
expect(getScreen()).toContain("expected text");
events.keypress("enter");
await expect(answer).resolves.toEqual("expected value");
```

**Focus areas:**

- Permission encoding/decoding (bitfield math is error-prone)
- API response parsing (external data can't be trusted)
- UI interactions (selection, filtering, multi-select)

No arbitrary coverage targets, but new code should not lower overall coverage.

### Refactoring

Refactor when clearly beneficial, driven by DRY and SOLID principles. Mention what changed.

### Mistakes

Explain in detail what went wrong and why, then pass to Feedback agent for analysis and action.

### Parallel Agents

For complex exploration or multi-part research tasks, request parallel agent execution to increase throughput.

See [docs/parallel-agents.md](docs/parallel-agents.md) for patterns and tradeoffs.

## Discord API Config

Environment variables via `.env` file (gitignored):

- `DISCORD_TOKEN` - Bot token
- `DISCORD_GUILD_ID` - Target guild ID

API base: `https://discord.com/api/v10`

### discord-curl.sh

Authenticated curl wrapper for HTV spikes against Discord API:

```bash
./scripts/discord-curl.sh /channels/1442701987673149501
./scripts/discord-curl.sh /guilds/761763975817068554/roles
./scripts/discord-curl.sh /users/@me
```

Loads token from `.env` automatically, pipes output through `jq`. Run without args for usage.

Record fixtures for tests:

```bash
./scripts/discord-curl.sh /channels/123 > src/__tests__/fixtures/channel.json
```

## Guilds

- `254763091240288256` (The Snake Hole) - Development/testing sandbox
- `761763975817068554` (The Poké Lounge) - Production, do not test here

## Known Test Channels (Poké Lounge)

- 1426097656161108010 (ARK Player Count)
- 1425998386921996420 (ARK Admin Control)
- 1442701987673149501 (MC Player Count)
- 1442701141921234974 (MC Admin Control)
