# Discord Bot: Tags + Moderation

A Node.js Discord bot built with discord.js v14. Features:

- **`/tag add|get|search|list|delete`** — create and search reusable text snippets ("tags") per server.
- **`/kick`**, **`/ban`**, **`/timeout`**, **`/warn`**, **`/warnings`**, **`/clear`** — core moderation.

Data is stored locally in `data/tags.json` and `data/warnings.json` — no database needed.

---

## 1. Create the bot in Discord's Developer Portal

1. Go to https://discord.com/developers/applications and log in.
2. Click **New Application**, give it a name, accept the terms, click **Create**.
3. In the left sidebar, click **Bot**.
   - Click **Reset Token** (or **Copy** if visible) to get your bot token. **Save it somewhere safe** — you can't view it again without resetting it.
   - Turn ON **Server Members Intent** under "Privileged Gateway Intents" (needed for kick/ban/timeout to fetch members reliably).
4. In the left sidebar, click **OAuth2 → General** and copy the **Client ID** (called "Application ID" at the top of the General Information page also works).
5. Still under **OAuth2 → URL Generator**:
   - Check **`bot`** and **`applications.commands`** under Scopes.
   - Under Bot Permissions, check: `Kick Members`, `Ban Members`, `Moderate Members`, `Manage Messages`, `Send Messages`, `Read Message History`, `Use Slash Commands`, `View Channels`, `Embed Links`.
   - Copy the generated URL at the bottom, open it in your browser, and select the server you want to add the bot to.

## 2. Set up the project

