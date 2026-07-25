/**
 * INDEX.JS — Bot entry point
 * ---------------------------
 * Expects this folder structure:
 *   commands/   -> each file exports { data, execute }
 *   data/       -> JSON storage (economy.json, lastfm_links.json, etc.)
 *   utils/      -> shared helper functions
 *   .env        -> DISCORD_TOKEN, CLIENT_ID, LASTFM_API_KEY
 *
 * Each command file in commands/ should look like:
 *
 *   const { SlashCommandBuilder } = require('discord.js');
 *   module.exports = {
 *     data: new SlashCommandBuilder().setName('ping').setDescription('Replies pong'),
 *     async execute(interaction) {
 *       await interaction.reply('Pong!');
 *     },
 *   };
 *
 * Run: node index.js
 * (Run deploy-commands.js separately whenever you add/change a command)
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
} = require('discord.js');

const TOKEN = process.env.DISCORD_TOKEN;

if (!TOKEN) {
  console.error('❌ Missing DISCORD_TOKEN in .env');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
});

// ---------------------------------------------------------------------------
// LOAD COMMANDS
// ---------------------------------------------------------------------------
client.commands = new Collection();

const commandsPath = path.join(__dirname, 'commands');
if (fs.existsSync(commandsPath)) {
  const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith('.js'));

  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);

    if ('data' in command && 'execute' in command) {
      client.commands.set(command.data.name, command);
      console.log(`✅ Loaded command: /${command.data.name}`);
    } else {
      console.warn(`⚠️  Skipped ${file} — missing "data" or "execute" export.`);
    }
  }
} else {
  console.warn('⚠️  No commands/ folder found — no slash commands loaded.');
}

// ---------------------------------------------------------------------------
// TAG-TRIGGERED JOKE REPLY
// ---------------------------------------------------------------------------
const jokes = [
  "You tagged me? Bold move. I only respond to people who can handle the truth. 😏",
  "🤖 beep boop... loading a fresh meme just for you...",
  "Why did the developer go broke? Because they used up all their cache. 💸",
  "I'd tell you a joke about UDP, but you might not get it. 📡",
  "You rang? I was busy pretending to have a life. 🤳",
  "I'm not saying I'm the best bot in this server... but nobody else got tagged. 👀",
  "Error 404: your rizz not found. 💀",
  "I run on caffeine and bad decisions, just like you. ☕",
];

client.on('messageCreate', (message) => {
  if (message.author.bot) return;
  if (message.mentions.has(client.user)) {
    const random = jokes[Math.floor(Math.random() * jokes.length)];
    message.reply(random);
  }
});

// ---------------------------------------------------------------------------
// SLASH COMMAND HANDLING
// ---------------------------------------------------------------------------
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) {
    console.warn(`⚠️  No command matching /${interaction.commandName} was found.`);
    return;
  }

  try {
    await command.execute(interaction, client);
  } catch (err) {
    console.error(`❌ Error executing /${interaction.commandName}:`, err);
    const errorPayload = { content: '❌ There was an error running that command.', ephemeral: true };

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(errorPayload);
    } else {
      await interaction.reply(errorPayload);
    }
  }
});

// ---------------------------------------------------------------------------
// READY + LOGIN
// ---------------------------------------------------------------------------
client.once('ready', () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
  console.log(`📦 ${client.commands.size} command(s) loaded.`);
});

client.login(TOKEN);
