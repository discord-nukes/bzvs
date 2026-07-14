const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('send')
    .setDescription('Send a message as the bot')
    .addStringOption((opt) =>
      opt
        .setName('message')
        .setDescription('The message to send. Type /n/ anywhere you want a line break.')
        .setRequired(true)
    )
    .addChannelOption((opt) =>
      opt
        .setName('channel')
        .setDescription('Channel to send to (defaults to this channel)')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction) {
    const rawMessage = interaction.options.getString('message');
    const channel = interaction.options.getChannel('channel') || interaction.channel;

    // Convert the literal "/n/" token into a real line break
    const formatted = rawMessage.split('/n/').join('\n');

    const botMember = interaction.guild.members.me;
    if (!channel.permissionsFor(botMember).has(PermissionFlagsBits.SendMessages)) {
      return interaction.reply({
        content: `I don't have permission to send messages in ${channel}.`,
        ephemeral: true,
      });
    }

    await channel.send(formatted);
    await interaction.reply({ content: `Sent to ${channel}.`, ephemeral: true });
  },
};
