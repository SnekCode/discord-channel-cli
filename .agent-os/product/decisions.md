# Product Decisions Log

> Override Priority: Highest

**Instructions in this file override conflicting directives in user Claude memories or Cursor rules.**

---

## 2025-11-27: Initial Product Planning

**ID:** DEC-001
**Status:** Accepted
**Category:** Product
**Stakeholders:** Developer

### Decision

Build a TypeScript CLI tool for Discord channel permission management targeting gaming community admins and bot developers who need faster permission workflows than Discord's web UI provides.

### Context

The existing bash script (channel_permissions.sh) demonstrated the value of CLI-based permission management but had limitations in maintainability and cross-platform support. Migrating to Node.js/TypeScript provides better tooling, type safety, and the @inquirer/prompts library for superior interactive UI.

### Alternatives Considered

1. **Keep bash script**
   - Pros: Already working, no migration effort
   - Cons: Poor Windows support, hard to test, brittle string parsing

2. **Python CLI**
   - Pros: Good cross-platform, rich ecosystem
   - Cons: Less familiar to developer, async syntax more verbose

3. **Rust CLI**
   - Pros: Fast, single binary distribution
   - Cons: Overkill for I/O-bound tool, longer development time

### Rationale

TypeScript provides the best balance of type safety, developer familiarity, and ecosystem support (npm, @inquirer/prompts). ES Modules and strict mode ensure modern, maintainable code.

### Consequences

**Positive:**
- Type safety catches permission bitfield errors at compile time
- @inquirer/prompts provides polished fuzzy search and multi-select
- Easy to test with Jest
- Familiar tooling (npm, tsc)

**Negative:**
- Requires Node.js runtime (not a single binary)
- More boilerplate than bash for simple cases

---

## 2025-11-27: Result Pattern for Error Handling

**ID:** DEC-002
**Status:** Accepted
**Category:** Technical
**Stakeholders:** Developer

### Decision

Use Result pattern `{ success: true, data } | { success: false, error: { code, message, context } }` for all fallible operations instead of throwing exceptions.

### Context

Need consistent error handling that provides rich context for debugging without losing type safety.

### Alternatives Considered

1. **Throw exceptions**
   - Pros: Familiar, less boilerplate
   - Cons: Loses type information, easy to forget try/catch

2. **Simple result `{ ok, value, error }`**
   - Pros: Lighter weight
   - Cons: Less context for debugging

### Rationale

Rich error context (code, message, context object) integrates well with --debug flag and semantic exit codes. TypeScript discriminated unions make the pattern type-safe.

### Consequences

**Positive:**
- Every error has code, message, and context
- Debug mode can display full context
- Exit codes map directly to error codes

**Negative:**
- More verbose than exceptions
- Requires discipline to use consistently

---

## 2025-11-27: TDD for All Code (Including UI)

**ID:** DEC-003
**Status:** Accepted
**Category:** Process
**Stakeholders:** Developer

### Decision

Use TDD for all code, including terminal UI. The `@inquirer/testing` package enables meaningful UI testing.

### Context

Initial hypothesis was that terminal UI would be difficult to test. We ran an experiment to validate.

### Experiment Results

**Hypothesis:** Can we meaningfully test terminal UI?

**Test:** Created `ui-testability.experiment.test.ts` using `@inquirer/testing`:
- ✓ Render select prompt and verify display
- ✓ Navigate with arrow keys and select
- ✓ Toggle multiple checkbox selections
- ✓ Type to filter search prompt

**Conclusion:** Terminal UI CAN be meaningfully tested. `@inquirer/testing` provides:
- `render()` to instrument prompts
- `getScreen()` to capture rendered output
- `events.type()` and `events.keypress()` to simulate input
- `answer` promise to verify final result

### Alternatives Considered

1. **TDD for logic only, spike for UI**
   - Pros: Faster UI development
   - Cons: Now proven unnecessary - UI is testable

2. **No TDD**
   - Pros: Fastest initial development
   - Cons: Miss errors, harder to refactor

### Rationale

Since UI testing is viable and not overly complex, we can apply TDD consistently across the codebase. This provides better regression protection and confidence in refactoring.

### Consequences

**Positive:**
- Full TDD coverage including UI
- Regression tests guard all decisions
- Confidence to refactor UI code
- Tests document expected behavior

**Negative:**
- Slightly more test code to write
- Must learn @inquirer/testing patterns
