const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const store = require('../utils/tagStorage');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Warn a member and log it')
    .addUserOption((opt) => opt.setName('user').setDescription('Member to warn').setRequired(true))
    .addStringOption((opt) => opt.setName('reason').setDescription('Reason for warning').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction) {
    const target = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason');
    const guildId = interaction.guild.id;

    const count = store.addWarning(guildId, target.id, reason, interaction.user.id);

    const embed = new EmbedBuilder()
      .setTitle('⚠️ Member Warned')
      .setColor(0xffcc00)
      .addFields(
        { name: 'User', value: `${target.tag}`, inline: true },
        { name: 'Total Warnings', value: `${count}`, inline: true },
        { name: 'Reason', value: reason }
      );

    await interaction.reply({ embeds: [embed] });

    // Try to DM the user, but don't fail the command if DMs are closed
    target.send(`You were warned in **${interaction.guild.name}**. Reason: ${reason}`).catch(() => {});
  },
};
