# Product Mission

## Pitch

Discord Channel CLI is a terminal-based permission management tool that helps Discord server administrators efficiently manage channel permissions through an interactive CLI, replacing tedious web UI navigation with fast, scriptable, and precise permission control.

## Users

### Primary Customers

- **Gaming Community Admins:** Server owners managing game-specific channels (ARK, Minecraft, etc.) with complex role hierarchies
- **Bot Developers:** Developers who need programmatic or scriptable permission management for Discord bots

### User Personas

**Server Admin** (25-40 years old)
- **Role:** Discord Server Owner/Administrator
- **Context:** Manages gaming community servers with multiple game-specific channels and role-based access
- **Pain Points:** Discord's web UI requires many clicks, hard to see permission inheritance, easy to make mistakes
- **Goals:** Quickly view and modify permissions, maintain consistent permission patterns across channels

**Bot Developer** (20-35 years old)
- **Role:** Software Developer
- **Context:** Building or maintaining Discord bots that require permission management
- **Pain Points:** Testing permission changes through web UI is slow, need to verify bot can see/modify channels
- **Goals:** Rapidly test permission configurations, debug access issues, automate permission setup

## The Problem

### Web UI Friction

Discord's permission interface requires navigating through multiple menus and clicks to view or modify a single channel's permissions. For servers with many channels, this becomes extremely time-consuming.

**Our Solution:** Single command to view decoded permissions, fuzzy search to quickly find roles, multi-select to batch permission changes.

### Permission Visibility

It's difficult to see at a glance what permissions are set on a channel and how they differ from server defaults. Permission bitfields are opaque numbers.

**Our Solution:** Human-readable permission names, clear allow/deny display, role names instead of IDs.

### Scripting and Automation

The web UI cannot be scripted or automated. Repetitive permission patterns must be manually recreated.

**Our Solution:** CLI interface that can be integrated into scripts, consistent exit codes for automation.

## Differentiators

### Terminal-Native Experience

Unlike Discord's web UI or web-based admin panels, we provide a keyboard-driven terminal experience with fuzzy search and vim-like efficiency. This results in 5-10x faster permission changes for experienced users.

### Decoded Permission Display

Unlike raw API tools that show permission bitfields as numbers, we decode permissions to readable names and show role names instead of IDs. This results in immediate understanding without cross-referencing documentation.

### Interactive + Scriptable

Unlike GUI-only tools, our CLI works both interactively (with prompts) and non-interactively (with flags). This results in flexibility for both exploration and automation.

## Key Features

### Core Features

- **View Permissions:** Display current channel permissions with decoded names and role lookups
- **Add/Edit Overwrites:** Fuzzy-select role, then multi-select allow/deny permissions
- **Remove Overwrites:** Clean removal of permission overwrites by role
- **Role Listing:** View all guild roles with IDs for reference

### Navigation Features

- **Channel Switching:** Change target channel without restarting
- **Fuzzy Search:** Type to filter roles and permissions instantly
- **Multi-Select:** Toggle multiple permissions with space, submit with enter

### Developer Features

- **Debug Mode:** `--debug` flag for API request/response logging
- **Semantic Exit Codes:** Different codes for config, API, and user errors
- **Result Pattern:** Consistent error handling with rich context
