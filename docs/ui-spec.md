# UI Interaction Specifications

## Overview

Interactive CLI using @inquirer/prompts with fuzzy search and multi-select capabilities.

## Selection Modes

### Single Select (Roles)

Used when selecting one item (e.g., choosing a role).

**Behavior:**

- Arrow keys (↑↓) navigate the list
- Typing filters items via fuzzy search
- Tab autocompletes search to highlighted item
- Enter selects highlighted item and confirms
- Esc cancels selection

**Display:**

```
? Select a role: (type to filter)
> @everyone
  Moderator
  Admin
  Bot Role
(Use arrow keys, type to filter)
```

### Multi Select (Permissions)

Used when selecting multiple items (e.g., choosing permissions to allow/deny).

**Behavior:**

- Arrow keys (↑↓) navigate the list
- Space toggles selection on highlighted item
- Typing filters items via fuzzy search
- Enter submits current selections
- Esc clears all selections (first press), cancels (second press)
- Ctrl+C clears selections (first press), exits process (second press)

**Display:**

```
? Select ALLOW permissions: (space to toggle, enter to submit)
  ◯ VIEW_CHANNEL
  ◉ SEND_MESSAGES
> ◉ READ_MESSAGE_HISTORY
  ◯ MANAGE_MESSAGES
(Space to toggle, Enter to submit)
```

## Main Menu

```
Discord Channel Permission Manager
===================================
Channel: #general (1234567890)
Type: Text Channel

1. View current permissions
2. Add/Edit permission overwrite
3. Remove permission overwrite
4. List guild roles
5. Change channel
6. Exit

Select operation [1-6]:
```

## Permission Display

When viewing current permissions, show role names with decoded permission names:

```
Current Permission Overwrites:
-----------------------------------
[Role] @everyone (ID: 761763975817068554)
  Allow: VIEW_CHANNEL, READ_MESSAGE_HISTORY
  Deny: SEND_MESSAGES

[Role] Moderator (ID: 761763975817068555)
  Allow: MANAGE_MESSAGES, SEND_MESSAGES
```

## Add/Edit Flow

1. Fuzzy select role (single select)
2. Multi-select ALLOW permissions
3. Multi-select DENY permissions
4. Show summary and confirm

**Summary Display:**

```
═══════════════════════════════════
Summary:
  Role: Moderator
  ID: 761763975817068555
  Allow: SEND_MESSAGES, MANAGE_MESSAGES
  Deny: (none)
═══════════════════════════════════

Apply these permissions? [y/N]:
```

## Remove Flow

1. Show current permission overwrites
2. Fuzzy select role to remove (single select)
3. Confirm removal

## Debug Output

When `--debug` flag is set, show additional information:

```
[DEBUG] GET /channels/1234567890
[DEBUG] Response: 200 OK (45ms)
[DEBUG] {
  "id": "1234567890",
  "name": "general",
  ...
}
```

## Color Scheme

- Cyan: Headers, section titles
- Green: Success messages, Allow permissions
- Red: Error messages, Deny permissions
- Yellow: Warnings, summaries
- Dim: Secondary info (IDs, hints)
- White/Bold: Emphasized text

## Error Display

```
Error: Failed to fetch channel
  Code: API_ERROR
  Message: Unknown Channel

  Context:
    Status: 404
    Endpoint: /channels/invalid123
```

In non-debug mode, only show:

```
Error: Unknown Channel
```

## Testing UI Features

When implementing UI changes, use `@inquirer/testing` to verify rendered output:

```typescript
let { getScreen } = await render(select, config);
expect(getScreen()).toContain("expected visible text");
```

**Key distinction**: Test `getScreen()` output (what user sees), not config properties (what you pass in). Config properties may not render as expected in all terminal contexts.
