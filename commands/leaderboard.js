const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { loadData } = require('../utils/economyStorage');

module.exports = {
  data: new SlashCommandBuilder().setName('leaderboard').setDescription('View the richest users'),

  async execute(interaction, client) {
    const data = loadData();
    const sorted = Object.entries(data.users)
      .map(([id, u]) => ({ id, total: u.balance + u.bank }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);

    if (sorted.length === 0) {
      await interaction.reply('No data yet — start earning with `/work`!');
      return;
    }

    const lines = await Promise.all(
      sorted.map(async (entry, i) => {
        try {
          const u = await client.users.fetch(entry.id);
          return `**${i + 1}.** ${u.username} — ${entry.total} coins`;
        } catch {
          return `**${i + 1}.** Unknown User — ${entry.total} coins`;
        }
      })
    );

    const embed = new EmbedBuilder()
      .setTitle('🏆 Richest Users')
      .setDescription(lines.join('\n'))
      .setColor(0x00c9ff);

    await interaction.reply({ embeds: [embed] });
  },
};
