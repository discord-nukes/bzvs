const { SlashCommandBuilder } = require('discord.js');
const { loadData, saveData, getUser } = require('../utils/economyStorage');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('withdraw')
    .setDescription('Withdraw coins from your bank')
    .addIntegerOption((opt) => opt.setName('amount').setDescription('Amount to withdraw').setRequired(true)),

  async execute(interaction) {
    const amount = interaction.options.getInteger('amount');
    const data = loadData();
    const user = getUser(data, interaction.user.id);

    if (amount <= 0 || amount > user.bank) {
      await interaction.reply({ content: `❌ Invalid amount. You have ${user.bank} coins in your bank.`, ephemeral: true });
      return;
    }

    user.bank -= amount;
    user.balance += amount;
    saveData(data);
    await interaction.reply(`💵 Withdrew **${amount} coins** from your bank.`);
  },
};
