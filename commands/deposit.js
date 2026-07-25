const { SlashCommandBuilder } = require('discord.js');
const { loadData, saveData, getUser } = require('../utils/economyStorage');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('deposit')
    .setDescription('Deposit coins into your bank (safe from robbery)')
    .addIntegerOption((opt) => opt.setName('amount').setDescription('Amount to deposit').setRequired(true)),

  async execute(interaction) {
    const amount = interaction.options.getInteger('amount');
    const data = loadData();
    const user = getUser(data, interaction.user.id);

    if (amount <= 0 || amount > user.balance) {
      await interaction.reply({ content: `❌ Invalid amount. You have ${user.balance} coins in your wallet.`, ephemeral: true });
      return;
    }

    user.balance -= amount;
    user.bank += amount;
    saveData(data);
    await interaction.reply(`🏦 Deposited **${amount} coins** into your bank.`);
  },
};
