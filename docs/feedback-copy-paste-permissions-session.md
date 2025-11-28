# Session Feedback: Copy/Paste Permissions Implementation

## Session Summary

Implemented copy/paste permissions feature for Discord channel permission CLI. Session involved parallel agent exploration, TDD enforcement after initial violation, and troubleshooting a UI visibility issue with clipboard status indicators.

## Missteps Identified

### Misstep 1: Parallel Agents Did Not Follow TDD By Default

- **What happened**: Three parallel agents explored different aspects of the feature (UI prompts, permission data flow, menu patterns) and produced implementation code without writing tests first.
- **Incorrect assumption**: Claude assumed that exploratory/research tasks from parallel agents could skip TDD, treating them as "spikes" rather than production code.
- **What should have happened**: Parallel agents should have produced test-first implementations or explicit HTV spikes clearly marked as throwaway code.
- **Evidence available**: CLAUDE.md clearly states "TDD for all code (including UI)" under DEC-003. The parallel agents doc does not mention testing workflow, creating ambiguity about whether parallel exploration follows the same rules.

### Misstep 2: Menu Message Property Assumed Visible

- **What happened**: First attempt at clipboard status indicator modified the `message` property of the select prompt config (e.g., `"What would you like to do? (clipboard: ready)"`). The test passed (checking `config.message` contained "clipboard"), but the indicator was not visible in the actual terminal UI.
- **Incorrect assumption**: Claude assumed modifying @inquirer/prompts' `message` property would display the status indicator in all rendering contexts. Did not verify actual terminal output.
- **What should have happened**: Should have used `@inquirer/testing`'s `getScreen()` to verify the indicator appeared in rendered output, not just the config object. Alternatively, should have run the app manually before committing.
- **Evidence available**: The testing philosophy explicitly mentions using `getScreen()` to capture rendered output. The test only checked `config.message` (the input), not the actual screen output (the result).

## Root Cause Analysis

### Misstep 1 Root Cause
The `parallel-agents.md` doc focuses on WHEN to use parallel agents but says nothing about HOW parallel agents should approach code production. This created a mental model where parallel = exploratory = TDD-optional.

### Misstep 2 Root Cause  
The test was technically correct but tested the wrong thing. Testing the config object properties rather than the rendered output meant the test passed while the feature was broken. This is a violation of the principle "test behavior, not implementation."

## Proposed Documentation Changes

### Change 1: Add TDD requirement to parallel-agents.md

- **Current state**: `docs/parallel-agents.md` has "Good candidates" and "Poor candidates" but no mention of testing workflow.
- **Proposed addition**: Add section after "When to Use Parallel Agents":
```markdown
## Workflow Requirements

Parallel agents follow the same workflow as sequential work:

- **TDD applies**: Write tests first, verify they fail, then implement
- **HTV spikes must be explicit**: If producing throwaway exploration code, clearly mark outputs as "spike - not for commit" and delete before implementation
- **Summaries must include test status**: Agent summaries should note whether tests were written and passing
```
- **Rationale**: Makes explicit that parallelism is about speed, not workflow shortcuts. Prevents future misinterpretation that parallel = exploratory = TDD-optional.

### Change 2: Add UI testing guidance to ui-spec.md

- **Current state**: `docs/ui-spec.md` describes UI behavior but has no guidance on testing UI features.
- **Proposed addition**: Add section at end:
```markdown
## Testing UI Features

When implementing UI changes, use `@inquirer/testing` to verify rendered output:

```typescript
let { getScreen } = await render(select, config);
expect(getScreen()).toContain("expected visible text");
```

**Key distinction**: Test `getScreen()` output (what user sees), not config properties (what you pass in). Config properties may not render as expected in all contexts.
```
- **Rationale**: Directly addresses the misstep. Provides a concrete "do this" pattern with the critical distinction highlighted.

### Change 3: (Optional) Add to decisions.md

- **Current state**: DEC-003 documents that TDD applies to UI but doesn't mention the getScreen() vs config distinction.
- **Proposed addition**: Could add a lesson learned, but the ui-spec.md change is more actionable and in the right location.
- **Rationale**: Keeping changes minimal. The ui-spec.md change is sufficient.

## Verification Checklist

- [x] Each change addresses a specific, identified misstep
- [x] Changes are minimal (no scope creep)
- [x] Changes are within Claude's control
- [x] Changes don't duplicate existing guidance (checked CLAUDE.md, ui-spec.md, parallel-agents.md)

## Recommended Actions

1. **Apply Change 1** to `docs/parallel-agents.md` - prevents TDD bypass in parallel workflows
2. **Apply Change 2** to `docs/ui-spec.md` - prevents testing config vs rendered output confusion
3. **Skip Change 3** - ui-spec.md change is sufficient

## Questions for Review

Before applying changes, please confirm:
1. Is the parallel-agents.md addition too verbose? Could trim to just the bullet points.
2. Should the ui-spec.md testing section reference the existing `@inquirer/testing` example in CLAUDE.md, or is standalone better?
