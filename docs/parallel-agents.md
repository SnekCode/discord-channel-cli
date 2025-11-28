# Parallel Agent Execution

## Overview

Claude Code can execute multiple agents simultaneously to increase throughput. This document describes when and how to leverage parallel execution.

## How It Works

- Request parallel execution explicitly: "run these in parallel" or "search for X and Y simultaneously"
- Claude sends multiple Task tool calls in a single message
- Each agent executes independently and returns a summary
- Results return together, reducing wall-clock time

## When to Use Parallel Agents

**Good candidates:**
- Independent codebase searches (e.g., "find auth code AND find API endpoints")
- Exploring unrelated areas of the codebase
- Research tasks with no dependencies between queries

**Poor candidates:**
- Sequential tasks where step 2 depends on step 1's output
- Tasks requiring shared state or coordination
- Very small/quick operations (overhead not worth it)

## Context Tradeoffs

| Approach | Context Cost | Speed |
|----------|--------------|-------|
| Sequential exploration | High (raw output) | Slow |
| Single focused agent | Lower (summarized) | Medium |
| 2-3 parallel agents | Multiple summaries | Fast |

Agent summaries are condensed - often more context-efficient than direct tool calls that dump raw output.

## Example Prompts

- "Search for permission handling and UI rendering in parallel"
- "Run these 3 exploration tasks simultaneously"
- "Find all API calls AND all error handling patterns at the same time"
