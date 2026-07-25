const { SlashCommandBuilder } = require('discord.js');
const { loadData, saveData, getUser } = require('../utils/economyStorage');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rob')
    .setDescription('Attempt to rob another user (risky!)')
    .addUserOption((opt) => opt.setName('target').setDescription('Who to rob').setRequired(true)),

  async execute(interaction) {
    const target = interaction.options.getUser('target');
    if (target.id === interaction.user.id) {
      await interaction.reply({ content: "🚫 You can't rob yourself.", ephemeral: true });
      return;
    }
    if (target.bot) {
      await interaction.reply({ content: "🚫 You can't rob a bot.", ephemeral: true });
      return;
    }

    const data = loadData();
    const robber = getUser(data, interaction.user.id);
    const victim = getUser(data, target.id);
    const now = Date.now();
    const cooldown = 30 * 60 * 1000; // 30 min

    if (now - robber.lastRob < cooldown) {
      const remaining = Math.ceil((cooldown - (now - robber.lastRob)) / 60000);
      await interaction.reply({ content: `⏳ Lay low for ${remaining} more minute(s) before robbing again.`, ephemeral: true });
      return;
    }

    if (victim.balance < 50) {
      await interaction.reply({ content: `🙄 ${target.username} has nothing worth stealing.`, ephemeral: true });
      return;
    }

    robber.lastRob = now;
    const success = Math.random() < 0.5;

    if (success) {
      const stolen = Math.floor(victim.balance * (Math.random() * 0.3 + 0.1)); // steal 10-40%
      victim.balance -= stolen;
      robber.balance += stolen;
      saveData(data);
      await interaction.reply(`🥷 You robbed **${target.username}** and got away with **${stolen} coins**!`);
    } else {
      const fine = Math.floor(Math.random() * 100) + 50;
      robber.balance = Math.max(0, robber.balance - fine);
      saveData(data);
      await interaction.reply(`🚔 You got caught trying to rob **${target.username}** and paid a **${fine} coin** fine!`);
    }
  },
};
