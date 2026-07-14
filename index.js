require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client, Collection, GatewayIntentBits, PermissionFlagsBits } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
  ],
});

client.commands = new Collection();

const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith('.js'));

for (const file of commandFiles) {
  const command = require(path.join(commandsPath, file));
  if ('data' in command && 'execute' in command) {
    client.commands.set(command.data.name, command);
  } else {
    console.warn(`Command file ${file} is missing "data" or "execute".`);
  }
}

client.once('ready', () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.on('guildMemberAdd', async (member) => {
  try {
    const { getWelcomeConfig } = require('./utils/configStorage');
    const { buildWelcomeText } = require('./commands/welcome');

    const config = getWelcomeConfig(member.guild.id);
    if (!config || !config.enabled) return;

    // Assign the configured role, if possible
    if (config.roleId) {
      const role = await member.guild.roles.fetch(config.roleId).catch(() => null);
      const botMember = member.guild.members.me;
      if (role && botMember.permissions.has(PermissionFlagsBits.ManageRoles) && role.position < botMember.roles.highest.position) {
        await member.roles.add(role).catch((err) => console.error('Failed to add welcome role:', err));
      } else if (role) {
        console.warn(`Skipped assigning role "${role.name}" in ${member.guild.name}: role hierarchy or permission issue.`);
      }
    }

    // Post the welcome message
    if (config.channelId) {
      const channel = await member.guild.channels.fetch(config.channelId).catch(() => null);
      if (channel) {
        const text = buildWelcomeText(config.message, member);
        await channel.send(text).catch((err) => console.error('Failed to send welcome message:', err));
      }
    }
  } catch (err) {
    console.error('Error in guildMemberAdd handler:', err);
  }
});

client.on('messageCreate', async (message) => {
  try {
    const { handlePanicMessage } = require('./utils/panicHandler');
    await handlePanicMessage(message);
  } catch (err) {
    console.error('Error in messageCreate handler:', err);
  }
});

client.on('interactionCreate', async (interaction) => {
  if (interaction.isButton() && interaction.customId.startsWith('ticket_')) {
    try {
      const { handleTicketButton } = require('./utils/ticketHandler');
      await handleTicketButton(interaction);
    } catch (err) {
      console.error('Error handling ticket button:', err);
      const errorMessage = { content: 'Something went wrong with that ticket action.', ephemeral: true };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(errorMessage).catch(() => {});
      } else {
        await interaction.reply(errorMessage).catch(() => {});
      }
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (err) {
    console.error(`Error executing /${interaction.commandName}:`, err);
    const errorMessage = { content: 'Something went wrong running that command.', ephemeral: true };
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(errorMessage);
    } else {
      await interaction.reply(errorMessage);
    }
  }
});

client.login(process.env.DISCORD_TOKEN);
