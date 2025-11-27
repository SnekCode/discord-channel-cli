# Technical Stack

## Runtime

- **Runtime:** Node.js v20.x LTS
- **Language:** TypeScript 5.x (strict mode)
- **Module System:** ES Modules (`"type": "module"`)

## Dependencies

### Production

- **HTTP Client:** Native fetch (Node 18+)
- **Interactive UI:** @inquirer/prompts
- **Environment:** dotenv

### Development

- **Type Checking:** TypeScript (tsc)
- **Testing:** Jest with ts-jest
- **Types:** @types/node, @types/jest

## Architecture

- **Entry Point:** src/index.ts
- **API Layer:** src/api.ts (Discord REST API v10)
- **UI Layer:** src/ui.ts (@inquirer/prompts wrappers)
- **Business Logic:** src/permissions.ts (bitfield encoding/decoding)
- **Configuration:** src/config.ts (env vars, CLI args)
- **Types:** src/types.ts (shared type definitions)

## External Services

- **API:** Discord REST API v10 (https://discord.com/api/v10)
- **Authentication:** Discord Bot Token (via DISCORD_TOKEN env var)

## Code Repository

- **Location:** Local development
- **VCS:** Git

## Hosting

- **Application:** CLI tool (local execution)
- **Distribution:** npm package (future)
