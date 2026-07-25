const { SlashCommandBuilder } = require('discord.js');
const { loadData, saveData, getUser } = require('../utils/economyStorage');

module.exports = {
  data: new SlashCommandBuilder().setName('work').setDescription('Work a job to earn coins (1hr cooldown)'),

  async execute(interaction) {
    const data = loadData();
    const user = getUser(data, interaction.user.id);
    const now = Date.now();
    const cooldown = 60 * 60 * 1000; // 1 hour

    if (now - user.lastWork < cooldown) {
      const remaining = Math.ceil((cooldown - (now - user.lastWork)) / 60000);
      await interaction.reply({ content: `⏳ You're tired. Rest for ${remaining} more minute(s).`, ephemeral: true });
      return;
    }

    const earnings = Math.floor(Math.random() * 150) + 50; // 50-200
    user.balance += earnings;
    user.lastWork = now;
    saveData(data);

    await interaction.reply(`💼 You worked a shift and earned **${earnings} coins**!`);
  },
};