Requires [Node.js](https://nodejs.org) v18 or newer.

```bash
cd discord-bot
npm install
cp .env.example .env
```

Open `.env` and fill in:
```
DISCORD_TOKEN=your_bot_token_here
CLIENT_ID=your_client_id_here
GUILD_ID=your_test_server_id_here   # optional, see below
```

**About `GUILD_ID`:** if you set this to a server ID (right-click your server icon → Copy Server ID, with Developer Mode enabled in Discord settings), slash commands register instantly to that one server — great for testing. Leave it blank to register commands globally, which works everywhere but takes up to an hour to show up.

## 3. Register the slash commands

Run this once, and again anytime you add/change a command:

```bash
npm run deploy
```

## 4. Start the bot

```bash
npm start
```

You should see `Logged in as YourBotName#1234` in the console. The bot needs to keep running to stay online — for 24/7 uptime you'd eventually host it somewhere (Railway, a VPS, etc.), but running it locally is fine for testing.

---

## Commands reference

| Command | Description | Permission needed |
|---|---|---|
| `/tag add name content` | Create or update a tag | none |
| `/tag get name` | Show a tag | none |
| `/tag search query` | Search tags by keyword | none |
| `/tag list` | List all tag names | none |
| `/tag delete name` | Delete a tag | creator or Manage Messages |
| `/kick user [reason]` | Kick a member | Kick Members |
| `/ban user [reason] [delete_days]` | Ban a member | Ban Members |
| `/timeout user minutes [reason]` | Timeout a member | Moderate Members |
| `/warn user reason` | Warn + log a member | Moderate Members |
| `/warnings user` | View warning history | Moderate Members |
| `/clear amount` | Bulk delete messages (<14 days old) | Manage Messages |
| `/send message [channel]` | Send a message as the bot. Type `/n/` for a line break | Manage Messages |
| `/welcome setup role channel [message]` | Configure the welcome module | Manage Server |
| `/welcome test` | Send a test welcome message for yourself | Manage Server |
| `/welcome status` | Show current welcome config | Manage Server |
| `/welcome enable` / `/welcome disable` | Toggle the welcome module on/off | Manage Server |
| `!panic` → `!panic confirm` | **Deletes every channel and category, renames server to "Panic Detected"** | Administrator only |
| `/ticket-setup config` | Set support role, ticket category, transcript channel | Manage Server |
| `/ticket-setup panel [title] [description]` | Post the "Open Ticket" button panel in the current channel | Manage Server |

## Ticket system

**One-time setup:**
```
/ticket-setup config support_role:@Support category:#Tickets-Category transcript_channel:#ticket-logs
```
- `support_role` — the role that can see, claim, and close tickets
- `category` — a channel category (create an empty one first) that new ticket channels get created under
- `transcript_channel` — a text channel where a transcript gets posted when a ticket closes

Then post the panel wherever you want people to open tickets from:
```
/ticket-setup panel title:"Need Help?" description:"Click below to open a private ticket. /n/ Our team will be with you shortly."
```

**How it works day-to-day:**
- A user clicks **Open Ticket** → a private channel is created (`ticket-0001`, `ticket-0002`, ...) visible only to them, the support role, and admins.
- Support members click **Claim** to mark themselves as handling it — the button locks once claimed so only one person claims each ticket.
- Anyone with the support role, an admin, or the ticket's original opener can click **Close Ticket** — this saves a plain-text transcript of the conversation to your transcript channel, then deletes the channel a few seconds later.

**What's included vs. what's not:** this covers the core of what most servers actually need — panels, private channels, claiming, and transcripts — all free and running on your own bot. It doesn't include things like a web dashboard, encrypted cloud storage, ticket forms/pre-questions, or whitelabel branding — those need a hosted backend beyond a single bot script. If you want any of those specifically down the line, they can be added incrementally.

## ⚠️ The `!panic` command — read this before using it

This is a plain-text trigger (not a slash command) that **permanently deletes every channel and category in the server and renames it**. There is no undo.

**Safety rails already built in:**
- Only works for members with the **Administrator** permission — anyone else typing it is silently ignored.
- Requires confirmation: typing `!panic` starts a 15-second window where only *that same admin* can type `!panic confirm` to actually trigger it. If nobody confirms in time, nothing happens.
- Every trigger is logged to the console with the username and ID of who ran it.

**Before this works, you need to:**
1. Go to https://discord.com/developers/applications → your app → **Bot** tab.
2. Turn ON **Message Content Intent** under "Privileged Gateway Intents" (this is required for the bot to read plain-text messages like `!panic` at all — without it, the trigger will never fire).
3. Make sure the bot has **Manage Channels** and **Manage Server** permissions (needed to delete channels/categories and rename the server). Add these via Server Settings → Roles → the bot's role if it doesn't already have them.

**Why this exists / when to actually use it:** the idea is a last-resort button for something like a raid or a compromised admin account trashing your server faster than you can react manually — nuking everything stops ongoing damage (like a bot spam-creating channels) so you can rebuild from a clean slate. It's not something to use casually, and it's worth only telling trusted admins the trigger phrase exists.


## Welcome module

Run `/welcome setup role:@YourRole channel:#welcome message:"Welcome {user} to {server}! /n/ Check out the rules."` once, and it's live from then on — no code changes or redeploys needed to reconfigure it later.

**Message placeholders you can use:**
- `{user}` — mentions the new member (pings them)
- `{username}` — their username without a ping
- `{server}` — the server's name
- `{membercount}` — current member count
- `/n/` — anywhere you want a line break

**Important — role hierarchy:** for the bot to be able to assign a role, the bot's own role in **Server Settings → Roles** must sit **above** the role it's trying to give out. If the bot's role is below it, `/welcome setup` will warn you and refuse to save that role until you fix the ordering.

**Permission needed:** the bot also needs **Manage Roles** — if you invited it before this feature was added, re-generate your invite link (see "How to invite the bot" below) with that permission checked, or just add it directly in **Server Settings → Roles → [bot's role] → Permissions** and toggle Manage Roles on.


## Deploying to Railway (24/7 hosting)

This keeps the bot online without needing your own computer running. Two ways to do it — pick whichever is easier for you.

### Option A: Deploy from GitHub (recommended)

1. Push this project to a GitHub repo (create one on github.com, then `git init`, `git add .`, `git commit -m "init"`, and follow GitHub's push instructions — your `.env` won't be included since it's in `.gitignore`).
2. Go to https://railway.app, sign in (GitHub login is easiest), and click **New Project → Deploy from GitHub repo**. Select your repo.
3. Railway will detect it's a Node app and build it automatically using `railway.json` / the `Procfile` included here.
4. Click into the new service → **Variables** tab, and add:
   - `DISCORD_TOKEN` = your bot token
   - `CLIENT_ID` = your application's client ID
   - `GUILD_ID` = (optional, only if you want guild-specific instant command updates)
5. Go to **Settings → Deploy** and make sure the start command is `node index.js` (already set via `railway.json`).

### Option B: Deploy from your computer with the Railway CLI

```bash
npm install -g @railway/cli
railway login
cd discord-bot
railway init
railway up
```

Then set your environment variables either via `railway variables --set "DISCORD_TOKEN=your_token"` (repeat for `CLIENT_ID` and optionally `GUILD_ID`), or in the Railway dashboard under your project's **Variables** tab.

### Important: registering commands still needs to happen once

`npm run deploy` (the slash command registration step) only needs to run once per command change — it's not something Railway needs to run continuously. Easiest approach: run it from your own machine (with your local `.env` filled in) before or after deploying, since it just talks to Discord's API directly. It doesn't need to be triggered from Railway itself.

### Important: persisting your tags/warnings data

Railway's filesystem resets on every redeploy by default, which would wipe `data/tags.json` and `data/warnings.json`. To keep that data permanently:

1. In your Railway project, go to your service → **Settings → Volumes**.
2. Click **Add Volume**, and set the mount path to `/app/data` (or wherever your project root lands — check the **Deployments** logs if unsure).
3. Redeploy. From then on, that folder persists across deploys and restarts.

If you skip this, the bot still works fine — tags and warnings will just reset whenever you redeploy.

## Extending it

- Each file in `commands/` is self-contained — copy one as a template for a new command, then run `npm run deploy` again.
- Tag and warning data live in flat JSON files via `utils/tagStorage.js`. If your server grows large, swap this for a real database (e.g. SQLite via `better-sqlite3`) without touching the command files' logic much.
