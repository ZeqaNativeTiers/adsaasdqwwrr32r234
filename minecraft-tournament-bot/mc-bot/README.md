# Minecraft Bedrock Tournament Registration Bot

A Discord bot to manage Minecraft Bedrock Edition tournament registrations.

## Commands

- `/register <ign> <region>` — Register your Bedrock IGN + region. Shows your in-game skin.
- `/registration <on|off>` — (Admin only) Open or close registrations.
- `/registrations` — List everyone who is registered.

## Setup

1. Install dependencies:
   ```
   npm install
   ```

2. Create a bot at https://discord.com/developers/applications
   - Copy the **Bot Token** and **Application (Client) ID**
   - Enable the `applications.commands` and `bot` scopes when inviting
   - Recommended bot permissions: `Send Messages`, `Embed Links`, `Use Slash Commands`

3. Copy `.env.example` to `.env` and fill in your values:
   ```
   cp .env.example .env
   ```
   Optionally set `GUILD_ID` for instant command updates while testing (global commands can take up to an hour).

4. Register the slash commands:
   ```
   npm run deploy
   ```

5. Run the bot:
   ```
   npm start
   ```

Registrations are saved in `data.json` (created automatically).

## Notes

- Bedrock skins are fetched via the public GeyserMC API
  (`api.geysermc.org`). If a username can't be found, a default skin
  thumbnail is shown.
- Only members with the **Administrator** permission can use `/registration on|off`.
