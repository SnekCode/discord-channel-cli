# Guild Header Feature Research

## Goal
Display guild info header at startup showing guild name, member counts, and bot info.

## API Endpoints

### Guild with Counts
```bash
GET /guilds/{guild_id}?with_counts=true
```

Response (relevant fields):
```json
{
  "name": "The Snake Hole",
  "approximate_member_count": 16,
  "approximate_presence_count": 6,
  "icon": "d8c21053d22ee40556788c2b76256664"
}
```

### Bot User Info
```bash
GET /users/@me
```

Response (relevant fields):
```json
{
  "username": "Poke Game Server",
  "discriminator": "2441",
  "id": "1426083370185789594"
}
```

## Implementation Plan

1. **api.ts** - Add `fetchGuild` function
   - Call `/guilds/{guild_id}?with_counts=true`
   - Return `Guild` type with name, memberCount, onlineCount

2. **api.ts** - Update `fetchBotMember` or add `fetchBotUser`
   - Already fetching `/users/@me` for bot ID
   - Add `username` to return type

3. **display.ts** - Add `formatGuildHeader` function
   - Format: guild name, member count, online count, bot name
   - Example output:
   ```
   ┌─────────────────────────────────────────────┐
   │ The Snake Hole                              │
   │ 16 members (6 online) • Bot: Poke Game Server│
   └─────────────────────────────────────────────┘
   ```
   - Or simpler without box:
   ```
   The Snake Hole
   16 members (6 online) • Bot: Poke Game Server
   ```

4. **index.ts** - Show header at startup
   - Fetch guild info during loading phase
   - Display once before entering main loop

## Types Needed

```typescript
type Guild = {
  id: string;
  name: string;
  memberCount: number;
  onlineCount: number;
};

// Update BotMember or create BotUser
type BotUser = {
  id: string;
  username: string;
};
```

## TDD Approach

1. Write test for `formatGuildHeader` in display.test.ts
2. Implement `formatGuildHeader` in display.ts
3. Add `fetchGuild` to api.ts
4. Wire up in index.ts
