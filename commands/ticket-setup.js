const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
} = require('discord.js');
const store = require('../utils/ticketStorage');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ticket-setup')
    .setDescription('Configure and deploy the ticket system')
    .addSubcommand((sub) =>
      sub
        .setName('config')
        .setDescription('Set the support role, ticket category, and transcript log channel')
        .addRoleOption((opt) =>
          opt.setName('support_role').setDescription('Role that can see and claim tickets').setRequired(true)
        )
        .addChannelOption((opt) =>
          opt
            .setName('category')
            .setDescription('Category new ticket channels will be created under')
            .addChannelTypes(ChannelType.GuildCategory)
            .setRequired(true)
        )
        .addChannelOption((opt) =>
          opt
            .setName('transcript_channel')
            .setDescription('Channel where closed-ticket transcripts get posted')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('panel')
        .setDescription('Post the "Open Ticket" button panel in this channel')
        .addStringOption((opt) => opt.setName('title').setDescription('Panel title'))
        .addStringOption((opt) =>
          opt.setName('description').setDescription('Panel description. Use /n/ for line breaks.')
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    if (sub === 'config') {
      const role = interaction.options.getRole('support_role');
      const category = interaction.options.getChannel('category');
      const transcriptChannel = interaction.options.getChannel('transcript_channel');

      store.setConfig(guildId, {
        supportRoleId: role.id,
        categoryId: category.id,
        transcriptChannelId: transcriptChannel.id,
      });

      const embed = new EmbedBuilder()
        .setTitle('✅ Ticket system configured')
        .setColor(0x57f287)
        .addFields(
          { name: 'Support role', value: `${role}`, inline: true },
          { name: 'Ticket category', value: `${category}`, inline: true },
          { name: 'Transcript channel', value: `${transcriptChannel}`, inline: true }
        );
      await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === 'panel') {
      const config = store.getConfig(guildId);
      if (!config || !config.supportRoleId || !config.categoryId || !config.transcriptChannelId) {
        return interaction.reply({
          content: 'Run `/ticket-setup config` first before posting a panel.',
          ephemeral: true,
        });
      }

      const title = interaction.options.getString('title') || '🎫 Need help?';
      const rawDescription =
        interaction.options.getString('description') ||
        "Click the button below to open a private support ticket. Our team will be with you shortly.";
      const description = rawDescription.split('/n/').join('\n');

      const embed = new EmbedBuilder().setTitle(title).setDescription(description).setColor(0x5865f2);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('ticket_open').setLabel('Open Ticket').setStyle(ButtonStyle.Primary).setEmoji('🎫')
      );

      await interaction.channel.send({ embeds: [embed], components: [row] });
      await interaction.reply({ content: 'Panel posted.', ephemeral: true });
    }
  },
};
