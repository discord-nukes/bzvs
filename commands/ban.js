const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a member from the server')
    .addUserOption((opt) => opt.setName('user').setDescription('Member to ban').setRequired(true))
    .addStringOption((opt) => opt.setName('reason').setDescription('Reason for ban'))
    .addIntegerOption((opt) =>
      opt
        .setName('delete_days')
        .setDescription('Delete this many days of their recent messages (0-7)')
        .setMinValue(0)
        .setMaxValue(7)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction) {
    const target = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason') || 'No reason provided';
    const deleteDays = interaction.options.getInteger('delete_days') || 0;
    const member = await interaction.guild.members.fetch(target.id).catch(() => null);

    if (member && !member.bannable) {
      return interaction.reply({
        content: "I can't ban this user (check role hierarchy and my permissions).",
        ephemeral: true,
      });
    }

    await interaction.guild.bans.create(target.id, {
      reason,
      deleteMessageSeconds: deleteDays * 24 * 60 * 60,
    });
    await interaction.reply(`🔨 Banned **${target.tag}**. Reason: ${reason}`);
  },
};
