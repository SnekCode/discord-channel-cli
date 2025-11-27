#!/bin/bash
#
# discord-curl.sh - Authenticated curl wrapper for Discord API
#
# Loads DISCORD_TOKEN from .env and passes all arguments to curl
# with the Authorization header pre-configured.
#
# Usage:
#   ./scripts/discord-curl.sh <endpoint> [curl options]
#
# Examples:
#   ./scripts/discord-curl.sh /users/@me
#   ./scripts/discord-curl.sh /channels/1442701987673149501
#   ./scripts/discord-curl.sh /guilds/761763975817068554/roles
#   ./scripts/discord-curl.sh /channels/123 -X PUT -d '{"name":"new-name"}'
#
# The endpoint should start with / and will be appended to:
#   https://discord.com/api/v10
#

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$PROJECT_ROOT/.env"

API_BASE="https://discord.com/api/v10"

show_usage() {
    echo "Usage: $0 <endpoint> [curl options]"
    echo ""
    echo "Authenticated curl wrapper for Discord API."
    echo "Loads DISCORD_TOKEN from .env automatically."
    echo ""
    echo "Examples:"
    echo "  $0 /users/@me"
    echo "  $0 /channels/1442701987673149501"
    echo "  $0 /guilds/761763975817068554/roles"
    echo "  $0 /channels/123 -X PUT -d '{\"name\":\"new-name\"}'"
    echo ""
    echo "Output is piped through jq for formatting."
    exit 1
}

if [ $# -lt 1 ]; then
    show_usage
fi

if [ ! -f "$ENV_FILE" ]; then
    echo "Error: .env file not found at $ENV_FILE"
    echo "Create it with: echo 'DISCORD_TOKEN=your_token' > .env"
    exit 2
fi

DISCORD_TOKEN=""
while IFS='=' read -r key value; do
    if [ "$key" = "DISCORD_TOKEN" ]; then
        DISCORD_TOKEN="$value"
        break
    fi
done < "$ENV_FILE"

if [ -z "$DISCORD_TOKEN" ]; then
    echo "Error: DISCORD_TOKEN not found in .env"
    exit 2
fi

ENDPOINT="$1"
shift

if [[ ! "$ENDPOINT" =~ ^/ ]]; then
    echo "Error: Endpoint must start with /"
    echo "Example: /channels/1234567890"
    exit 1
fi

curl -s "${API_BASE}${ENDPOINT}" \
    -H "Authorization: Bot $DISCORD_TOKEN" \
    -H "Content-Type: application/json" \
    "$@" | jq
